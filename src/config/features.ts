/**
 * Feature switches by MVP phase (report §7.2.2). Flip to true when a phase's screens are done.
 * Child Mode tiles for disabled features are hidden (C1 shows only what works).
 */
export const FEATURES = {
  // GĐ1
  schedule: true,
  // GĐ2
  stories: true,
  journal: true, // quick observation works offline already
  week: true,
  // GĐ3
  checkin: false,
  calm: false,
  game: false,
  pdf: false,
} as const;
