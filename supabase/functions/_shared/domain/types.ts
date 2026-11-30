/**
 * Domain types exchanged between app, RPCs and Edge Functions (report §4.5.1, Bảng 41).
 * Column names follow the Postgres schema (snake_case) so rows map 1:1.
 */

export type Uuid = string;
export type IsoDateTime = string; // timestamptz as ISO string
export type IsoDate = string; // yyyy-mm-dd

export type ContentStatus = 'draft' | 'approved' | 'archived';
export type ContentSource = 'ai' | 'manual';
export type PromptLevel = 'full' | 'medium' | 'low';
export type Pronoun = 'con' | 'bé' | 'mình' | 'em';
export type ReadingLevel = 'listen' | 'read';
export type SoundLevel = 'off' | 'low' | 'medium';
export type MotionLevel = 'off' | 'reduced' | 'normal';
export type FontScale = 1 | 2 | 3;
export type Place = 'home' | 'school' | 'outside' | 'other';
export type Intensity = 'mild' | 'moderate' | 'strong';
export type CheckinKind = 'emotion' | 'body' | 'unknown';

/** info = suggestion; warn = must review (may keep as is); block = must edit or remove. */
export type FlagSeverity = 'info' | 'warn' | 'block';

export type FlagTarget =
  | { kind: 'step'; index: number }
  | { kind: 'page'; index: number }
  | { kind: 'question'; index: number }
  | { kind: 'title' }
  | { kind: 'pattern'; index: number }
  | { kind: 'description' };

export interface Flag {
  code: FlagCode;
  severity: FlagSeverity;
  target?: FlagTarget;
  message: string;
}

export type FlagCode =
  | 'TOO_LONG'
  | 'MULTI_ACTION'
  | 'STEP_COUNT'
  | 'PAGE_COUNT'
  | 'QUESTION_COUNT'
  | 'DIRECTIVE_RATIO'
  | 'THREAT_OR_PUNISH'
  | 'ABSOLUTE'
  | 'NEGATIVE_FRAME'
  | 'SCARY_WORD'
  | 'MEDICAL_TERM'
  | 'CAUSAL_CLAIM'
  | 'UNGROUNDED'
  | 'SAFETY_REVIEW'
  | 'ICON_REPLACED'
  | 'PRONOUN_MISSING'
  | 'ANSWER_NOT_IN_STORY';

export interface SensorySettings {
  sound_level: SoundLevel;
  motion_level: MotionLevel;
  font_scale: FontScale;
  tts_rate: number;
  checkin_enabled: boolean;
  checkin_options: string[];
  breath_seconds: number;
  calm_sound: string | null;
}

export interface Child extends SensorySettings {
  id: Uuid;
  parent_id: Uuid;
  nickname: string;
  birth_year: number;
  pronoun: Pronoun;
  reading_level: ReadingLevel;
  updated_at: IsoDateTime;
}

export type ScheduleItemKind = 'activity' | 'task';

export interface ScheduleItem {
  id: Uuid;
  schedule_id: Uuid;
  position: number;
  kind: ScheduleItemKind;
  icon_key: string;
  label: string;
  task_id: Uuid | null;
  at_time: string | null; // HH:MM
}

export interface Schedule {
  id: Uuid;
  child_id: Uuid;
  title: string;
  is_template: boolean;
  for_date: IsoDate | null;
  updated_at: IsoDateTime;
  revision: number;
  items: ScheduleItem[];
}

export interface TaskStep {
  id?: Uuid;
  position: number;
  text: string;
  icon_key: string;
}

export interface Task {
  id: Uuid;
  child_id: Uuid;
  title: string;
  note: string | null;
  prompt_level: PromptLevel;
  source: ContentSource;
  status: ContentStatus;
  flags: Flag[];
  approved_at: IsoDateTime | null;
  updated_at: IsoDateTime;
  revision: number;
  steps: TaskStep[];
}

export interface StoryPage {
  id?: Uuid;
  position: number;
  text: string;
  icon_key: string;
}

export interface QuestionOption {
  label: string;
  icon_key: string;
}

export interface StoryQuestion {
  id?: Uuid;
  position: number;
  prompt: string;
  options: QuestionOption[];
  correct_index: number;
}

