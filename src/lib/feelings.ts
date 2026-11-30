/**
 * Pure helpers for GĐ3 Child Mode: check-in tiles (C6, US-12), the emotion matching game (C8,
 * US-14) and the breathing rhythm (C7, US-13). No React, no I/O.
 */
import type { CheckinKind } from '@shared/types.ts';

export type EmotionKey = 'happy' | 'sad' | 'angry' | 'scared';
export type BodyKey = 'too_loud' | 'tired' | 'hungry' | 'hurt';
export type FeelingKey = EmotionKey | BodyKey | 'unknown';

export interface Feeling {
  key: FeelingKey;
  label: string;
  kind: CheckinKind;
}

/** Fixed order of the C6 grid: 4 emotions, 4 body sensations, "Không biết" last (04 §2 C6). */
export const FEELINGS: readonly Feeling[] = [
  { key: 'happy', label: 'Vui', kind: 'emotion' },
  { key: 'sad', label: 'Buồn', kind: 'emotion' },
  { key: 'angry', label: 'Giận', kind: 'emotion' },
  { key: 'scared', label: 'Sợ', kind: 'emotion' },
  { key: 'too_loud', label: 'Ồn quá', kind: 'body' },
  { key: 'tired', label: 'Mệt', kind: 'body' },
  { key: 'hungry', label: 'Đói', kind: 'body' },
  { key: 'hurt', label: 'Đau', kind: 'body' },
  { key: 'unknown', label: 'Không biết', kind: 'unknown' },
];

export const MAX_CHECKIN_TILES = 9; // G4

/** Tiles the parent enabled (FR-33), in the fixed order; unknown option keys are ignored. */
export function checkinTiles(options: readonly string[]): Feeling[] {
  return FEELINGS.filter((f) => options.includes(f.key)).slice(0, MAX_CHECKIN_TILES);
}

// ---------- C8 game ----------

export const GAME_EMOTIONS: readonly EmotionKey[] = ['happy', 'sad', 'angry', 'scared'];

export interface GameRound {
  face: EmotionKey;
  options: EmotionKey[];
  correct_index: number;
}

function shuffle<T>(list: readonly T[], rand: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** One round per basic emotion, shuffled; each round shows all 4 names in a shuffled order. */
export function makeGameRounds(rand: () => number = Math.random): GameRound[] {
  return shuffle(GAME_EMOTIONS, rand).map((face) => {
    const options = shuffle(GAME_EMOTIONS, rand);
    return { face, options, correct_index: options.indexOf(face) };
  });
}

export const feelingLabel = (key: string): string =>
  FEELINGS.find((f) => f.key === key)?.label ?? key;

// ---------- C7 breathing ----------

export const BREATH_SECONDS = { min: 3, max: 6, default: 4 } as const; // report US-13

export interface BreathState {
  phase: 'in' | 'out';
  /** 1..seconds within the current phase — drives the static bar, never shown as a number */
  step: number;
}

/** State after `tick` whole seconds: breathe in for `seconds`, then out for `seconds`, repeat. */
export function breathAt(tick: number, seconds: number): BreathState {
  const s = Math.min(Math.max(Math.round(seconds), BREATH_SECONDS.min), BREATH_SECONDS.max);
  const t = Math.max(0, Math.floor(tick));
  return { phase: Math.floor(t / s) % 2 === 0 ? 'in' : 'out', step: (t % s) + 1 };
}
