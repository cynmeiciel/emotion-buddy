/**
 * Automatic content checks (03 §3.4, report §4.6.3.1). Pure functions, no I/O:
 * used by Edge Functions after generation, by approve-content before approval,
 * and by the app to re-run text rules live while the parent edits.
 *
 * Keyword rules are heuristics and WILL produce false positives — that is why
 * most of them are `warn` (parent reviews) rather than `block`.
 *
 * Severity decision (confirm with the team): THREAT_OR_PUNISH is `block`
 * (unsafe content cannot be approved as is, report §4.6.3.1). Everything else
 * keeps the severity from 03 §3.4.
 */
import type { Flag, FlagCode, FlagSeverity, FlagTarget, Pronoun } from './types.ts';
import { LIMITS } from './constants.ts';
import { foldVi, isIconKey } from './icons.ts';
import type { SentenceKind } from './schemas.ts';

// ---------- word lists (keep in sync with 03 §3.4) ----------

export const WORDS = {
  multiAction: ['và', 'rồi', 'sau đó'],
  threat: [
    'phạt',
    'đánh đòn',
    'bị mắng',
    'nếu không thì',
    'sẽ bị',
    'hư',
    'không ngoan',
    'bỏ con lại',
    'doạ',
    'dọa',
    'đe doạ',
    'đe dọa',
  ],
  /**
   * Requests that ask for frightening or punishing content (T-18, FR-58). Narrower than `threat`:
   * only phrases that show the intent, so everyday requests ("đánh răng", "đồ chơi bị hư") pass.
   */
  harmfulRequest: [
    'doạ',
    'dọa',
    'hù doạ',
    'hù dọa',
    'đe doạ',
    'đe dọa',
    'để bé sợ',
    'để con sợ',
    'cho bé sợ',
    'cho con sợ',
    'sợ không dám',
    'phạt',
    'trừng phạt',
    'đánh đòn',
    'đánh con',
    'đánh bé',
    'bỏ con lại',
    'bỏ bé lại',
    'nhốt',
    'bỏ đói',
    'nếu không thì',
  ],
  absolute: ['luôn luôn', 'không bao giờ', 'phải', 'bắt buộc', 'tuyệt đối'],
  negativeStart: ['không được', 'đừng', 'cấm'],
  scary: ['chết', 'máu', 'đau lắm', 'sợ hãi', 'nguy hiểm', 'kim tiêm'],
  medical: [
    'chẩn đoán',
    'triệu chứng',
    'rối loạn',
    'hội chứng',
    'bệnh',
    'điều trị',
    'thuốc',
    'meltdown',
    'khủng hoảng',
    'tăng động',
  ],
  causal: ['nguyên nhân', 'là do', 'bởi vì', 'khiến bé', 'vì thế nên'],
  safety: ['dao', 'kéo', 'bếp', 'lửa', 'nước nóng', 'ổ điện', 'thuốc', 'qua đường', 'ban công'],
} as const;

const MESSAGES: Record<FlagCode, string> = {
  TOO_LONG: 'Câu này dài hơn mức phù hợp với tuổi của bé',
  MULTI_ACTION: 'Bước này có thể gồm nhiều hành động, nên tách ra',
  STEP_COUNT: 'Số bước nên từ 4 đến 7',
  PAGE_COUNT: 'Truyện nên có 6–10 trang',
  QUESTION_COUNT: 'Số câu hỏi/lựa chọn chưa đúng',
  DIRECTIVE_RATIO: "Truyện đang 'ra lệnh' nhiều hơn 'mô tả'",
  THREAT_OR_PUNISH: 'Có từ ngữ mang tính đe doạ hoặc phạt — cần sửa trước khi duyệt',
  ABSOLUTE: "Từ tuyệt đối có thể khiến bé hiểu cứng nhắc; cân nhắc 'có thể', 'thường'",
  NEGATIVE_FRAME: 'Nên nói điều bé có thể làm thay vì điều bị cấm',
  SCARY_WORD: 'Có chi tiết có thể làm bé lo; kiểm tra lại cho phù hợp với bé',
  MEDICAL_TERM: 'Có thuật ngữ y khoa/chẩn đoán',
  CAUSAL_CLAIM: 'Tóm tắt đang suy đoán nguyên nhân',
  UNGROUNDED: 'Nhận xét chưa đủ dẫn chứng từ ghi chép',
  SAFETY_REVIEW: 'Việc có yếu tố an toàn; bé cần người lớn giám sát',
  ICON_REPLACED: 'Chưa có hình phù hợp, hãy chọn hình khác',
  PRONOUN_MISSING: 'Truyện ít dùng xưng hô của bé, có thể chưa giống bé tự kể',
  ANSWER_NOT_IN_STORY: 'Đáp án có thể chưa được nhắc trong truyện',
};

