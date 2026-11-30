/**
 * Bear animations as Lottie JSON (tech-stack: "File Lottie nhóm tự làm"), built from the same
 * geometry as bearSvg() in iconArt.ts, so the last frame of each animation IS the static pose and
 * the hand-over is seamless. Pure TS — tested in jest, previewable with lottie-web.
 *
 * Report Bảng 54: motion 'off' → static bear only; 'reduced' → only the short praise; 'normal' →
 * praise and hello. Praise ≤ 2 s. No flashing, no shaking: one gentle bounce, one slow wave.
 * Breathing stays in Breathe.tsx (Reanimated) because it follows the parent's breath_seconds.
 */
import { art } from '@/theme/tokens';
import type { BearPose } from './iconArt';

export const FPS = 30;
export const ANIMATED_POSES = ['hello', 'praise'] as const;
export type AnimatedPose = (typeof ANIMATED_POSES)[number];

type V2 = [number, number];
type Prop = { a: 0; k: unknown } | { a: 1; k: Key[] };
type Key = {
  t: number;
  s: number[];
  i?: { x: number[]; y: number[] };
  o?: { x: number[]; y: number[] };
};

const rgba = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1];
};
const st = (k: unknown): Prop => ({ a: 0, k });
const ease = { i: { x: [0.42], y: [1] }, o: { x: [0.58], y: [0] } };
/** Animated property from [frame, value] pairs, eased in and out. */
const anim = (keys: [number, number[]][]): Prop => ({
  a: 1,
  k: keys.map(([t, s], n) => (n < keys.length - 1 ? { t, s, ...ease } : { t, s })),
});

const tr = (o: { a?: V2; p?: V2; r?: number | Prop; s?: number | Prop; op?: Prop } = {}) => ({
  ty: 'tr',
  a: st(o.a ?? [0, 0]),
  p: st(o.p ?? [0, 0]),
  s: typeof o.s === 'object' ? o.s : st([o.s ?? 100, o.s ?? 100]),
  r: typeof o.r === 'object' ? o.r : st(o.r ?? 0),
  o: o.op ?? st(100),
  sk: st(0),
  sa: st(0),
});
const fill = (hex: string) => ({ ty: 'fl', c: st(rgba(hex)), o: st(100), r: 1 });
const stroke = (w: number) => ({
  ty: 'st',
  c: st(rgba(art.outline)),
  o: st(100),
  w: st(w),
  lc: 2,
  lj: 2,
});
const ellipse = (c: V2, r: V2) => ({ ty: 'el', p: st(c), s: st([r[0] * 2, r[1] * 2]), d: 1 });
/** Quadratic curve p0 → p2 with control q, as a Lottie bezier (open path). */
const quad = (p0: V2, q: V2, p2: V2) => ({
  ty: 'sh',
  ks: st({
    c: false,
    v: [p0, p2],
    o: [
      [(2 / 3) * (q[0] - p0[0]), (2 / 3) * (q[1] - p0[1])],
      [0, 0],
    ],
    i: [
      [0, 0],
      [(2 / 3) * (q[0] - p2[0]), (2 / 3) * (q[1] - p2[1])],
    ],
  }),
});
/** One shape group: geometry first, then its fill/stroke (Lottie styles apply to shapes above them). */
const g = (items: object[], t: object = tr()) => ({ ty: 'gr', it: [...items, t] });
/** Sub-groups listed bottom → top like SVG; Lottie paints the first item on top, so reverse. */
const stack = (groups: object[], t: object = tr()) => ({
  ty: 'gr',
  it: [...[...groups].reverse(), t],
});

const disc = (c: V2, r: V2, color: string, w = 0) =>
  // stroke before fill: the earlier style paints on top, so the full outline stays visible
  g([ellipse(c, r), ...(w ? [stroke(w)] : []), fill(color)]);
const line = (p0: V2, q: V2, p2: V2, w: number) => g([quad(p0, q, p2), stroke(w)]);

