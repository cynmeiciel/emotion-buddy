/**
 * Design tokens (report §5.5 / 04-spec-giao-dien §5). Single source for colors, type, spacing.
 * Contrast of every text pair ≥ 4.5:1 (report Bảng 5.5.1). Do not add raw hex values in screens.
 */
import { FONT_SCALE_FACTOR } from '@shared/constants.ts';
import type { FontScale } from '@shared/types.ts';

export const colors = {
  bg: '#F7F5F0',
  surface: '#FFFFFF',
  ink: '#2B2D33',
  muted: '#5E6470',
  line: '#E8E2D6',
  /** ONLY primary actions, links, icons, charts and the border of selected items. */
  primary: '#2F6B62',
  /** Selected items (both modes), disabled primary button. */
  primarySoft: '#DDEBE8',
  done: '#3D7347',
  doneSoft: '#CFE3C6',
  warnText: '#8A5A00',
  warnBg: '#FBEFD5',
  infoText: '#3A5A8C',
  infoBg: '#E3EBF6',
  /** Parent mode only: delete, sign out. */
  danger: '#A33A3A',
  /** Decoration only (bear), never text. */
  bear: '#C98B4A',
  emoHappy: '#F2D27A',
  emoSad: '#9DB8D9',
  emoAngry: '#E3A49A',
  emoScared: '#B9A6D6',
  white: '#FFFFFF',
  /** Parent mode only: dims the screen behind a bottom sheet. */
  scrim: 'rgba(43,45,51,0.4)',
} as const;

/**
 * Palette of the drawn icon set and the bear (src/lib/iconArt.ts) — decoration only, never text.
 * Soft, low-saturation fills; the outline is always `colors.ink`.
 */
export const art = {
  outline: colors.ink,
  white: colors.white,
  skin: '#F4D3B5',
  blue: colors.emoSad,
  yellow: colors.emoHappy,
  red: colors.emoAngry,
  purple: colors.emoScared,
  green: '#B5D6A7',
  water: '#C4E2F2',
  grey: '#D9DDE3',
  soft: colors.primarySoft,
  bear: colors.bear,
  bearMuzzle: '#F3E1C8',
  blush: '#EBB3A6',
  hair: '#6B4F3A',
  hairGrey: '#CFCAC2',
  wood: '#D9AE78',
} as const;

export const fonts = {
  regular: 'Lexend_400Regular',
  medium: 'Lexend_500Medium',
  semibold: 'Lexend_600SemiBold',
} as const;

const t = (fontFamily: string, fontSize: number, lineHeight: number) => ({
  fontFamily,
  fontSize,
  lineHeight,
});

export const type = {
  // child mode (multiplied by font_scale, see childType())
  childTitle: t(fonts.semibold, 28, 36),
  childBody: t(fonts.regular, 22, 32),
  childLabel: t(fonts.medium, 18, 24),
  childButton: t(fonts.semibold, 22, 28),
  // parent mode
  h1: t(fonts.semibold, 20, 28),
  h2: t(fonts.semibold, 18, 24),
  body: t(fonts.regular, 16, 24),
  small: t(fonts.regular, 14, 20),
  /** Smallest size in the app. */
  label: t(fonts.medium, 13, 18),
} as const;

export function childType(
  key: 'childTitle' | 'childBody' | 'childLabel' | 'childButton',
  scale: FontScale,
) {
  const base = type[key];
  const f = FONT_SCALE_FACTOR[scale];
  return {
    ...base,
    fontSize: Math.round(base.fontSize * f),
    lineHeight: Math.round(base.lineHeight * f),
  };
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = {
  /** chips, inputs, selectable options */
  sm: 8,
  /** parent cards and buttons */
  md: 12,
  /** child tiles and buttons */
  lg: 20,
  pill: 999,
} as const;

export const touch = {
  parentMin: 48,
  childMin: 64,
  childPrimary: 80,
} as const;

/** Child mode is flat: no shadows; separation by background + 2dp borders (report §5.5.3). */
export const childBorder = { borderWidth: 2, borderColor: colors.line } as const;

/** Selected state for both modes: soft fill + 2dp primary border + ink text (04 §5.1). */
export const selected = {
  backgroundColor: colors.primarySoft,
  borderColor: colors.primary,
  borderWidth: 2,
} as const;
