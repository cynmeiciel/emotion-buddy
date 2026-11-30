import { breathAt, checkinTiles, FEELINGS, makeGameRounds } from '../feelings';

describe('checkinTiles (C6, FR-33)', () => {
  it('keeps the fixed order and only the enabled options', () => {
    expect(checkinTiles(['unknown', 'tired', 'happy']).map((f) => f.key)).toEqual([
      'happy',
      'tired',
      'unknown',
    ]);
  });
  it('maps kinds for the checkins table', () => {
    const kinds = Object.fromEntries(FEELINGS.map((f) => [f.key, f.kind]));
    expect(kinds.sad).toBe('emotion');
    expect(kinds.hungry).toBe('body');
    expect(kinds.unknown).toBe('unknown');
  });
  it('ignores unknown keys and never exceeds 9 tiles', () => {
    expect(checkinTiles(['nope'])).toEqual([]);
    expect(checkinTiles(FEELINGS.map((f) => f.key))).toHaveLength(9);
  });
});

describe('makeGameRounds (C8)', () => {
  it('asks each basic emotion once, with all 4 names and the right answer index', () => {
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const rounds = makeGameRounds(rand);
    expect(rounds.map((r) => r.face).sort()).toEqual(['angry', 'happy', 'sad', 'scared']);
    for (const r of rounds) {
      expect([...r.options].sort()).toEqual(['angry', 'happy', 'sad', 'scared']);
      expect(r.options[r.correct_index]).toBe(r.face);
    }
  });
});

describe('breathAt (C7)', () => {
  it('alternates in/out every `seconds`', () => {
    expect(breathAt(0, 4)).toEqual({ phase: 'in', step: 1 });
    expect(breathAt(3, 4)).toEqual({ phase: 'in', step: 4 });
    expect(breathAt(4, 4)).toEqual({ phase: 'out', step: 1 });
    expect(breathAt(8, 4)).toEqual({ phase: 'in', step: 1 });
  });
  it('clamps the rhythm to 3–6 s (report US-13)', () => {
    expect(breathAt(2, 1)).toEqual({ phase: 'in', step: 3 }); // treated as 3 s
    expect(breathAt(3, 1)).toEqual({ phase: 'out', step: 1 });
    expect(breathAt(3, 8)).toEqual({ phase: 'in', step: 4 }); // treated as 6 s
  });
});
