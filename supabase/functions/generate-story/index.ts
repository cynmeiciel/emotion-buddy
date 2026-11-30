// POST /functions/v1/generate-story  (FR-51, UC08, report Bảng 43)
// in:  { child_id, situation, target_behavior, place?, story_id? }
// out: { story: Story (draft, with pages + questions + flags), remaining }
import { serve, json, readJson, ApiFailure, fromDbError } from '../_shared/http.ts';
import { adminClient, requireCaller, requireChild } from '../_shared/clients.ts';
import { generateWithOneRetry, Quota, withQuota } from '../_shared/ai.ts';
import { storySystem, storyUser } from '../_shared/prompts.ts';
import { GenerateStoryInput, StoryOutRaw, type SentenceKind } from '../_shared/domain/schemas.ts';
import {
  checkStory,
  normalizeIconKey,
  shouldRegenerate,
  unsafeRequest,
  UNSAFE_REQUEST_MESSAGE,
} from '../_shared/domain/rules.ts';
import { iconPromptLines } from '../_shared/domain/icons.ts';
import { ageFromBirthYear } from '../_shared/domain/dates.ts';
import { AI_TIMEOUT_MS, LIMITS } from '../_shared/domain/constants.ts';

interface StoryDraft {
  title: string;
  pages: { text: string; icon_key: string }[];
  questions: {
    prompt: string;
    options: { label: string; icon_key: string }[];
    correct_index: number;
  }[];
  kinds: SentenceKind[];
}

serve(async (req) => {
  const input = GenerateStoryInput.safeParse(await readJson(req));
  if (!input.success)
    throw new ApiFailure(
      'INVALID_INPUT',
      'Tình huống hoặc hành vi chưa hợp lệ',
      input.error.issues,
    );
  const { child_id, situation, target_behavior, place, story_id } = input.data;
  // T-18: refuse frightening/punishing requests before any quota is reserved
  if (unsafeRequest(situation, target_behavior, place))
    throw new ApiFailure('INVALID_INPUT', UNSAFE_REQUEST_MESSAGE);

  const caller = await requireCaller(req);
  const child = await requireChild(caller, child_id);
  if (story_id) {
    const { data } = await caller.db
      .from('stories')
      .select('id, status')
      .eq('id', story_id)
      .eq('child_id', child_id)
      .maybeSingle();
    if (!data || data.status === 'archived')
      throw new ApiFailure('NOT_OWNER', 'Không tìm thấy bản nháp');
  }
  const age = ageFromBirthYear(child.birth_year);

  const admin = adminClient();
  const quota = new Quota(admin, caller.userId);

  const saved = await withQuota(quota, async () => {
    const best = await generateWithOneRetry<StoryDraft>({
      request: {
        fn: 'generate-story',
        system: storySystem(child.pronoun, LIMITS.sentenceMaxWords(age)),
        user: storyUser({
          age,
          pronoun: child.pronoun,
          reading: child.reading_level,
          nickname: child.nickname,
          icons: iconPromptLines(),
          situation,
          behavior: target_behavior,
          place,
        }),
        temperature: 0.5,
        maxTokens: 1200,
        timeoutMs: AI_TIMEOUT_MS['generate-story'],
        mock: { kind: 'story', situation, target_behavior, place, pronoun: child.pronoun },
      },
      parse: (raw) => {
        const r = StoryOutRaw.safeParse(raw);
        if (!r.success || !('pages' in r.data))
          return { ok: false, problem: 'sai cấu trúc JSON truyện' };
        const d = r.data;
        return {
          ok: true,
          value: {
            title: d.title,
            pages: d.pages.map(
              (p) =>
                normalizeIconKey({
                  text: p.sentences.map((s) => s.text.trim()).join(' '),
                  icon_key: p.icon_key,
                }).item,
            ),
            questions: d.questions.map((q) => ({
              ...q,
              options: q.options.map((o) => normalizeIconKey(o).item),
            })),
            kinds: d.pages.flatMap((p) => p.sentences.map((s) => s.kind)),
          },
        };
      },
      evaluate: (s) => {
        const flags = checkStory(s, { age, pronoun: child.pronoun, sentenceKinds: s.kinds });
        return { flags, regenerate: shouldRegenerate('story', flags) };
      },
    });

    const { kinds: _kinds, ...story } = best.value; // sentence kinds are not stored (03 §5.2)
    const { data, error } = await admin.rpc('save_story_draft', {
      p_parent: caller.userId,
      p: { story_id, child_id, situation, target_behavior, place, ...story, flags: best.flags },
    });
    if (error) throw fromDbError(error);
    return data as { id: string; revision: number };
  });

  const { data: story, error } = await caller.db
    .from('stories')
    .select(
      '*, pages:story_pages(id, position, text, icon_key), questions:story_questions(id, position, prompt, options, correct_index)',
    )
    .eq('id', saved.id)
    .order('position', { referencedTable: 'story_pages' })
    .order('position', { referencedTable: 'story_questions' })
    .single();
  if (error) throw fromDbError(error);
  return json({ story, remaining: quota.remaining });
});