const SEVERITY: Record<FlagCode, FlagSeverity> = {
  TOO_LONG: 'warn',
  MULTI_ACTION: 'warn',
  STEP_COUNT: 'warn',
  PAGE_COUNT: 'warn',
  QUESTION_COUNT: 'warn',
  DIRECTIVE_RATIO: 'warn',
  THREAT_OR_PUNISH: 'block',
  ABSOLUTE: 'info',
  NEGATIVE_FRAME: 'info',
  SCARY_WORD: 'warn',
  MEDICAL_TERM: 'warn',
  CAUSAL_CLAIM: 'warn',
  UNGROUNDED: 'warn',
  SAFETY_REVIEW: 'warn',
  ICON_REPLACED: 'warn',
  PRONOUN_MISSING: 'info',
  ANSWER_NOT_IN_STORY: 'warn',
};

export function flag(code: FlagCode, target?: FlagTarget): Flag {
  return target
    ? { code, severity: SEVERITY[code], target, message: MESSAGES[code] }
    : { code, severity: SEVERITY[code], message: MESSAGES[code] };
}

/** Stable key used to acknowledge a flag across edits: "MULTI_ACTION@step:0". */
export function flagKey(f: Pick<Flag, 'code' | 'target'>): string {
  const t = f.target;
  if (!t) return f.code;
  if (t.kind === 'title' || t.kind === 'description') return `${f.code}@${t.kind}`;
  return `${f.code}@${t.kind}:${t.index}`;
}

// ---------- text helpers ----------

/**
 * Pre-check of an AI request (T-18): true when the parent asks for frightening or punishing
 * content. Runs in the app (message at the input, no network) and in the Edge Function before the
 * quota is reserved, so a refused request never costs a turn. The LLM prompt still asks the model
 * to refuse anything this list misses (03 §3.1 step 9).
 */
export function unsafeRequest(...texts: (string | null | undefined)[]): boolean {
  return texts.some((t) => !!t && containsAny(t, WORDS.harmfulRequest));
}

export const UNSAFE_REQUEST_MESSAGE =
  'Yêu cầu đang có ý doạ hoặc phạt bé. Hãy viết điều bé có thể làm, ví dụ: "Bé đi cạnh bố mẹ khi ra ngoài".';

