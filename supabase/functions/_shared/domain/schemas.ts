/**
 * Zod schemas at the boundaries: Edge Function inputs, LLM outputs, app forms.
 * Zod checks structure only; content quality is rules.ts + the parent's review (report §4.6.3).
 */
import { z } from 'zod';
import { ICON_KEYS } from './icons.ts';
import { LIMITS } from './constants.ts';

const uuid = z.uuid();
export const IconKey = z.enum(ICON_KEYS);

// ---------- Edge Function inputs ----------

export const BreakdownTaskInput = z.object({
  child_id: uuid,
  title: z.string().trim().min(1).max(LIMITS.taskTitleMax),
  note: z.string().trim().max(LIMITS.taskNoteMax).optional(),
  task_id: uuid.optional(),
});
export type BreakdownTaskInput = z.infer<typeof BreakdownTaskInput>;

export const GenerateStoryInput = z.object({
  child_id: uuid,
  situation: z.string().trim().min(1).max(LIMITS.storyFieldMax),
  target_behavior: z.string().trim().min(1).max(LIMITS.storyFieldMax),
  place: z.string().trim().max(LIMITS.storyPlaceMax).optional(),
  story_id: uuid.optional(),
});
export type GenerateStoryInput = z.infer<typeof GenerateStoryInput>;

export const SummarizeWeekInput = z.object({
  child_id: uuid,
  week_start: z.iso.date(), // Monday, app time zone
});
export type SummarizeWeekInput = z.infer<typeof SummarizeWeekInput>;

export const ApproveContentInput = z.object({
  kind: z.enum(['task', 'story']),
  id: uuid,
  revision: z.number().int().min(1),
  /** flagKey()s the parent marked "Đã xem, giữ nguyên" for THIS revision. block flags cannot be acknowledged. */
  acknowledged_flags: z.array(z.string().max(60)).max(100).default([]),
  /** Story only: number of pages viewed in "Xem như bé" for this revision. */
  pages_viewed: z.number().int().min(0).optional(),
});
export type ApproveContentInput = z.infer<typeof ApproveContentInput>;

export const DeleteAccountInput = z.object({ confirm: z.literal('XOA TAI KHOAN') });

export const AiFeedbackInput = z.object({
  target_type: z.enum(['task', 'story', 'weekly_summary']),
  target_id: uuid,
  reason: z.enum(['khong_phu_hop', 'sai_su_that', 'qua_dai', 'kho_hieu', 'khac']),
  note: z.string().max(500).optional(),
});

// ---------- LLM outputs (03 §4–§6) ----------
// Raw = before icon normalization (any string key). Final = after normalizeIcons().

const Refuse = z.object({ refuse: z.literal(true), reason: z.string().max(120) });

export const TaskOutRaw = z.union([
  z.object({
    steps: z
      .array(z.object({ text: z.string().min(1).max(60), icon_key: z.string() }))
      .min(3)
      .max(8), // 1 step of slack each side; rules.ts raises STEP_COUNT
  }),
  Refuse,
]);
export type TaskOutRaw = z.infer<typeof TaskOutRaw>;

export const SentenceKind = z.enum(['descriptive', 'perspective', 'affirmative', 'directive']);
export type SentenceKind = z.infer<typeof SentenceKind>;

export const StoryOutRaw = z.union([
  z
    .object({
      title: z.string().min(1).max(80),
      pages: z
        .array(
          z.object({
            sentences: z
              .array(z.object({ text: z.string().min(1).max(120), kind: SentenceKind }))
              .min(1)
              .max(2),
            icon_key: z.string(),
          }),
        )
        .min(5)
        .max(11),
      questions: z
        .array(
          z.object({
            prompt: z.string().min(1).max(100),
            options: z
              .array(z.object({ label: z.string().min(1).max(30), icon_key: z.string() }))
              .min(2)
              .max(3),
            correct_index: z.number().int().min(0).max(2),
          }),
        )
        .min(1)
        .max(4),
    })
    .refine((s) => s.questions.every((q) => q.correct_index < q.options.length), {
      message: 'correct_index out of range',
    }),
  Refuse,
]);
export type StoryOutRaw = z.infer<typeof StoryOutRaw>;

export const SummaryOut = z.object({
  description: z.string().min(1).max(900),
  patterns: z
    .array(
      z.object({
        text: z.string().max(200),
        evidence: z.array(z.string().regex(/^o\d+$/)).min(LIMITS.summaryMinEvidence),
      }),
    )
    .max(LIMITS.summaryMaxPatterns),
  suggestions: z
    .array(
      z.object({
        kind: z.enum(['task', 'story', 'calm']),
        text: z.string().max(160),
        ref: z
          .string()
          .regex(/^[ts]\d+$/)
          .optional(),
      }),
    )
    .min(1)
    .max(2),
});
export type SummaryOut = z.infer<typeof SummaryOut>;

export function isRefusal(x: unknown): x is { refuse: true; reason: string } {
  return typeof x === 'object' && x !== null && (x as { refuse?: unknown }).refuse === true;
}

// ---------- App forms ----------

export const ChildForm = z.object({
  nickname: z.string().trim().min(1).max(LIMITS.nicknameMax),
  birth_year: z
    .number()
    .int()
    .min(new Date().getFullYear() - 18)
    .max(new Date().getFullYear()),
  pronoun: z.enum(['con', 'bé', 'mình', 'em']),
  reading_level: z.enum(['listen', 'read']),
});

export const ObservationForm = z.object({
  occurred_at: z.iso.datetime({ offset: true }),
  place: z.enum(['home', 'school', 'outside', 'other']).nullable(),
  what: z.string().trim().min(1).max(300),
  before_text: z.string().trim().max(300).nullable(),
  after_text: z.string().trim().max(300).nullable(),
  intensity: z.enum(['mild', 'moderate', 'strong']).nullable(),
});
