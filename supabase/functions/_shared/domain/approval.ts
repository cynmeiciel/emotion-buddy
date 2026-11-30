/**
 * Approval conditions (FR-13, FR-20, FR-55, report §4.4.4, §4.6.3.1).
 * The app uses this to enable/disable "Duyệt" and explain why; approve-content runs the
 * SAME function server-side, so the button state is never trusted on its own.
 */
import type { Flag, FlagTarget, Pronoun } from './types.ts';
import { LIMITS } from './constants.ts';
import {
  checkStory,
  checkTask,
  flagKey,
  splitSentences,
  type StoryContent,
  type TaskContent,
} from './rules.ts';

export type ApprovalReason =
  | { code: 'MIN_STEPS'; message: string }
  | { code: 'MIN_PAGES'; message: string }
  | { code: 'PAGE_SENTENCES'; message: string; target: FlagTarget }
  | { code: 'QUESTION_SHAPE'; message: string; target: FlagTarget }
  | { code: 'EMPTY_TEXT'; message: string; target: FlagTarget }
  | { code: 'BLOCK_FLAG'; message: string; flag: Flag }
  | { code: 'UNREVIEWED_WARN'; message: string; flag: Flag }
  | { code: 'PREVIEW_INCOMPLETE'; message: string; viewed: number; total: number };

export interface ApprovalResult {
  ok: boolean;
  /** Flags computed on the CURRENT content (what the review screen should show). */
  flags: Flag[];
  reasons: ApprovalReason[];
}

/**
 * Flags that text rules cannot recompute after edits (they need generation metadata).
 * They are carried over from the stored draft until the parent acknowledges them.
 */
const CARRIED_CODES = new Set(['DIRECTIVE_RATIO']);

function mergeCarried(current: Flag[], stored: Flag[]): Flag[] {
  return [...current, ...stored.filter((f) => CARRIED_CODES.has(f.code))];
}

function flagReasons(flags: Flag[], acknowledged: ReadonlySet<string>): ApprovalReason[] {
  const reasons: ApprovalReason[] = [];
  for (const f of flags) {
    if (f.severity === 'block') reasons.push({ code: 'BLOCK_FLAG', message: f.message, flag: f });
    else if (f.severity === 'warn' && !acknowledged.has(flagKey(f))) {
      reasons.push({ code: 'UNREVIEWED_WARN', message: f.message, flag: f });
    }
  }
  return reasons;
}

export function evaluateTaskApproval(
  task: TaskContent,
  storedFlags: Flag[],
  acknowledged: readonly string[],
): ApprovalResult {
  const reasons: ApprovalReason[] = [];
  if (task.steps.length < LIMITS.approveTaskMinSteps) {
    reasons.push({
      code: 'MIN_STEPS',
      message: `Việc cần ít nhất ${LIMITS.approveTaskMinSteps} bước`,
    });
  }
  task.steps.forEach((s, index) => {
    if (!s.text.trim())
      reasons.push({
        code: 'EMPTY_TEXT',
        message: 'Bước chưa có nội dung',
        target: { kind: 'step', index },
      });
  });
  const flags = mergeCarried(checkTask(task), storedFlags);
  reasons.push(...flagReasons(flags, new Set(acknowledged)));
  return { ok: reasons.length === 0, flags, reasons };
}

export function evaluateStoryApproval(
  story: StoryContent,
  ctx: { age: number; pronoun: Pronoun },
  storedFlags: Flag[],
  acknowledged: readonly string[],
  pagesViewed: number,
): ApprovalResult {
  const reasons: ApprovalReason[] = [];
  if (story.pages.length < LIMITS.approveStoryMinPages) {
    reasons.push({
      code: 'MIN_PAGES',
      message: `Truyện cần ít nhất ${LIMITS.approveStoryMinPages} trang`,
    });
  }
  story.pages.forEach((p, index) => {
    const target: FlagTarget = { kind: 'page', index };
    const n = splitSentences(p.text).length;
    if (n === 0) reasons.push({ code: 'EMPTY_TEXT', message: 'Trang chưa có nội dung', target });
    else if (n > LIMITS.storySentencesPerPage.max) {
      reasons.push({ code: 'PAGE_SENTENCES', message: 'Mỗi trang chỉ nên có 1–2 câu', target });
    }
  });
  story.questions.forEach((q, index) => {
    const target: FlagTarget = { kind: 'question', index };
    const shapeOk =
      q.prompt.trim().length > 0 &&
      q.options.length >= LIMITS.questionOptions.min &&
      q.options.length <= LIMITS.questionOptions.max &&
      q.correct_index >= 0 &&
      q.correct_index < q.options.length;
    if (!shapeOk)
      reasons.push({
        code: 'QUESTION_SHAPE',
        message: 'Câu hỏi cần 2–3 lựa chọn và một đáp án đúng',
        target,
      });
  });
  if (pagesViewed < story.pages.length) {
    reasons.push({
      code: 'PREVIEW_INCOMPLETE',
      message: `Xem hết ${story.pages.length} trang ở "Xem như bé" để duyệt`,
      viewed: pagesViewed,
      total: story.pages.length,
    });
  }
  // Manual edits drop sentence kinds, so DIRECTIVE_RATIO is carried from the stored draft (report §4.6.3.1).
  const flags = mergeCarried(checkStory(story, { ...ctx }), storedFlags);
  reasons.push(...flagReasons(flags, new Set(acknowledged)));
  return { ok: reasons.length === 0, flags, reasons };
}

/** Short reason line under the disabled "Duyệt" button (04 §3.3). */
export function approvalHint(result: ApprovalResult): string | null {
  if (result.ok) return null;
  const blocks = result.reasons.filter((r) => r.code === 'BLOCK_FLAG').length;
  if (blocks > 0) return `Sửa ${blocks} nội dung không phù hợp để duyệt`;
  const warns = result.reasons.filter((r) => r.code === 'UNREVIEWED_WARN').length;
  if (warns > 0) return `Xử lý ${warns} cảnh báo để duyệt`;
  return result.reasons[0]?.message ?? null;
}

/** AI label text on review screens (03 §2 v1.2). */
export function aiDraftLabel(
  flags: Flag[],
  acknowledged: readonly string[],
  unit: 'bước' | 'trang',
): string {
  const ack = new Set(acknowledged);
  const open = flags.filter(
    (f) => f.severity === 'block' || (f.severity === 'warn' && !ack.has(flagKey(f))),
  ).length;
  const info = flags.filter((f) => f.severity === 'info').length;
  if (open > 0) return `AI soạn · ${open} ${unit} cần bạn xem trước khi duyệt`;
  if (info > 0) return `AI soạn · đạt kiểm tra tự động, còn ${info} gợi ý`;
  return 'AI soạn · cần bạn kiểm tra trước khi cho bé xem';
}