function face(pose: BearPose, blushOpacity?: Prop): object[] {
  const eyes =
    pose === 'praise'
      ? [line([38, 60], [44, 53], [50, 60], 3), line([70, 60], [76, 53], [82, 60], 3)]
      : [disc([44, 58], [4.5, 4.5], art.outline), disc([76, 58], [4.5, 4.5], art.outline)];
  const cheek = (c: V2) => g([ellipse(c, [6, 4]), fill(art.blush)], tr({ op: blushOpacity }));
  const blush = pose === 'praise' ? [cheek([34, 72]), cheek([86, 72])] : [];
  return [
    disc([30, 30], [16, 16], art.bear, 3),
    disc([90, 30], [16, 16], art.bear, 3),
    disc([30, 30], [7, 7], art.bearMuzzle),
    disc([90, 30], [7, 7], art.bearMuzzle),
    disc([60, 64], [44, 44], art.bear, 3),
    disc([60, 80], [20, 15], art.bearMuzzle, 2),
    disc([60, 74], [6, 4.5], art.outline),
    ...eyes,
    line([52, 84], [60, 91], [68, 84], 2),
    ...blush,
  ];
}

const layer = (
  ind: number,
  nm: string,
  shapes: object[],
  op: number,
  ks: Partial<Record<'a' | 'p' | 's', Prop>> = {},
) => ({
  ddd: 0,
  ind,
  ty: 4,
  nm,
  sr: 1,
  ks: {
    o: st(100),
    r: st(0),
    p: ks.p ?? st([0, 0, 0]),
    a: ks.a ?? st([0, 0, 0]),
    s: ks.s ?? st([100, 100, 100]),
  },
  ao: 0,
  shapes: [...shapes].reverse(),
  ip: 0,
  op,
  st: 0,
  bm: 0,
});

const doc = (nm: string, op: number, layers: object[]) => ({
  v: '5.7.4',
  fr: FPS,
  ip: 0,
  op,
  w: 128,
  h: 120,
  nm,
  ddd: 0,
  assets: [],
  layers, // first layer is drawn on top
});

function hello() {
  const op = 45; // 1.5 s: two slow waves, ends with the paw in the static "hello" pose
  const paw = stack(
    [
      g(
        [ellipse([108, 64], [12, 14]), stroke(3), fill(art.bear)],
        tr({ a: [108, 64], p: [108, 64], r: 20 }),
      ),
      g(
        [ellipse([109, 62], [5, 6]), fill(art.bearMuzzle)],
        tr({ a: [109, 62], p: [109, 62], r: 20 }),
      ),
    ],
    tr({
      a: [100, 76],
      p: [100, 76],
      r: anim([
        [0, [0]],
        [8, [-25]],
        [16, [10]],
        [24, [-25]],
        [32, [10]],
        [40, [0]],
      ]),
    }),
  );
  return doc('bear-hello', op, [layer(2, 'paw', [paw], op), layer(1, 'bear', face('hello'), op)]);
}

function praise() {
  const op = 54; // 1.8 s (≤ 2 s, report Bảng 54): blush fades in, one soft bounce, settles
  const blush = anim([
    [0, [0]],
    [10, [100]],
  ]);
  const bounce = anim([
    [0, [100, 100, 100]],
    [10, [104, 106, 100]],
    [20, [100, 100, 100]],
    [30, [102, 103, 100]],
    [40, [100, 100, 100]],
  ]);
  return doc('bear-praise', op, [
    layer(1, 'bear', face('praise', blush), op, {
      a: st([60, 108, 0]),
      p: st([60, 108, 0]),
      s: bounce,
    }),
  ]);
}

const cache = new Map<AnimatedPose, object>();
/** Lottie animation object for an animated pose (built once). */
export function bearLottie(pose: AnimatedPose): object {
  let a = cache.get(pose);
  if (!a) cache.set(pose, (a = pose === 'hello' ? hello() : praise()));
  return a;
}

/** Report Bảng 54: which poses animate at each motion level. */
export function bearAnimates(
  pose: BearPose,
  motion: 'off' | 'reduced' | 'normal',
): pose is AnimatedPose {
  if (motion === 'off') return false;
  if (motion === 'reduced') return pose === 'praise';
  return pose === 'hello' || pose === 'praise';
}
