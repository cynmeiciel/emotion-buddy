import { looksMultiBehavior } from '@shared/rules.ts';
import {
  emptyAnswer,
  eventAtFrom,
  formatEventAt,
  isSolved,
  parseTime,
  reminderDays,
  reminderFireAt,
  shouldReveal,
  skip,
  tapOption,
  toStoryAnswers,
} from '../stories';

describe('looksMultiBehavior (T-17)', () => {
  it('suggests splitting joined behaviors', () => {
    expect(looksMultiBehavior('ngồi yên và há miệng và không khóc')).toBe(true);
    expect(looksMultiBehavior('chào cô rồi vào lớp')).toBe(true);
  });
  it('accepts one behavior', () => {
    expect(looksMultiBehavior('ngồi yên trên ghế')).toBe(false);
    expect(looksMultiBehavior('   ')).toBe(false);
  });
});

describe('question answers (T-21)', () => {
  it('dims wrong options, reveals after 2 wrong tries, counts attempts', () => {
    let s = emptyAnswer();
    s = tapOption(s, 0, 2);
    expect(s.wrong).toEqual([0]);
    expect(shouldReveal(s)).toBe(false);
    s = tapOption(s, 0, 2); // dimmed option: ignored
    expect(s.attempts).toBe(1);
    s = tapOption(s, 1, 2);
    expect(shouldReveal(s)).toBe(true);
    s = tapOption(s, 2, 2);
    expect(isSolved(s)).toBe(true);
    expect(shouldReveal(s)).toBe(false);
    expect(s.attempts).toBe(3);
    expect(tapOption(s, 1, 2)).toBe(s); // solved: nothing changes
  });

  it('skipping keeps attempts and records no choice', () => {
    const s = skip(tapOption(emptyAnswer(), 1, 0));
    expect(s.skipped).toBe(true);
    expect(toStoryAnswers([s], 2)).toEqual([
      { question_index: 0, chosen_index: null, attempts: 1 },
      { question_index: 1, chosen_index: null, attempts: 0 },
    ]);
  });
});

describe('reminders (T-20)', () => {
  it('parses times', () => {
    expect(parseTime('7:30')).toBe('07:30');
    expect(parseTime(' 18:05 ')).toBe('18:05');
    expect(parseTime('24:00')).toBeNull();
    expect(parseTime('7h30')).toBeNull();
  });

  it('builds event and fire time in UTC+7', () => {
    const ev = eventAtFrom('2026-12-02', '07:30');
    expect(ev.toISOString()).toBe('2026-12-02T00:30:00.000Z');
    expect(reminderFireAt(ev, 15).toISOString()).toBe('2026-12-02T00:15:00.000Z');
    expect(formatEventAt(ev)).toBe('07:30 ngày 2/12');
  });

  it('offers today + 6 days in the app time zone', () => {
    const days = reminderDays(new Date('2026-11-30T20:00:00Z')); // 03:00 on 1/12 in VN
    expect(days).toHaveLength(7);
    expect(days[0]).toEqual({ value: '2026-12-01', label: 'Hôm nay' });
    expect(days[1]!.label).toBe('Ngày mai');
    expect(days[2]).toEqual({ value: '2026-12-03', label: '3/12' });
  });
});