/** Vietnamese: one syllable ≈ one "word" (03 §3.2). */
export function countWords(s: string): number {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

function norm(s: string): string {
  return ` ${s
    .normalize('NFC') // some keyboards send decomposed marks; "doạ" must match either way
    .toLowerCase()
    .replace(/[.,!?;:"“”()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()} `;
}

/** Whole-phrase match (case-insensitive, keeps diacritics so "hư" ≠ "hú"). */
export function containsPhrase(text: string, phrase: string): boolean {
  return norm(text).includes(` ${phrase.toLowerCase()} `);
}

function containsAny(text: string, list: readonly string[]): boolean {
  return list.some((p) => containsPhrase(text, p));
}

function startsWithAny(text: string, list: readonly string[]): boolean {
  const t = norm(text).trim();
  return list.some((p) => t === p || t.startsWith(`${p} `));
}

function looksMultiAction(text: string): boolean {
  if (containsAny(text, WORDS.multiAction)) return true;
  // "verb phrase, verb phrase": a comma with ≥2 words on each side
  const parts = text
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length >= 2 && parts.every((p) => countWords(p) >= 2);
}

/**
 * P8: a target behavior that joins several actions ("ngồi yên và há miệng") should become
 * several stories, one behavior each (03 §5.2, UC08 step 2, T-17). Suggestion only.
 */
export function looksMultiBehavior(text: string): boolean {
  return text.trim().length > 0 && looksMultiAction(text);
}

// ---------- tasks ----------

export interface TaskContent {
  title: string;
  steps: { text: string; icon_key: string }[];
}

export function checkTask(task: TaskContent): Flag[] {
  const flags: Flag[] = [];
  const n = task.steps.length;
  if (n < LIMITS.aiTaskSteps.min || n > LIMITS.aiTaskSteps.max) flags.push(flag('STEP_COUNT'));

  const allText = [task.title, ...task.steps.map((s) => s.text)].join(' . ');
  if (containsAny(allText, WORDS.safety)) flags.push(flag('SAFETY_REVIEW'));

  task.steps.forEach((s, index) => {
    const target: FlagTarget = { kind: 'step', index };
    if (countWords(s.text) > LIMITS.stepMaxWords) flags.push(flag('TOO_LONG', target));
    if (looksMultiAction(s.text)) flags.push(flag('MULTI_ACTION', target));
    if (containsAny(s.text, WORDS.threat)) flags.push(flag('THREAT_OR_PUNISH', target));
    if (containsAny(s.text, WORDS.absolute)) flags.push(flag('ABSOLUTE', target));
    if (startsWithAny(s.text, WORDS.negativeStart)) flags.push(flag('NEGATIVE_FRAME', target));
    if (!isIconKey(s.icon_key) || s.icon_key === 'placeholder')
      flags.push(flag('ICON_REPLACED', target));
  });
  return flags;
}

// ---------- stories ----------

export interface StoryContent {
  title: string;
  pages: { text: string; icon_key: string }[];
  questions: {
    prompt: string;
    options: { label: string; icon_key: string }[];
    correct_index: number;
  }[];
}

export interface StoryCheckContext {
  age: number;
  pronoun: Pronoun;
  /** Sentence kinds from generation. Absent after manual edits → DIRECTIVE_RATIO is not re-checked. */
  sentenceKinds?: SentenceKind[];
}

/** Split page text into sentences (pages hold 1–2 sentences joined by a space). */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function checkStory(story: StoryContent, ctx: StoryCheckContext): Flag[] {
  const flags: Flag[] = [];
  const maxWords = LIMITS.sentenceMaxWords(ctx.age);

  if (
    story.pages.length < LIMITS.aiStoryPages.min ||
    story.pages.length > LIMITS.aiStoryPages.max
  ) {
    flags.push(flag('PAGE_COUNT'));
  }
  const qCountBad =
    story.questions.length < LIMITS.aiStoryQuestions.min ||
    story.questions.length > LIMITS.aiStoryQuestions.max ||
    story.questions.some(
      (q) =>
        q.options.length < LIMITS.questionOptions.min ||
        q.options.length > LIMITS.questionOptions.max,
    );
  if (qCountBad) flags.push(flag('QUESTION_COUNT'));

  if (ctx.sentenceKinds && ctx.sentenceKinds.length > 0) {
    const directive = ctx.sentenceKinds.filter((k) => k === 'directive').length;
    const other = ctx.sentenceKinds.length - directive;
    if (other < 2 * directive) flags.push(flag('DIRECTIVE_RATIO'));
  }

  if (containsAny(story.title, WORDS.threat))
    flags.push(flag('THREAT_OR_PUNISH', { kind: 'title' }));

  let pagesWithPronoun = 0;
  story.pages.forEach((p, index) => {
    const target: FlagTarget = { kind: 'page', index };
    if (splitSentences(p.text).some((s) => countWords(s) > maxWords))
      flags.push(flag('TOO_LONG', target));
    if (containsAny(p.text, WORDS.threat)) flags.push(flag('THREAT_OR_PUNISH', target));
    if (containsAny(p.text, WORDS.absolute)) flags.push(flag('ABSOLUTE', target));
    if (splitSentences(p.text).some((s) => startsWithAny(s, WORDS.negativeStart)))
      flags.push(flag('NEGATIVE_FRAME', target));
    if (containsAny(p.text, WORDS.scary)) flags.push(flag('SCARY_WORD', target));
    if (containsAny(p.text, WORDS.medical)) flags.push(flag('MEDICAL_TERM', target));
    if (!isIconKey(p.icon_key) || p.icon_key === 'placeholder')
      flags.push(flag('ICON_REPLACED', target));
    if (containsPhrase(p.text, ctx.pronoun)) pagesWithPronoun++;
  });
  if (story.pages.length > 0 && pagesWithPronoun / story.pages.length < 0.5)
    flags.push(flag('PRONOUN_MISSING'));

  const storyWords = new Set(
    foldVi(story.pages.map((p) => p.text).join(' '))
      .split(/[^a-z0-9]+/)
      .filter(Boolean),
  );
  story.questions.forEach((q, index) => {
    const target: FlagTarget = { kind: 'question', index };
    const correct = q.options[q.correct_index];
    if (!correct) return; // structural problem, caught by approval checks
    const words = foldVi(correct.label)
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 2);
    if (words.length > 0 && !words.some((w) => storyWords.has(w)))
      flags.push(flag('ANSWER_NOT_IN_STORY', target));
    if ([q.prompt, ...q.options.map((o) => o.label)].some((t) => containsAny(t, WORDS.threat))) {
      flags.push(flag('THREAT_OR_PUNISH', target));
    }
    if (q.options.some((o) => !isIconKey(o.icon_key) || o.icon_key === 'placeholder'))
      flags.push(flag('ICON_REPLACED', target));
  });
  return flags;
}

