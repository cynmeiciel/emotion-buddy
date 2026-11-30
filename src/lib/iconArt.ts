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

/** Outlined thick line (limbs, handles): an ink stroke under a coloured one. */
const limb = (d: string, c: string, w = 8) =>
  `<path d="${d}" fill="none" stroke="${art.outline}" stroke-width="${w + 6}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dots = (y: number, dx = 12, r = 4) =>
  `<circle cx="${48 - dx}" cy="${y}" r="${r}" ${f(art.outline)}/><circle cx="${48 + dx}" cy="${y}" r="${r}" ${f(art.outline)}/>`;
const face = (fill: string, inner: string) =>
  `<circle cx="48" cy="48" r="36" ${f(fill)} ${S}/>${inner}`;
const hand = `<rect x="18" y="50" width="22" height="10" rx="5" transform="rotate(-35 29 55)" ${f(art.skin)} ${S}/>
    <rect x="30" y="28" width="9" height="30" rx="4.5" ${f(art.skin)} ${S}/>
    <rect x="39" y="22" width="9" height="34" rx="4.5" ${f(art.skin)} ${S}/>
    <rect x="48" y="24" width="9" height="32" rx="4.5" ${f(art.skin)} ${S}/>
    <rect x="57" y="30" width="9" height="28" rx="4.5" ${f(art.skin)} ${S}/>
    <path d="M28 52h40v14c0 10-8 18-18 18h-4c-10 0-18-8-18-18z" ${f(art.skin)} ${S}/>`;
const tooth = `<path d="M22 24c8-7 15-2 20-2s12-5 20 2c8 8 4 22 0 30-4 9-4 24-10 24-6 0-4-16-10-16s-4 16-10 16c-6 0-6-15-10-24-4-8-8-22 0-30z" ${f(art.white)} ${S}/>`;

type Hair = 'short' | 'long' | 'bun' | 'kid';
/** Head and shoulders: the one way people are drawn (same head, eyes and smile everywhere). */
function bust(shirt: string, hair: Hair, hairColor: string = art.hair, extra = ''): string {
  const back =
    hair === 'long'
      ? `<path d="M27 46c-3-20 7-30 21-30s24 10 21 30l3 18H24z" ${f(hairColor)} ${S}/>`
      : hair === 'bun'
        ? `<circle cx="48" cy="17" r="8" ${f(hairColor)} ${S}/>`
        : '';
  const top =
    hair === 'kid'
      ? `<path d="M29.1 38a19 19 0 0 1 37.8 0c-8-5-14-6-20-4 1-4 0-7-3-10-6 3-10 8-14.8 14z" ${f(hairColor)} ${S}/>`
      : `<path d="M29.1 38a19 19 0 0 1 37.8 0c-10-6-27.8-6-37.8 0z" ${f(hairColor)} ${S}/>`;
  return `${back}<path d="M16 90c0-18 14-28 32-28s32 10 32 28z" ${f(shirt)} ${S}/>
    <circle cx="48" cy="40" r="19" ${f(art.skin)} ${S}/>${top}
    <circle cx="41" cy="43" r="2.6" ${f(art.outline)}/><circle cx="55" cy="43" r="2.6" ${f(art.outline)}/>
    <path d="M42 51q6 5 12 0" fill="none" ${S2}/>${extra}`;
}
/** Whole small figure for actions (walk, run, line up). */
const figure = (x: number, y: number, c: string, s = 1) =>
  `<circle cx="${x}" cy="${y}" r="${9 * s}" ${f(art.skin)} ${S}/>
    <rect x="${x - 10 * s}" y="${y + 12 * s}" width="${20 * s}" height="${34 * s}" rx="${10 * s}" ${f(c)} ${S}/>`;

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
  placeholder: `<rect x="18" y="18" width="60" height="60" rx="14" ${f(art.white)} ${S} stroke-dasharray="7 8"/>`,

  // ---- hygiene
  toothpaste: `<g transform="rotate(-25 48 48)">
    <path d="M14 34h46c7 0 11 6 11 14s-4 14-11 14H14l5-14z" ${f(art.white)} ${S}/>
    <rect x="28" y="41" width="26" height="14" rx="7" ${f(art.blue)}/>
    <rect x="70" y="40" width="14" height="16" rx="3" ${f(art.blue)} ${S}/></g>`,
  rinse_mouth: `<circle cx="42" cy="48" r="30" ${f(art.skin)} ${S}/>
    <circle cx="32" cy="42" r="3" ${f(art.outline)}/><circle cx="50" cy="42" r="3" ${f(art.outline)}/>
    <ellipse cx="26" cy="56" rx="7" ry="6" ${f(art.blush)}/><ellipse cx="58" cy="56" rx="7" ry="6" ${f(art.blush)}/>
    <circle cx="42" cy="60" r="4" ${f(art.red)} ${S2}/>
    ${drop(80, 46, 0.8)}${drop(78, 66, 0.6)}`,
  wash_face: `<circle cx="48" cy="54" r="28" ${f(art.skin)} ${S}/>
    <path d="M34 54q5-4 10 0M52 54q5-4 10 0" fill="none" ${S2}/>
    <path d="M42 66q6 4 12 0" fill="none" ${S2}/>
    ${drop(30, 8, 0.8)}${drop(48, 4, 0.8)}${drop(66, 8, 0.8)}`,
  bath: `<path d="M78 44V20h-10" fill="none" ${S}/>
    <circle cx="30" cy="38" r="8" ${f(art.white)} ${S2}/><circle cx="44" cy="33" r="6" ${f(art.white)} ${S2}/><circle cx="58" cy="38" r="9" ${f(art.white)} ${S2}/>
    <path d="M12 50h72v6c0 14-10 22-24 22H36c-14 0-24-8-24-22z" ${f(art.white)} ${S}/>
    <rect x="8" y="44" width="80" height="9" rx="4.5" ${f(art.blue)} ${S}/>
    <path d="M26 78l-4 8M70 78l4 8" fill="none" ${S}/>`,
  towel: `<path d="M16 16h64" fill="none" ${S}/>
    <rect x="26" y="16" width="44" height="66" rx="4" ${f(art.blue)} ${S}/>
    <path d="M26 64h44M26 71h44" fill="none" stroke="${art.white}" stroke-width="3"/>
    <rect x="26" y="16" width="44" height="12" ${f(art.white)} ${S2}/>`,
  comb_hair: `<g transform="rotate(-15 48 48)">
    <rect x="12" y="28" width="72" height="16" rx="7" ${f(art.yellow)} ${S}/>
    <path d="M20 44v22M29 44v22M38 44v22M47 44v22M56 44v22M65 44v22M74 44v22" fill="none" ${S}/></g>`,

  // ---- food
  lunch: `<rect x="10" y="24" width="76" height="52" rx="9" ${f(art.red)} ${S}/>
    <rect x="17" y="31" width="36" height="38" rx="5" ${f(art.white)} ${S2}/>
    <rect x="57" y="31" width="22" height="17" rx="4" ${f(art.green)} ${S2}/>
    <rect x="57" y="52" width="22" height="17" rx="4" ${f(art.yellow)} ${S2}/>`,
  dinner: `${limb('M56 10 70 40', art.wood, 4)}${limb('M66 8 76 38', art.wood, 4)}
    <path d="M18 46c4-14 18-20 30-20s26 6 30 20z" ${f(art.white)} ${S}/>
    <path d="M10 46h76c0 18-14 30-38 30S10 64 10 46z" ${f(art.blue)} ${S}/>
    <rect x="36" y="74" width="24" height="8" rx="3" ${f(art.blue)} ${S}/>`,
  snack: `<path d="M48 30c0-8 2-12 6-16" fill="none" ${S}/>
    <path d="M52 22c6-8 16-8 18-4-6 6-12 6-18 4z" ${f(art.green)} ${S2}/>
    <path d="M48 32c-6-6-28-8-30 14-2 18 12 36 22 36 3 0 5-2 8-2s5 2 8 2c10 0 24-18 22-36-2-22-24-20-30-14z" ${f(art.red)} ${S}/>`,
  cup: `<path d="M66 38h6c6 0 9 5 9 12s-3 12-9 12h-6" fill="none" ${S}/>
    <rect x="20" y="26" width="46" height="54" rx="7" ${f(art.yellow)} ${S}/>
    <path d="M20 38h46" fill="none" ${S2}/>`,
  spoon: `${limb('M44 44 78 80', art.grey, 8)}
    <ellipse cx="32" cy="32" rx="15" ry="20" transform="rotate(-45 32 32)" ${f(art.grey)} ${S}/>
    <ellipse cx="29" cy="29" rx="6" ry="9" transform="rotate(-45 29 29)" ${f(art.white)}/>`,

  // ---- clothes
  pants: `<path d="M26 12h44l6 72H54l-6-46-6 46H20z" ${f(art.blue)} ${S}/>
    <path d="M27 22h42" fill="none" ${S2}/>`,
  socks: `<path d="M30 12h24v40l17 10c7 4 4 17-5 16l-29-4c-7-1-9-7-7-12z" ${f(art.red)} ${S}/>
    <rect x="30" y="12" width="24" height="11" ${f(art.white)} ${S2}/>
    <path d="M60 60c-4 4-4 10 0 14" fill="none" ${S2}/>`,
  pajamas: `<path d="M34 14 20 20 8 56l12 4 8-22v46h40V38l8 22 12-4-12-36-14-6c-4 8-24 8-28 0z" ${f(art.purple)} ${S}/>
    <circle cx="48" cy="38" r="2.5" ${f(art.outline)}/><circle cx="48" cy="52" r="2.5" ${f(art.outline)}/><circle cx="48" cy="66" r="2.5" ${f(art.outline)}/>
    <path d="M34 42a7 7 0 1 0 7 9 6 6 0 1 1-7-9z" ${f(art.yellow)} ${S2}/>
    <path d="M60 64l1.5 3 3 .5-2.2 2 .6 3-2.9-1.5-2.9 1.5.6-3-2.2-2 3-.5z" ${f(art.yellow)} ${S2}/>`,

  // ---- school
  teacher: `<rect x="8" y="8" width="80" height="44" rx="4" ${f(art.green)} ${S}/>
    <path d="M16 20h18M16 29h12M66 20h12" fill="none" stroke="${art.white}" stroke-width="3" stroke-linecap="round"/>
    ${bust(art.red, 'long')}`,
  book: `<path d="M8 28v52c14-3 28-1 40 5 12-6 26-8 40-5V28" ${f(art.blue)} ${S}/>
    <path d="M48 26c-10-6-24-8-36-6v52c12-2 26 0 36 6z" ${f(art.white)} ${S}/>
    <path d="M48 26c10-6 24-8 36-6v52c-12-2-26 0-36 6z" ${f(art.white)} ${S}/>
    <path d="M20 34c7-1 14 0 20 3M20 44c7-1 14 0 20 3M56 37c6-3 13-4 20-3M56 47c6-3 13-4 20-3" fill="none" stroke="${art.grey}" stroke-width="3" stroke-linecap="round"/>`,
  pencil: `<g transform="rotate(-40 48 48)">
    <rect x="6" y="40" width="12" height="16" rx="4" ${f(art.red)} ${S}/>
    <rect x="16" y="40" width="54" height="16" ${f(art.yellow)} ${S}/>
    <path d="M70 40l18 8-18 8z" ${f(art.wood)} ${S}/>
    <path d="M82 45.4 88 48l-6 2.6z" ${f(art.outline)}/></g>`,
  draw: `<rect x="10" y="12" width="58" height="72" rx="4" ${f(art.white)} ${S}/>
    <circle cx="28" cy="32" r="8" ${f(art.yellow)} ${S2}/>
    <path d="M14 78c8-16 18-18 26-10 6-8 14-10 22-2v12H14z" ${f(art.green)} ${S2}/>
    <g transform="rotate(-50 70 66)"><rect x="52" y="60" width="34" height="12" rx="3" ${f(art.red)} ${S}/><path d="M86 60l10 6-10 6z" ${f(art.red)} ${S}/></g>`,
  line_up: `<path d="M8 84h80" fill="none" ${S2}/>
    ${figure(22, 32, art.blue, 0.95)}${figure(48, 32, art.yellow, 0.95)}${figure(74, 32, art.red, 0.95)}`,

  // ---- health
  doctor: bust(
    art.white,
    'short',
    art.hair,
    `<path d="M40 63l8 14 8-14" fill="none" ${S2}/>
    <path d="M36 66c-2 10 2 16 8 16" fill="none" ${S2}/><circle cx="46" cy="82" r="3.5" ${f(art.grey)} ${S2}/>
    <path d="M60 72h10M65 67v10" fill="none" stroke="${art.red}" stroke-width="3" stroke-linecap="round"/>`,
  ),
  dentist: `<g transform="translate(-6 8) scale(0.9)">${tooth}</g>
    ${limb('M58 52 74 28', art.grey, 5)}
    <circle cx="76" cy="22" r="10" ${f(art.water)} ${S}/>`,
  dental_chair: `<path d="M30 86h40M50 86V70" fill="none" ${S}/>
    <path d="M68 52V18H56" fill="none" ${S}/><circle cx="52" cy="20" r="6" ${f(art.yellow)} ${S2}/>
    <path d="M8 24c0-4 3-6 7-5l5 1c3 1 4 3 5 6l7 26-14 4z" ${f(art.soft)} ${S}/>
    <path d="M24 52l14 6h38c5 0 8 3 8 7s-3 7-8 7H38c-7 0-12-3-16-8z" ${f(art.soft)} ${S}/>`,
  hospital: `<rect x="16" y="28" width="64" height="56" ${f(art.white)} ${S}/>
    <rect x="12" y="20" width="72" height="10" rx="3" ${f(art.blue)} ${S}/>
    <path d="M43 36h10v7h7v10h-7v7H43v-7h-7V43h7z" ${f(art.red)} ${S2}/>
    <rect x="40" y="66" width="16" height="18" ${f(art.soft)} ${S2}/>
    <rect x="22" y="66" width="10" height="10" rx="2" ${f(art.water)} ${S2}/><rect x="64" y="66" width="10" height="10" rx="2" ${f(art.water)} ${S2}/>`,
  haircut: `${limb('M30 40 84 64', art.grey, 6)}${limb('M30 60 84 36', art.grey, 6)}
    <circle cx="22" cy="34" r="10" ${f(art.red)} ${S}/><circle cx="22" cy="66" r="10" ${f(art.red)} ${S}/>
    <circle cx="22" cy="34" r="4" ${f(art.white)} ${S2}/><circle cx="22" cy="66" r="4" ${f(art.white)} ${S2}/>
    <circle cx="52" cy="50" r="3" ${f(art.outline)}/>`,

  // ---- transport
  motorbike: `${limb('M70 68 62 30', art.blue, 6)}<path d="M54 28h16" fill="none" ${S}/>
    ${limb('M36 66h28', art.blue, 6)}
    <path d="M12 64c0-12 10-20 22-20h10l6 20z" ${f(art.blue)} ${S}/>
    <rect x="24" y="36" width="24" height="8" rx="4" ${f(art.outline)}/>
    <circle cx="24" cy="70" r="10" ${f(art.grey)} ${S}/><circle cx="74" cy="70" r="10" ${f(art.grey)} ${S}/>`,
  bus: `<rect x="10" y="20" width="76" height="52" rx="10" ${f(art.yellow)} ${S}/>
    <rect x="17" y="28" width="14" height="16" rx="2" ${f(art.white)} ${S2}/><rect x="35" y="28" width="14" height="16" rx="2" ${f(art.white)} ${S2}/>
    <rect x="53" y="28" width="14" height="16" rx="2" ${f(art.white)} ${S2}/><rect x="71" y="28" width="9" height="16" rx="2" ${f(art.white)} ${S2}/>
    <path d="M10 56h76" fill="none" ${S2}/>
    <circle cx="28" cy="74" r="8" ${f(art.grey)} ${S}/><circle cx="68" cy="74" r="8" ${f(art.grey)} ${S}/>`,
  walk: `<path d="M18 88h60" fill="none" ${S2}/>
    ${limb('M48 54 58 70 60 84', art.purple, 9)}${limb('M50 34 60 48', art.skin, 6)}
    ${limb('M50 28 48 54', art.blue, 16)}
    ${limb('M48 54 40 70 32 82', art.purple, 9)}${limb('M50 34 40 48', art.skin, 6)}
    <circle cx="50" cy="15" r="10" ${f(art.skin)} ${S}/>`,

  // ---- feelings
  angry: face(
    art.red,
    `<path d="M28 32l14 7M68 32l-14 7" fill="none" ${S}/>${dots(46)}<path d="M36 66c6-5 18-5 24 0" fill="none" ${S}/>`,
  ),
  scared: face(
    art.purple,
    `<path d="M29 31q6-6 13-2M54 29q7-4 13 2" fill="none" ${S2}/>${dots(44, 12, 5)}<ellipse cx="48" cy="65" rx="7" ry="9" ${f(art.white)} ${S}/>`,
  ),
  calm: face(
    art.green,
    `<path d="M30 44q6 5 12 0M54 44q6 5 12 0" fill="none" ${S}/><path d="M40 60q8 6 16 0" fill="none" ${S}/>`,
  ),
  unknown: `<circle cx="48" cy="48" r="36" ${f(art.soft)} ${S}/>
    <path d="M37 37c0-11 22-13 22 0 0 9-11 9-11 19" fill="none" stroke="${art.outline}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="48" cy="69" r="4.5" ${f(art.outline)}/>`,

  // ---- body sensations
  too_loud: `<path d="M12 22l7 6M84 22l-7 6M8 36h9M88 36h-9" fill="none" ${S2}/>
    <circle cx="48" cy="52" r="27" ${f(art.skin)} ${S}/>
    <ellipse cx="20" cy="52" rx="8" ry="13" ${f(art.skin)} ${S}/><ellipse cx="76" cy="52" rx="8" ry="13" ${f(art.skin)} ${S}/>
    <path d="M36 45l7 3-7 3M60 45l-7 3 7 3" fill="none" ${S2}/>
    <path d="M42 64q6-4 12 0" fill="none" ${S2}/>`,
  tired: face(
    art.skin,
    `<path d="M30 44h12M54 44h12" fill="none" ${S}/><ellipse cx="48" cy="62" rx="6" ry="8" ${f(art.red)} ${S2}/>
    <path d="M70 8h10L70 18h10" fill="none" ${S2}/>`,
  ),
  hungry: `${limb('M16 40v40', art.grey, 5)}<path d="M10 16v16c0 6 12 6 12 0V16M16 16v14" fill="none" ${S2}/>
    <circle cx="48" cy="52" r="24" ${f(art.white)} ${S}/>
    <circle cx="48" cy="52" r="15" fill="none" stroke="${art.grey}" stroke-width="3"/>
    ${limb('M82 40v40', art.grey, 5)}<ellipse cx="82" cy="26" rx="7" ry="10" ${f(art.grey)} ${S}/>`,
  hurt: `<g transform="rotate(-40 48 48)">
    <rect x="10" y="36" width="76" height="24" rx="12" ${f(art.wood)} ${S}/>
    <rect x="36" y="38" width="24" height="20" rx="3" ${f(art.white)} ${S2}/>
    <circle cx="20" cy="44" r="1.6" ${f(art.outline)}/><circle cx="20" cy="52" r="1.6" ${f(art.outline)}/>
    <circle cx="76" cy="44" r="1.6" ${f(art.outline)}/><circle cx="76" cy="52" r="1.6" ${f(art.outline)}/></g>`,

  // ---- places
  home: `<rect x="62" y="20" width="9" height="18" ${f(art.red)} ${S}/>
    <rect x="20" y="44" width="56" height="40" ${f(art.white)} ${S}/>
    <path d="M10 48 48 16l38 32z" ${f(art.bear)} ${S}/>
    <rect x="42" y="60" width="14" height="24" rx="3" ${f(art.red)} ${S2}/>
    <rect x="26" y="54" width="11" height="11" rx="2" ${f(art.water)} ${S2}/>`,
  park: `<path d="M12 84h72" fill="none" ${S}/>
    <rect x="42" y="50" width="12" height="34" rx="3" ${f(art.wood)} ${S}/>
    <path d="M48 12c12 0 20 8 20 16 8 2 12 8 12 16 0 10-8 16-18 16H34c-10 0-18-6-18-16 0-8 4-14 12-16 0-8 8-16 20-16z" ${f(art.green)} ${S}/>`,
  playground: `<path d="M22 86V22M36 86V22" fill="none" ${S}/>
    <path d="M22 36h14M22 50h14M22 64h14" fill="none" ${S2}/>
    <rect x="18" y="16" width="24" height="7" rx="3" ${f(art.red)} ${S2}/>
    <path d="M38 22c10 0 15 4 20 16l12 28c3 6 6 10 14 10v8c-12 0-18-6-22-14L50 40c-3-6-7-9-12-9z" ${f(art.yellow)} ${S}/>`,
  supermarket: `<path d="M6 16h11l3 10" fill="none" ${S}/>
    <path d="M18 26h66l-8 32H28z" ${f(art.soft)} ${S}/>
    <path d="M23 37h57M26 48h52M40 26l2 32M60 26l-2 32" fill="none" ${S2}/>
    <path d="M28 58l-3 10h52" fill="none" ${S}/>
    <circle cx="32" cy="77" r="6" ${f(art.grey)} ${S}/><circle cx="70" cy="77" r="6" ${f(art.grey)} ${S}/>`,
  bedroom: `<rect x="8" y="28" width="12" height="56" rx="3" ${f(art.wood)} ${S}/>
    <path d="M16 68v16M84 68v16" fill="none" ${S}/>
    <rect x="14" y="52" width="74" height="17" rx="4" ${f(art.white)} ${S}/>
    <rect x="22" y="40" width="22" height="13" rx="6" ${f(art.white)} ${S}/>
    <path d="M42 46h40c4 0 6 2 6 6v17H42z" ${f(art.blue)} ${S}/>`,

  // ---- objects
  toy: `<rect x="14" y="52" width="32" height="32" rx="3" ${f(art.red)} ${S}/>
    <rect x="50" y="52" width="32" height="32" rx="3" ${f(art.blue)} ${S}/>
    <rect x="32" y="18" width="32" height="32" rx="3" ${f(art.yellow)} ${S}/>
    <circle cx="48" cy="34" r="6" fill="none" ${S2}/><path d="M24 68h12M66 62v12" fill="none" ${S2}/>`,
  tablet: `<rect x="18" y="8" width="60" height="80" rx="10" ${f(art.grey)} ${S}/>
    <rect x="24" y="16" width="48" height="58" rx="4" ${f(art.water)} ${S2}/>
    <circle cx="48" cy="81" r="2.8" ${f(art.outline)}/>`,
  tv: `<path d="M34 10l14 16 14-16" fill="none" ${S}/>
    <rect x="8" y="26" width="80" height="52" rx="8" ${f(art.grey)} ${S}/>
    <rect x="16" y="33" width="64" height="38" rx="4" ${f(art.water)} ${S2}/>
    <path d="M34 86h28M48 78v8" fill="none" ${S}/>`,
  music: `<path d="M34 66V26l42-12v42" fill="none" ${S}/>
    <path d="M34 26l42-12v10L34 36z" ${f(art.outline)}/>
    <ellipse cx="25" cy="68" rx="11" ry="8" transform="rotate(-20 25 68)" ${f(art.purple)} ${S}/>
    <ellipse cx="67" cy="58" rx="11" ry="8" transform="rotate(-20 67 58)" ${f(art.purple)} ${S}/>`,
  clock: `<circle cx="24" cy="22" r="10" ${f(art.red)} ${S}/><circle cx="72" cy="22" r="10" ${f(art.red)} ${S}/>
    <path d="M28 78l-6 8M68 78l6 8" fill="none" ${S}/>
    <circle cx="48" cy="52" r="30" ${f(art.white)} ${S}/>
    <path d="M48 52V34M48 52l12 8" fill="none" ${S}/><circle cx="48" cy="52" r="3" ${f(art.outline)}/>`,
  trash: `<path d="M40 22v-6h16v6" fill="none" ${S}/>
    <path d="M24 32h48l-5 52H29z" ${f(art.grey)} ${S}/>
    <rect x="18" y="22" width="60" height="10" rx="4" ${f(art.grey)} ${S}/>
    <path d="M38 42l2 32M48 42v32M58 42l-2 32" fill="none" ${S2}/>`,

  // ---- actions
  sit: `${limb('M32 62v22M64 62v22', art.wood, 6)}
    <rect x="24" y="12" width="13" height="46" rx="4" ${f(art.wood)} ${S}/>
    <rect x="24" y="52" width="48" height="11" rx="4" ${f(art.wood)} ${S}/>`,
  run: `<path d="M8 40h14M6 52h12M10 64h10" fill="none" ${S2}/>
    ${limb('M46 52 64 60 62 76', art.purple, 8)}${limb('M50 34 66 30', art.skin, 6)}
    ${limb('M52 28 46 52', art.blue, 12)}
    ${limb('M46 52 36 66 26 70', art.purple, 8)}${limb('M50 34 36 42', art.skin, 6)}
    <circle cx="56" cy="16" r="10" ${f(art.skin)} ${S}/>`,
  wait: `<rect x="22" y="8" width="52" height="9" rx="4" ${f(art.wood)} ${S}/>
    <rect x="22" y="79" width="52" height="9" rx="4" ${f(art.wood)} ${S}/>
    <path d="M28 17h40c0 16-14 22-14 31s14 15 14 31H28c0-16 14-22 14-31S28 33 28 17z" ${f(art.white)} ${S}/>
    <path d="M35 24h26c-2 8-10 11-13 17-3-6-11-9-13-17z" ${f(art.yellow)}/>
    <path d="M33 76c2-8 9-12 15-12s13 4 15 12z" ${f(art.yellow)}/>`,
  play: `<path d="M22 30h18c-4-10 4-16 8-16s12 6 8 16h18v18c10-4 16 4 16 8s-6 12-16 8v18H56c4 10-4 14-8 14s-12-4-8-14H22V64c-10 4-14-4-14-8s4-12 14-8z" ${f(art.purple)} ${S}/>`,
  clean_up: `<circle cx="34" cy="30" r="11" ${f(art.red)} ${S}/>
    <rect x="52" y="16" width="20" height="20" rx="3" transform="rotate(15 62 26)" ${f(art.blue)} ${S}/>
    <path d="M16 52h64v30c0 2-2 4-4 4H20c-2 0-4-2-4-4z" ${f(art.wood)} ${S}/>
    <rect x="12" y="44" width="72" height="11" rx="3" ${f(art.wood)} ${S}/>`,
  open_mouth: face(
    art.skin,
    `${dots(40)}<ellipse cx="48" cy="62" rx="14" ry="12" ${f(art.red)} ${S}/>
    <path d="M37 56h22v3a3 3 0 0 1-3 3H40a3 3 0 0 1-3-3z" ${f(art.white)}/>`,
  ),
  listen: `<path d="M78 34q6 10 0 20M85 27q10 17 0 34" fill="none" ${S2}/>
    <path d="M50 14c-16 0-26 12-26 28 0 10 6 14 8 20 2 8 0 20 11 20 8 0 10-8 12-12 4-8 16-12 16-28 0-16-9-28-21-28z" ${f(art.skin)} ${S}/>
    <path d="M44 34c6-4 14 0 14 8 0 6-8 8-8 16" fill="none" ${S2}/>`,
  breathe: `<circle cx="38" cy="50" r="28" ${f(art.skin)} ${S}/>
    <path d="M24 46q5 4 10 0M42 46q5 4 10 0" fill="none" ${S2}/>
    <circle cx="48" cy="62" r="3.5" ${f(art.outline)}/>
    <path d="M62 52c10 0 18-4 15-11-3-6-11-3-8 2M62 62h20c6 0 8 7 3 10" fill="none" ${S2}/>`,
  bubbles: `<circle cx="36" cy="58" r="22" ${f(art.soft)} ${S}/><circle cx="66" cy="32" r="15" ${f(art.soft)} ${S}/><circle cx="72" cy="72" r="10" ${f(art.soft)} ${S}/>
    <path d="M24 52q3-9 12-10M58 28q2-6 8-7" fill="none" stroke="${art.white}" stroke-width="4" stroke-linecap="round"/>`,
  wave: `<path d="M12 30q-6 10 0 20M84 30q6 10 0 20" fill="none" ${S2}/>
    <g transform="rotate(-15 48 52) translate(0 4)">${hand}</g>`,

  // ---- people
  mom: bust(art.red, 'long'),
  dad: bust(art.blue, 'short'),
  grandparent: bust(
    art.purple,
    'bun',
    art.hairGrey,
    `<circle cx="41" cy="43" r="6" fill="none" ${S2}/><circle cx="55" cy="43" r="6" fill="none" ${S2}/><path d="M47 43h2" fill="none" ${S2}/>`,
  ),
  friend: `<g transform="translate(48 92) scale(0.85) translate(-48 -92)">${bust(art.yellow, 'kid')}</g>`,
  adult_helps: `${limb('M44 52Q54 64 60 62', art.skin, 5)}
    <circle cx="32" cy="22" r="11" ${f(art.skin)} ${S}/><rect x="19" y="36" width="26" height="48" rx="13" ${f(art.blue)} ${S}/>
    <circle cx="68" cy="44" r="9" ${f(art.skin)} ${S}/><rect x="58" y="56" width="20" height="28" rx="10" ${f(art.yellow)} ${S}/>
    <path d="M8 86h80" fill="none" ${S2}/>`,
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
