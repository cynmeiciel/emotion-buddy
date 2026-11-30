/**
 * Business limits shared by the app and the Edge Functions.
 * Source: report §3.3 (FR), §3.3.8 (business rules), §4.4.4 (constraints), §4.6.
 * Change a number here, not in screens or SQL comments.
 */

export const APP_TIME_ZONE = 'Asia/Ho_Chi_Minh';

export const LIMITS = {
  maxChildrenPerAccount: 3,
  aiRequestsPerDay: 20,

  nicknameMax: 20,
  scheduleItems: { min: 2, max: 12 },
  scheduleItemLabelMaxWords: 4,

  /** AI targets (soft): rules.ts flags when outside. */
  aiTaskSteps: { min: 4, max: 7 },
  aiStoryPages: { min: 6, max: 10 },
  aiStoryQuestions: { min: 2, max: 3 },

  /** Hard minimums checked at approval time (FR-13, FR-20). */
  approveTaskMinSteps: 2,
  approveStoryMinPages: 3,
  storySentencesPerPage: { min: 1, max: 2 },
  questionOptions: { min: 2, max: 3 },

  stepMaxWords: 8,
  /** Max words per story sentence by age band (03 §3.2). */
  sentenceMaxWords: (age: number) => (age <= 5 ? 8 : 12),

  taskTitleMax: 60,
  taskNoteMax: 200,
  storyFieldMax: 100,
  storyPlaceMax: 60,

  summaryMinObservations: 3,
  summaryDescriptionMaxWords: 120,
  summaryMaxPatterns: 3,
  summaryMinEvidence: 2,

  parentGateHoldMs: 3000,
  parentGateMaxSum: 20,
  praiseMaxMs: 2000,
} as const;

/** AI request time budgets in ms (NFR-02). */
export const AI_TIMEOUT_MS = {
  'breakdown-task': 15_000,
  'generate-story': 20_000,
  'summarize-week': 20_000,
} as const;

/** Offline queue retry backoff (report §4.7.2 rule 4). After the last one the action needs attention. */
export const SYNC_RETRY_DELAYS_MS = [30_000, 120_000, 600_000, 3_600_000] as const;
export const SYNC_MAX_ATTEMPTS = 5;

export const REMIND_BEFORE_MIN = [15, 30, 60] as const;

/** font_scale 1/2/3 multiplies child typography tokens (04 §5.2). */
export const FONT_SCALE_FACTOR = { 1: 1.0, 2: 1.15, 3: 1.3 } as const;
