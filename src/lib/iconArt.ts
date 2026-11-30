/**
 * Drawn icon set (replaces the emoji placeholders, report §6.1.4). Made for this project, so the team
 * owns it — no third-party licence. One SVG string per catalog key; used by AppIcon (SvgXml), the
 * PDF templates (inline SVG) and the style preview. Keys without art fall back to the emoji glyph.
 *
 * Style guide (keep every new icon to it):
 *  - viewBox 0 0 96 96, drawing inside ~8..88 (no edge-to-edge shapes);
 *  - one outline: colors.ink, 3 px, round caps and joins; details 2 px at most;
 *  - flat fills from `art` (tokens.ts): no gradients, shadows, text or tiny details;
 *  - one main object, seen from the front or the side; people only when the action needs them;
 *  - faces: two dot eyes + one mouth line, nothing else.
 * Pure TS (no React Native) so jest and the PDF can use it.
 */
import { art } from '@/theme/tokens';

const S = `stroke="${art.outline}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`;
const S2 = `stroke="${art.outline}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
const f = (c: string) => `fill="${c}"`;
const drop = (x: number, y: number, s = 1) =>
  `<path d="M${x} ${y} c${-4 * s} ${7 * s} ${-5 * s} ${10 * s} ${-5 * s} ${12 * s} a${5 * s} ${5 * s} 0 0 0 ${10 * s} 0 c0 ${-2 * s} ${-1 * s} ${-5 * s} ${-5 * s} ${-12 * s}z" ${f(art.water)} ${S2}/>`;

const ART: Record<string, string> = {
  toothbrush: `<g transform="rotate(-35 48 50)">
    <rect x="4" y="52" width="66" height="14" rx="7" ${f(art.blue)} ${S}/>
    <rect x="62" y="46" width="28" height="20" rx="5" ${f(art.white)} ${S}/>
    <path d="M68 46V32M76 46V32M84 46V32" fill="none" ${S}/></g>`,

  brush_teeth: `<path d="M22 24c8-7 15-2 20-2s12-5 20 2c8 8 4 22 0 30-4 9-4 24-10 24-6 0-4-16-10-16s-4 16-10 16c-6 0-6-15-10-24-4-8-8-22 0-30z" ${f(art.white)} ${S}/>
    <g transform="translate(58 64) rotate(-55)">
    <rect x="0" y="-5" width="34" height="10" rx="5" ${f(art.blue)} ${S}/>
    <rect x="28" y="-8" width="14" height="13" rx="3" ${f(art.white)} ${S}/></g>`,

  wash_hands: `<rect x="18" y="50" width="22" height="10" rx="5" transform="rotate(-35 29 55)" ${f(art.skin)} ${S}/>
    <rect x="30" y="28" width="9" height="30" rx="4.5" ${f(art.skin)} ${S}/>
    <rect x="39" y="22" width="9" height="34" rx="4.5" ${f(art.skin)} ${S}/>
    <rect x="48" y="24" width="9" height="32" rx="4.5" ${f(art.skin)} ${S}/>
    <rect x="57" y="30" width="9" height="28" rx="4.5" ${f(art.skin)} ${S}/>
    <path d="M28 52h40v14c0 10-8 18-18 18h-4c-10 0-18-8-18-18z" ${f(art.skin)} ${S}/>
    ${drop(78, 14)}${drop(16, 20, 0.8)}
    <circle cx="76" cy="44" r="5" ${f(art.white)} ${S2}/><circle cx="84" cy="54" r="3.5" ${f(art.white)} ${S2}/>`,

  toilet: `<rect x="26" y="12" width="40" height="24" rx="5" ${f(art.white)} ${S}/>
    <rect x="16" y="38" width="64" height="9" rx="4.5" ${f(art.blue)} ${S}/>
    <path d="M20 47h56c0 14-9 22-20 24l3 13H37l3-13c-11-2-20-10-20-24z" ${f(art.white)} ${S}/>
    <path d="M58 20h-8" fill="none" ${S}/>`,

  breakfast: `<ellipse cx="48" cy="60" rx="38" ry="22" ${f(art.white)} ${S}/>
    <ellipse cx="48" cy="60" rx="27" ry="14" fill="none" stroke="${art.grey}" stroke-width="3"/>
    <path d="M30 56c-3-10 10-14 16-9 8-7 22 1 17 11 2 9-17 11-23 7-8 4-14-2-10-9z" ${f(art.white)} ${S2}/>
    <circle cx="47" cy="56" r="7.5" ${f(art.yellow)} ${S2}/>`,

  drink_water: `<path d="M31 44h34l-3 37H34z" ${f(art.water)}/>
    <path d="M31 44c6 3 12 3 17 0s11-3 17 0" fill="none" ${S2}/>
    <path d="M26 16h44l-6 68H32z" fill="none" ${S}/>`,

  shirt: `<path d="M34 16 20 22 10 40l12 6 4-6v42h44V40l4 6 12-6-10-18-14-6c-4 8-24 8-28 0z" ${f(art.blue)} ${S}/>`,

  shoes: `<path d="M12 64V42c0-4 3-6 6-6h14c3 10 10 14 22 15l18 3c9 2 14 6 14 13v1H12z" ${f(art.red)} ${S}/>
    <rect x="9" y="66" width="80" height="11" rx="5.5" ${f(art.white)} ${S}/>
    <path d="M38 44l6-4M44 48l6-4" fill="none" ${S2}/>`,

  backpack: `<path d="M38 24v-5c0-6 4-9 10-9s10 3 10 9v5" fill="none" ${S}/>
    <rect x="20" y="24" width="56" height="62" rx="16" ${f(art.red)} ${S}/>
    <path d="M20 44c10 6 46 6 56 0" fill="none" ${S}/>
    <rect x="32" y="56" width="32" height="20" rx="6" ${f(art.yellow)} ${S}/>`,

  school: `<path d="M48 8v14" fill="none" ${S}/><path d="M48 8h12l-3 4 3 4H48" ${f(art.red)} ${S2}/>
    <path d="M10 42 48 20l38 22z" ${f(art.red)} ${S}/>
    <rect x="18" y="42" width="60" height="42" ${f(art.yellow)} ${S}/>
    <rect x="40" y="60" width="16" height="24" rx="3" ${f(art.soft)} ${S}/>
    <rect x="24" y="50" width="11" height="11" rx="2" ${f(art.white)} ${S2}/>
    <rect x="61" y="50" width="11" height="11" rx="2" ${f(art.white)} ${S2}/>`,

  sleep: `<path d="M56 14a32 32 0 1 0 28 46 26 26 0 1 1-28-46z" ${f(art.yellow)} ${S}/>
    <path d="M14 22h12L14 34h12M24 46h8l-8 8h8" fill="none" ${S}/>`,

  car: `<path d="M10 64V54c0-5 3-8 8-8l9-14c2-3 5-5 9-5h22c4 0 7 2 9 5l9 14c6 0 10 3 10 8v10z" ${f(art.blue)} ${S}/>
    <path d="M31 46l6-11h9v11zM53 46V35h8l7 11z" ${f(art.white)} ${S2}/>
    <circle cx="29" cy="65" r="9" ${f(art.grey)} ${S}/><circle cx="67" cy="65" r="9" ${f(art.grey)} ${S}/>`,

  happy: `<circle cx="48" cy="48" r="36" ${f(art.yellow)} ${S}/>
    <circle cx="36" cy="42" r="4" ${f(art.outline)}/><circle cx="60" cy="42" r="4" ${f(art.outline)}/>
    <path d="M32 56c8 12 24 12 32 0" fill="none" ${S}/>`,

  sad: `<circle cx="48" cy="48" r="36" ${f(art.blue)} ${S}/>
    <circle cx="36" cy="44" r="4" ${f(art.outline)}/><circle cx="60" cy="44" r="4" ${f(art.outline)}/>
    <path d="M30 34l10-4M66 34l-10-4" fill="none" ${S2}/>
    <path d="M34 66c8-9 20-9 28 0" fill="none" ${S}/>${drop(66, 50, 0.7)}`,
};

/** Full <svg> markup for a key, or null when the key has no drawing yet (caller shows the emoji). */
export function iconSvg(key: string, size = 96): string | null {
  const body = ART[key];
  return body
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 96 96">${body}</svg>`
    : null;
}

