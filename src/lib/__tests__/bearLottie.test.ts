import { bearAnimates, bearLottie, FPS } from '../bearLottie';

type Key = { t: number; s: number[] };
type Prop = { a: 0 | 1; k: unknown };

/** Every animated property in the document. */
function animated(node: unknown, out: Key[][] = []): Key[][] {
  if (Array.isArray(node)) node.forEach((n) => animated(n, out));
  else if (node && typeof node === 'object') {
    const p = node as Prop;
    if (p.a === 1 && Array.isArray(p.k)) out.push(p.k as Key[]);
    else Object.values(node).forEach((v) => animated(v, out));
  }
  return out;
}

describe('bear Lottie (report Bảng 54)', () => {
  it('respects the motion setting', () => {
    expect(bearAnimates('praise', 'off')).toBe(false);
    expect(bearAnimates('hello', 'off')).toBe(false);
    expect(bearAnimates('praise', 'reduced')).toBe(true);
    expect(bearAnimates('hello', 'reduced')).toBe(false);
    expect(bearAnimates('hello', 'normal')).toBe(true);
    expect(bearAnimates('idle', 'normal')).toBe(false);
  });

  it('praise lasts at most 2 s and plays once', () => {
    const doc = bearLottie('praise') as { op: number; ip: number; fr: number };
    expect(doc.fr).toBe(FPS);
    expect((doc.op - doc.ip) / doc.fr).toBeLessThanOrEqual(2);
  });

  it('ends on the static pose (scale 100, rotation 0, blush fully shown)', () => {
    for (const pose of ['hello', 'praise'] as const) {
      for (const keys of animated(bearLottie(pose))) {
        const last = keys[keys.length - 1]!.s;
        expect([[0], [100], [100, 100, 100]]).toContainEqual(last);
      }
    }
  });

  it('never changes faster than 3 times a second (no flashing, G2)', () => {
    for (const pose of ['hello', 'praise'] as const) {
      for (const keys of animated(bearLottie(pose))) {
        for (let i = 1; i < keys.length; i++) {
          expect(keys[i]!.t - keys[i - 1]!.t).toBeGreaterThanOrEqual(FPS / 4);
        }
      }
    }
  });
});
