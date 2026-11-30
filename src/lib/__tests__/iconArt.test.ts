import { ICON_KEYS } from '@shared/icons.ts';
import { bearSvg, DRAWN_ICON_KEYS, iconSvg } from '../iconArt';

describe('drawn icon set', () => {
  it('only draws catalog keys (keys are stored in the database)', () => {
    for (const k of DRAWN_ICON_KEYS) expect(ICON_KEYS).toContain(k);
  });
  it('produces complete SVG with no missing palette values', () => {
    for (const k of DRAWN_ICON_KEYS) {
      const svg = iconSvg(k)!;
      expect(svg).toMatch(/^<svg [^>]*viewBox="0 0 96 96">[\s\S]*<\/svg>$/);
      expect(svg).not.toMatch(/undefined|NaN/);
    }
    for (const p of ['idle', 'hello', 'praise'] as const)
      expect(bearSvg(p)).not.toMatch(/undefined|NaN/);
  });
  it('draws every catalog key, so a new icon cannot ship as an emoji by accident', () => {
    expect([...ICON_KEYS].filter((k) => !DRAWN_ICON_KEYS.includes(k))).toEqual([]);
  });
  it('returns null for an unknown key (AppIcon then falls back to the emoji)', () => {
    expect(iconSvg('not_a_key')).toBeNull();
  });
});