export interface Story {
  id: Uuid;
  child_id: Uuid;
  title: string;
  situation: string;
  target_behavior: string;
  place: string | null;
  source: ContentSource;
  status: ContentStatus;
  flags: Flag[];
  approved_at: IsoDateTime | null;
  updated_at: IsoDateTime;
  revision: number;
  pages: StoryPage[];
  questions: StoryQuestion[];
}

export interface StoryReminder {
  id: Uuid;
  story_id: Uuid;
  event_at: IsoDateTime;
  remind_before_min: 15 | 30 | 60;
  device_id: string;
}

export interface Observation {
  id: Uuid;
  child_id: Uuid;
  occurred_at: IsoDateTime;
  place: Place | null;
  what: string;
  before_text: string | null;
  after_text: string | null;
  intensity: Intensity | null;
  updated_at: IsoDateTime;
  deleted: boolean;
}

export interface ActivityLog {
  id: Uuid; // client-generated, idempotent
  child_id: Uuid;
  schedule_item_id: Uuid | null;
  task_id: Uuid | null;
  completed_at: IsoDateTime;
  for_date: IsoDate;
  item_label_snapshot: string;
}

export interface StoryAnswer {
  question_index: number;
  chosen_index: number | null; // null = skipped
  attempts: number;
}

export interface StoryRead {
  id: Uuid;
  child_id: Uuid;
  story_id: Uuid | null;
  pages_viewed: number;
  answers: StoryAnswer[];
  read_at: IsoDateTime;
  story_title_snapshot: string;
}

export interface Checkin {
  id: Uuid;
  child_id: Uuid;
  kind: CheckinKind;
  value: string;
  created_at: IsoDateTime;
}

export interface SummaryPattern {
  text: string;
  evidence_ids: Uuid[];
}

export interface SummarySuggestion {
  kind: 'task' | 'story' | 'calm';
  text: string;
  ref_id?: Uuid;
}

export interface WeeklySummary {
  description: string;
  patterns: SummaryPattern[];
  suggestions: SummarySuggestion[];
  flags: Flag[];
  cached: boolean;
}

export type DaySlot = 'morning' | 'noon' | 'afternoon' | 'evening';

export interface WeekStats {
  week_start: IsoDate;
  by_day: { date: IsoDate; observations: number }[]; // 7 entries
  by_slot: Record<DaySlot, number>;
  schedules_completed_days: number;
  tasks_completed: number;
  story_reads: number;
}

/** Snapshot the child mode is allowed to see (get_child_content). Never contains drafts. */
export interface ChildContent {
  child: Child;
  today: Schedule | null;
  tasks: Task[]; // approved only
  stories: (Story & { reminder_today: boolean })[]; // approved only
  completed_today: Pick<ActivityLog, 'id' | 'schedule_item_id' | 'task_id'>[];
  generated_at: IsoDateTime;
}

export type PendingActionType = 'activity_log' | 'story_read' | 'checkin' | 'observation';
export type PendingStatus = 'pending' | 'needs_attention';

export interface PendingAction {
  id: Uuid; // same UUID as the record it carries
  account_id: Uuid;
  child_id: Uuid;
  type: PendingActionType;
  payload: unknown;
  created_at: IsoDateTime;
  attempts: number;
  next_retry_at: IsoDateTime;
  status: PendingStatus;
  last_error?: string;
}

/** Error codes shared by RPC and Edge Functions (report Bảng 44). */
export type ApiErrorCode =
  | 'INVALID_INPUT'
  | 'UNAUTHORIZED'
  | 'NOT_OWNER'
  | 'CONFLICT'
  | 'NOT_ENOUGH_DATA'
  | 'REVIEW_REQUIRED'
  | 'RATE_LIMIT'
  | 'AI_UNAVAILABLE'
  | 'SAVE_FAILED';

export const API_ERROR_HTTP: Record<ApiErrorCode, number> = {
  INVALID_INPUT: 400,
  UNAUTHORIZED: 401,
  NOT_OWNER: 403,
  CONFLICT: 409,
  NOT_ENOUGH_DATA: 422,
  REVIEW_REQUIRED: 422,
  RATE_LIMIT: 429,
  AI_UNAVAILABLE: 503,
  SAVE_FAILED: 500,
};

export interface ApiError {
  error: { code: ApiErrorCode; message: string; details?: unknown };
}
