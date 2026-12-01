/**
 * Pure helpers for P11 (week view). App time zone via @shared/dates.ts; no React Native imports.
 */
import { LIMITS } from '@shared/constants.ts';
import { addDays, weekStartOf } from '@shared/dates.ts';
import type { DaySlot, WeekStats } from '@shared/types.ts';

const dm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** "24/11 – 30/11" */
export function weekRangeLabel(weekStart: string): string {
  return `${dm(weekStart)} – ${dm(addDays(weekStart, 6))}`;
}

/** "Tuần sau" is disabled on the current week (04 §2 P11). */
export function canGoNext(weekStart: string, now: Date = new Date()): boolean {
  return weekStart < weekStartOf(now);
}

export const DAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;
export const SLOT_ORDER: DaySlot[] = ['morning', 'noon', 'afternoon', 'evening'];
export const SLOT_LABELS: Record<DaySlot, string> = {
  morning: 'Sáng',
  noon: 'Trưa',
  afternoon: 'Chiều',
  evening: 'Tối',
};

export interface Bar {
  label: string;
  value: number;
}

export function dayBars(stats: Pick<WeekStats, 'by_day'>): Bar[] {
  return DAY_LABELS.map((label, i) => ({
    label,
    value: Number(stats.by_day[i]?.observations ?? 0),
  }));
}

export function slotBars(stats: Pick<WeekStats, 'by_slot'>): Bar[] {
  return SLOT_ORDER.map((slot) => ({
    label: SLOT_LABELS[slot],
    value: Number(stats.by_slot[slot] ?? 0),
  }));
}

export function observationCount(stats: Pick<WeekStats, 'by_day'>): number {
  return stats.by_day.reduce((n, d) => n + Number(d.observations), 0);
}

/** Text alternative for a chart (screen readers; A4 — never rely on the picture alone). */
export function barsSummary(title: string, bars: Bar[]): string {
  return `${title}: ${bars.map((b) => `${b.label} ${b.value}`).join(', ')}`;
}

/** Why "AI tóm tắt tuần" is disabled, or null when it can run (FR-52, T-22). */
export function summaryBlocker(observations: number): string | null {
  const min = LIMITS.summaryMinObservations;
  return observations < min
    ? `Cần ít nhất ${min} ghi chép trong tuần để tóm tắt (đang có ${observations})`
    : null;
}

/**
 * Integer y-axis for the week charts: ≤ 5 sections, whole-number steps, and always one empty
 * section above the tallest bar so its value label is not cut off (seen on a phone).
 */
export function chartAxis(values: readonly number[]): {
  step: number;
  sections: number;
  max: number;
  labels: string[];
} {
  const top = Math.max(1, ...values);
  const step = Math.max(1, Math.ceil(top / 4));
  const sections = Math.ceil(top / step) + 1;
  return {
    step,
    sections,
    max: step * sections,
    labels: Array.from({ length: sections + 1 }, (_, i) => String(i * step)),
  };
}