export const DRAWN_ICON_KEYS = Object.keys(ART);

// ---------- bear ----------

export type BearPose = 'idle' | 'hello' | 'praise';

/** The bear: idle (neutral), hello (C1 greeting, raised paw), praise (Praise overlay, happy eyes). */
export function bearSvg(pose: BearPose = 'idle', size = 120): string {
  const eyes =
    pose === 'praise'
      ? `<path d="M38 60q6-7 12 0M70 60q6-7 12 0" fill="none" ${S}/>`
      : `<circle cx="44" cy="58" r="4.5" ${f(art.outline)}/><circle cx="76" cy="58" r="4.5" ${f(art.outline)}/>`;
  const mouth =
    pose === 'idle'
      ? `<path d="M60 80v4" fill="none" ${S2}/>`
      : `<path d="M52 84q8 7 16 0" fill="none" ${S2}/>`;
  const blush =
    pose === 'praise'
      ? `<ellipse cx="34" cy="72" rx="6" ry="4" ${f(art.blush)}/><ellipse cx="86" cy="72" rx="6" ry="4" ${f(art.blush)}/>`
      : '';
  const paw =
    pose === 'hello'
      ? `<ellipse cx="108" cy="64" rx="12" ry="14" transform="rotate(20 108 64)" ${f(art.bear)} ${S}/>
         <ellipse cx="109" cy="62" rx="5" ry="6" transform="rotate(20 109 62)" ${f(art.bearMuzzle)}/>`
      : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 128 120">
    <circle cx="30" cy="30" r="16" ${f(art.bear)} ${S}/><circle cx="90" cy="30" r="16" ${f(art.bear)} ${S}/>
    <circle cx="30" cy="30" r="7" ${f(art.bearMuzzle)}/><circle cx="90" cy="30" r="7" ${f(art.bearMuzzle)}/>
    <circle cx="60" cy="64" r="44" ${f(art.bear)} ${S}/>
    <ellipse cx="60" cy="80" rx="20" ry="15" ${f(art.bearMuzzle)} ${S2}/>
    <ellipse cx="60" cy="74" rx="6" ry="4.5" ${f(art.outline)}/>
    ${eyes}${mouth}${blush}${paw}</svg>`;
}
