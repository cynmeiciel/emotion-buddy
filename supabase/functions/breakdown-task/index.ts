// POST /functions/v1/breakdown-task  (FR-50, UC04, report Bảng 43)
// in:  { child_id, title, note?, task_id? }
// out: { task: Task (draft, with steps + flags), remaining }
import { serve, json, readJson, ApiFailure, fromDbError } from '../_shared/http.ts';
import { adminClient, requireCaller, requireChild } from '../_shared/clients.ts';
import { generateWithOneRetry, Quota, withQuota } from '../_shared/ai.ts';
import { TASK_SYSTEM, taskUser } from '../_shared/prompts.ts';
import { BreakdownTaskInput, TaskOutRaw } from '../_shared/domain/schemas.ts';
import {
  checkTask,
  normalizeIconKey,
  shouldRegenerate,
  unsafeRequest,
  UNSAFE_REQUEST_MESSAGE,
} from '../_shared/domain/rules.ts';
import { iconPromptLines } from '../_shared/domain/icons.ts';
import { ageFromBirthYear } from '../_shared/domain/dates.ts';
import { AI_TIMEOUT_MS } from '../_shared/domain/constants.ts';

serve(async (req) => {
  const input = BreakdownTaskInput.safeParse(await readJson(req));
  if (!input.success)
    throw new ApiFailure('INVALID_INPUT', 'Tên việc hoặc ghi chú chưa hợp lệ', input.error.issues);
  const { child_id, title, note, task_id } = input.data;
  // T-18: refuse frightening/punishing requests before any quota is reserved
  if (unsafeRequest(title, note)) throw new ApiFailure('INVALID_INPUT', UNSAFE_REQUEST_MESSAGE);

  const caller = await requireCaller(req);
  const child = await requireChild(caller, child_id);
  if (task_id) {
    const { data } = await caller.db
      .from('tasks')
      .select('id, status')
      .eq('id', task_id)
      .eq('child_id', child_id)
      .maybeSingle();
    if (!data || data.status === 'archived')
      throw new ApiFailure('NOT_OWNER', 'Không tìm thấy bản nháp');
  }

  const admin = adminClient();
  const quota = new Quota(admin, caller.userId);

  const saved = await withQuota(quota, async () => {
    const best = await generateWithOneRetry({
      request: {
        fn: 'breakdown-task',
        system: TASK_SYSTEM,
        user: taskUser({
          age: ageFromBirthYear(child.birth_year),
          pronoun: child.pronoun,
          reading: child.reading_level,
          icons: iconPromptLines(),
          title,
          note,
        }),
        temperature: 0.2,
        maxTokens: 500,
        timeoutMs: AI_TIMEOUT_MS['breakdown-task'],
        mock: { kind: 'task', title, note },
      },
      parse: (raw) => {
        const r = TaskOutRaw.safeParse(raw);
        if (!r.success || !('steps' in r.data))
          return { ok: false, problem: 'sai cấu trúc JSON các bước' };
        // FR-54: unknown icon keys → placeholder BEFORE the strict check; rules add ICON_REPLACED
        return { ok: true, value: r.data.steps.map((s) => normalizeIconKey(s).item) };
      },
      evaluate: (steps) => {
        const flags = checkTask({ title, steps });
        return { flags, regenerate: shouldRegenerate('task', flags) };
      },
    });

    const { data, error } = await admin.rpc('save_task_draft', {
      p_parent: caller.userId,
      p: { task_id, child_id, title, note, steps: best.value, flags: best.flags },
    });
    if (error) throw fromDbError(error);
    return data as { id: string; revision: number };
  });

  const { data: task, error } = await caller.db
    .from('tasks')
    .select('*, steps:task_steps(id, position, text, icon_key)')
    .eq('id', saved.id)
    .order('position', { referencedTable: 'task_steps' })
    .single();
  if (error) throw fromDbError(error);
  return json({ task, remaining: quota.remaining });
});
