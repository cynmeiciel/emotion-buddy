// POST /functions/v1/summarize-week  (FR-52, UC12, report §4.3.2, §4.6.3.2)
// in:  { child_id, week_start (Monday) }
// out: { summary: WeeklySummary & { id }, cached, remaining }
// Order matters: data check → cache lookup → quota (cache hits never consume quota).
import { serve, json, readJson, ApiFailure, fromDbError } from '../_shared/http.ts';
import { adminClient, requireCaller, requireChild } from '../_shared/clients.ts';
import { generateWithOneRetry, Quota, withQuota } from '../_shared/ai.ts';
import { SUMMARY_SYSTEM } from '../_shared/prompts.ts';
import { SummarizeWeekInput, SummaryOut } from '../_shared/domain/schemas.ts';
import { checkSummary, shouldRegenerate } from '../_shared/domain/rules.ts';
import { addDays, SLOT_VI, slotOf, weekdayVi } from '../_shared/domain/dates.ts';
import { AI_TIMEOUT_MS, LIMITS } from '../_shared/domain/constants.ts';

const PLACE_VI: Record<string, string> = {
  home: 'nhà',
  school: 'trường',
  outside: 'bên ngoài',
  other: 'khác',
};
const INTENSITY_VI: Record<string, string> = { mild: 'nhẹ', moderate: 'vừa', strong: 'mạnh' };

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Replace the nickname with "bé" in free text (FR-57). Not perfect anonymisation — see report §4.6.3.2. */
function scrub(text: string | null, nickname: string): string {
  if (!text) return '';
  const esc = nickname.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return text.replace(new RegExp(esc, 'gi'), 'bé');
}

