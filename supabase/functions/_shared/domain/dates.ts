/**
 * Dates in the app time zone (Asia/Ho_Chi_Minh, UTC+7, no DST).
 * Quota day, week_start (Monday) and day slots all use this zone (report §4.6.2, §4.6.3.2).
 */
import { APP_TIME_ZONE } from './constants.ts';
import type { DaySlot, IsoDate } from './types.ts';

const OFFSET_MIN = 7 * 60; // Vietnam has no DST; keep in sync with APP_TIME_ZONE.
void APP_TIME_ZONE;

function shifted(d: Date): Date {
  return new Date(d.getTime() + OFFSET_MIN * 60_000);
}

/** yyyy-mm-dd of the instant in the app time zone. */
export function localDate(d: Date = new Date()): IsoDate {
  return shifted(d).toISOString().slice(0, 10);
}

export function localHour(d: Date): number {
  return shifted(d).getUTCHours();
}

/** Monday of the week containing d (app time zone). */
export function weekStartOf(d: Date = new Date()): IsoDate {
  const s = shifted(d);
  const dow = (s.getUTCDay() + 6) % 7; // 0 = Monday
  const monday = new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate() - dow));
  return monday.toISOString().slice(0, 10);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** sáng 5–11h / trưa 11–14h / chiều 14–18h / tối 18–5h (03 §6). */
export function slotOf(d: Date): DaySlot {
  const h = localHour(d);
  if (h >= 5 && h < 11) return 'morning';
  if (h >= 11 && h < 14) return 'noon';
  if (h >= 14 && h < 18) return 'afternoon';
  return 'evening';
}

export const SLOT_VI: Record<DaySlot, string> = {
  morning: 'sáng',
  noon: 'trưa',
  afternoon: 'chiều',
  evening: 'tối',
};

const WEEKDAY_VI = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
export function weekdayVi(d: Date): string {
  return WEEKDAY_VI[(shifted(d).getUTCDay() + 6) % 7]!;
}

export function ageFromBirthYear(birthYear: number, now: Date = new Date()): number {
  return Number(localDate(now).slice(0, 4)) - birthYear;
}
