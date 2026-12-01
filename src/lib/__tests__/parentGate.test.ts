import { isCorrect, newProblem } from '@/components/child/ParentGate';

describe('ParentGate (FR-41, T-11)', () => {
  it('checks the sum', () => {
    expect(isCorrect({ a: 2, b: 2 }, '4')).toBe(true);
    expect(isCorrect({ a: 2, b: 2 }, '9')).toBe(false);
  });
  it('a wrong answer always gets a different problem, sum ≤ 20', () => {
    // a random source that first repeats the previous problem, then moves on
    const seq = [0.1, 0.1, 0.1, 0.1, 0.5, 0.5];
    let i = 0;
    const rand = () => seq[i++ % seq.length]!;
    const prev = newProblem(undefined, rand);
    const next = newProblem(prev, rand);
    expect(next).not.toEqual(prev);
    for (let k = 0; k < 200; k++) {
      const p = newProblem();
      expect(p.a + p.b).toBeLessThanOrEqual(20);
      expect(p.a).toBeGreaterThan(0);
      expect(p.b).toBeGreaterThan(0);
    }
  });
});