serve(async (req) => {
  const input = SummarizeWeekInput.safeParse(await readJson(req));
  if (!input.success)
    throw new ApiFailure('INVALID_INPUT', 'Tuần không hợp lệ', input.error.issues);
  const { child_id, week_start } = input.data;
  if (new Date(`${week_start}T00:00:00Z`).getUTCDay() !== 1)
    throw new ApiFailure('INVALID_INPUT', 'Tuần phải bắt đầu từ thứ Hai');

  const caller = await requireCaller(req);
  const child = await requireChild(caller, child_id);
  const from = new Date(`${week_start}T00:00:00+07:00`).toISOString();
  const to = new Date(`${addDays(week_start, 7)}T00:00:00+07:00`).toISOString();

  const [obsRes, checkinRes, statsRes, tasksRes, storiesRes] = await Promise.all([
    caller.db
      .from('observations')
      .select('id, occurred_at, place, what, before_text, after_text, intensity, updated_at')
      .eq('child_id', child_id)
      .eq('deleted', false)
      .gte('occurred_at', from)
      .lt('occurred_at', to)
      .order('occurred_at'),
    caller.db
      .from('checkins')
      .select('value')
      .eq('child_id', child_id)
      .gte('created_at', from)
      .lt('created_at', to),
    caller.db.rpc('get_week_stats', { p_child: child_id, p_week_start: week_start }),
    caller.db
      .from('tasks')
      .select('id, title')
      .eq('child_id', child_id)
      .eq('status', 'approved')
      .order('title'),
    caller.db
      .from('stories')
      .select('id, title')
      .eq('child_id', child_id)
      .eq('status', 'approved')
      .order('title'),
  ]);
  for (const r of [obsRes, checkinRes, statsRes, tasksRes, storiesRes])
    if (r.error) throw fromDbError(r.error);

  const observations = obsRes.data ?? [];
  if (observations.length < LIMITS.summaryMinObservations) {
    throw new ApiFailure(
      'NOT_ENOUGH_DATA',
      `Cần ít nhất ${LIMITS.summaryMinObservations} ghi chép trong tuần để tóm tắt`,
    );
  }

  // Temporary codes: the LLM never sees UUIDs (FR-57)
  const obsCodes = new Map(observations.map((o, i) => [`o${i + 1}`, o.id as string]));
  const library = [
    ...(tasksRes.data ?? []).map((t, i) => ({
      code: `t${i + 1}`,
      id: t.id as string,
      title: t.title as string,
    })),
    ...(storiesRes.data ?? []).map((s, i) => ({
      code: `s${i + 1}`,
      id: s.id as string,
      title: s.title as string,
    })),
  ];
  const checkinCounts: Record<string, number> = {};
  for (const c of checkinRes.data ?? [])
    checkinCounts[c.value as string] = (checkinCounts[c.value as string] ?? 0) + 1;
  const stats = statsRes.data as {
    schedules_completed_days: number;
    tasks_completed: number;
    story_reads: number;
  };

  const lines = observations.map((o, i) => {
    const d = new Date(o.occurred_at as string);
    return [
      `o${i + 1}`,
      weekdayVi(d),
      SLOT_VI[slotOf(d)],
      PLACE_VI[o.place as string] ?? 'không rõ',
      scrub(o.what as string, child.nickname),
      `Trước đó: ${scrub(o.before_text as string | null, child.nickname) || 'không ghi'}`,
      `Sau đó: ${scrub(o.after_text as string | null, child.nickname) || 'không ghi'}`,
      INTENSITY_VI[o.intensity as string] ?? 'không ghi',
    ].join(' | ');
  });
  const userPrompt = `TUẦN: ${week_start} – ${addDays(week_start, 6)}
QUAN SÁT:
${lines.join('\n')}
CHECK-IN (trẻ tự chọn, chỉ tham khảo): ${
    Object.entries(checkinCounts)
      .map(([k, v]) => `${k} ${v}`)
      .join(', ') || 'không có'
  }
HOÀN THÀNH: lịch trình ${stats.schedules_completed_days}/7 ngày, việc ${stats.tasks_completed} lần, truyện ${stats.story_reads} lượt đọc
THƯ VIỆN: ${library.map((l) => `${l.code} ${l.title}`).join(' | ') || 'trống'}`;

  // Cache key = what the model would actually see + prompt version (report §4.6.3.2)
  const dataHash = await sha256(
    JSON.stringify({ v: Deno.env.get('PROMPT_VERSION') ?? '1', userPrompt }),
  );
  const admin = adminClient();
  const { data: cached } = await caller.db
    .from('weekly_summaries')
    .select('id, payload, flags, data_hash')
    .eq('child_id', child_id)
    .eq('week_start', week_start)
    .maybeSingle();
  if (cached && cached.data_hash === dataHash) {
    const { data: q } = await caller.db.rpc('get_my_quota');
    return json({
      summary: { id: cached.id, ...cached.payload, flags: cached.flags },
      cached: true,
      remaining: q?.remaining ?? null,
    });
  }

  const quota = new Quota(admin, caller.userId);
  const result = await withQuota(quota, async () => {
    const validCodes = new Set(obsCodes.keys());
    const best = await generateWithOneRetry({
      request: {
        fn: 'summarize-week',
        system: SUMMARY_SYSTEM,
        user: userPrompt,
        temperature: 0.2,
        maxTokens: 600,
        timeoutMs: AI_TIMEOUT_MS['summarize-week'],
        mock: {
          kind: 'summary',
          observations: observations.map((o, i) => {
            const d = new Date(o.occurred_at as string);
            return {
              code: `o${i + 1}`,
              slot: SLOT_VI[slotOf(d)],
              weekday: weekdayVi(d),
              place: o.place as string | null,
            };
          }),
          library: library.map(({ code, title }) => ({ code, title })),
        },
      },
      parse: (raw) => {
        const r = SummaryOut.safeParse(raw);
        return r.success
          ? { ok: true, value: r.data }
          : { ok: false, problem: 'sai cấu trúc JSON tóm tắt' };
      },
      evaluate: (s) => {
        const flags = checkSummary(s, validCodes);
        return { flags, regenerate: shouldRegenerate('summary', flags) };
      },
    });

    // Map codes back to ids; drop patterns without ≥2 valid evidence (report §4.6.3.2)
    const byCode = new Map(library.map((l) => [l.code, l.id]));
    const payload = {
      description: best.value.description,
      patterns: best.value.patterns
        .map((p) => ({
          text: p.text,
          evidence_ids: p.evidence.map((c) => obsCodes.get(c)).filter((x): x is string => !!x),
        }))
        .filter((p) => new Set(p.evidence_ids).size >= LIMITS.summaryMinEvidence),
      suggestions: best.value.suggestions.map((s) => ({
        kind: s.kind,
        text: s.text,
        ...(s.ref && byCode.get(s.ref) ? { ref_id: byCode.get(s.ref) } : {}),
      })),
    };
    const flags = best.flags.filter((f) => f.code !== 'UNGROUNDED'); // ungrounded patterns were removed above

    const { data, error } = await admin
      .from('weekly_summaries')
      .upsert(
        { child_id, week_start, data_hash: dataHash, payload, flags },
        { onConflict: 'child_id,week_start' },
      )
      .select('id')
      .single();
    if (error) throw fromDbError(error);
    return { id: data.id as string, payload, flags };
  });

  return json({
    summary: { id: result.id, ...result.payload, flags: result.flags },
    cached: false,
    remaining: quota.remaining,
  });
});