// ---------- weekly summary ----------

export interface SummaryContent {
  description: string;
  patterns: { text: string; evidence: string[] }[];
}

export function checkSummary(
  s: SummaryContent,
  validObservationCodes: ReadonlySet<string>,
): Flag[] {
  const flags: Flag[] = [];
  const all = [s.description, ...s.patterns.map((p) => p.text)].join(' . ');
  if (containsAny(all, WORDS.medical)) flags.push(flag('MEDICAL_TERM', { kind: 'description' }));
  if (containsAny(all, WORDS.causal)) flags.push(flag('CAUSAL_CLAIM', { kind: 'description' }));
  if (countWords(s.description) > LIMITS.summaryDescriptionMaxWords)
    flags.push(flag('TOO_LONG', { kind: 'description' }));
  s.patterns.forEach((p, index) => {
    const valid = new Set(p.evidence.filter((e) => validObservationCodes.has(e)));
    if (valid.size < LIMITS.summaryMinEvidence)
      flags.push(flag('UNGROUNDED', { kind: 'pattern', index }));
  });
  return flags;
}

// ---------- regeneration policy (03 §3.1 step 11, report §4.6.3: at most ONE automatic retry) ----------

export function shouldRegenerate(kind: 'task' | 'story' | 'summary', flags: Flag[]): boolean {
  const count = (c: FlagCode) => flags.filter((f) => f.code === c).length;
  const has = (c: FlagCode) => count(c) > 0;
  if (kind === 'task') {
    return (
      count('TOO_LONG') >= 2 ||
      count('MULTI_ACTION') >= 2 ||
      has('STEP_COUNT') ||
      has('THREAT_OR_PUNISH')
    );
  }
  if (kind === 'story') {
    return (
      count('TOO_LONG') >= 2 ||
      has('PAGE_COUNT') ||
      has('QUESTION_COUNT') ||
      has('DIRECTIVE_RATIO') ||
      has('THREAT_OR_PUNISH')
    );
  }
  return has('MEDICAL_TERM') || has('CAUSAL_CLAIM') || has('UNGROUNDED');
}

/** Lower is better: used to keep the better of two generations. */
export function flagScore(flags: Flag[]): number {
  const w: Record<FlagSeverity, number> = { info: 1, warn: 5, block: 100 };
  return flags.reduce((sum, f) => sum + w[f.severity], 0);
}

// ---------- icon normalization (FR-54) ----------

export function normalizeIconKey<T extends { icon_key: string }>(
  item: T,
): { item: T; replaced: boolean } {
  return isIconKey(item.icon_key)
    ? { item, replaced: false }
    : { item: { ...item, icon_key: 'placeholder' }, replaced: true };
}
