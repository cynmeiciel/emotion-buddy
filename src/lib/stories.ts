/**
 * Pure helpers for story reading (C5, P9 preview) and reminders (P9). No React Native imports,
 * so they run in Jest as is.
 */
import { addDays, localDate } from '@shared/dates.ts';
import type { StoryAnswer } from '@shared/types.ts';

// ---------- question answers (C5, FR-21/23, UC10, T-21) ----------

/** Wrong tries before the correct option is outlined (04 §6 QuestionChoices). */
export const REVEAL_AFTER_WRONG = 2;

export interface AnswerState {
  /** Every tap counts, the correct one included. */
  attempts: number;
  /** Wrong options already tried: shown dimmed and no longer tappable. */
  wrong: number[];
  /** Index of the correct option once found; null while unsolved or skipped. */
  chosen: number | null;
  skipped: boolean;
}

export const emptyAnswer = (): AnswerState => ({
  attempts: 0,
  wrong: [],
  chosen: null,
  skipped: false,
});

/** Tap on an option. Taps on an already dimmed option or after solving change nothing. */
export function tapOption(s: AnswerState, option: number, correctIndex: number): AnswerState {
  if (s.chosen !== null || s.wrong.includes(option)) return s;
  if (option === correctIndex) return { ...s, attempts: s.attempts + 1, chosen: option };
  return { ...s, attempts: s.attempts + 1, wrong: [...s.wrong, option] };
}

export const isSolved = (s: AnswerState): boolean => s.chosen !== null;

/** After 2 wrong tries the correct option gets an outline (no red, no sound — G6). */
export const shouldReveal = (s: AnswerState): boolean =>
  s.chosen === null && s.wrong.length >= REVEAL_AFTER_WRONG;

export const skip = (s: AnswerState): AnswerState =>
  s.chosen !== null ? s : { ...s, skipped: true };

/** story_reads.answers: one entry per question; unanswered or skipped → chosen_index null. */
export function toStoryAnswers(
  states: readonly AnswerState[],
  questionCount: number,
): StoryAnswer[] {
  return Array.from({ length: questionCount }, (_, question_index) => {
    const s = states[question_index] ?? emptyAnswer();
    return { question_index, chosen_index: s.chosen, attempts: s.attempts };
  });
}

// ---------- reminders (P9, FR-22, report §4.7.3) ----------

const TIME_RE = /^([01]?\d|2[0-3]):([0-5]\d)$/;

/** "7:30" / "07:30" → "07:30"; anything else → null. */
export function parseTime(text: string): string | null {
  const m = TIME_RE.exec(text.trim());
  return m ? `${m[1]!.padStart(2, '0')}:${m[2]}` : null;
}

/** Situation time in the app time zone (UTC+7, no DST — see dates.ts). */
export function eventAtFrom(date: string, hhmm: string): Date {
  return new Date(`${date}T${hhmm}:00+07:00`);
}

export function reminderFireAt(eventAt: Date, remindBeforeMin: number): Date {
  return new Date(eventAt.getTime() - remindBeforeMin * 60_000);
}

/** Day choices for the reminder: today and the next 6 days. */
export function reminderDays(now: Date = new Date()): { value: string; label: string }[] {
  const today = localDate(now);
  return Array.from({ length: 7 }, (_, i) => {
    const value = addDays(today, i);
    const [, m, d] = value.split('-');
    const label = i === 0 ? 'Hôm nay' : i === 1 ? 'Ngày mai' : `${Number(d)}/${Number(m)}`;
    return { value, label };
  });
}

/** "07:30 ngày 2/12" in the app time zone. */
export function formatEventAt(d: Date): string {
  const s = new Date(d.getTime() + 7 * 3_600_000).toISOString();
  return `${s.slice(11, 16)} ngày ${Number(s.slice(8, 10))}/${Number(s.slice(5, 7))}`;
}
