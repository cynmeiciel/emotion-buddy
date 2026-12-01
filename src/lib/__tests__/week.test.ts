import {
  barsSummary,
  canGoNext,
  dayBars,
  observationCount,
  slotBars,
  summaryBlocker,
  weekRangeLabel,
  chartAxis,
} from '../week';

const stats = {
  by_day: [1, 0, 2, 0, 0, 3, 0].map((observations, i) => ({
    date: `2026-11-${String(23 + i).padStart(2, '0')}`,
    observations,
  })),
  by_slot: { morning: 1, noon: 0, afternoon: 4, evening: 1 },
};

describe('week helpers (P11)', () => {
  it('labels the week range', () => {
    expect(weekRangeLabel('2026-11-23')).toBe('23/11 – 29/11');
    expect(weekRangeLabel('2026-12-28')).toBe('28/12 – 03/01');
  });

  it('disables "next" on the current week only (app time zone)', () => {
    const now = new Date('2026-11-30T03:00:00Z'); // Monday 10:00 in VN
    expect(canGoNext('2026-11-30', now)).toBe(false);
    expect(canGoNext('2026-11-23', now)).toBe(true);
    // Sunday 23:30 UTC = Monday 06:30 VN → new week already started
    expect(canGoNext('2026-11-23', new Date('2026-11-29T23:30:00Z'))).toBe(true);
  });

  it('builds bars in fixed order', () => {
    expect(dayBars(stats).map((b) => b.value)).toEqual([1, 0, 2, 0, 0, 3, 0]);
    expect(slotBars(stats)).toEqual([
      { label: 'Sáng', value: 1 },
      { label: 'Trưa', value: 0 },
      { label: 'Chiều', value: 4 },
      { label: 'Tối', value: 1 },
    ]);
    expect(barsSummary('Theo khung giờ', slotBars(stats))).toBe(
      'Theo khung giờ: Sáng 1, Trưa 0, Chiều 4, Tối 1',
    );
  });

  it('needs 3 observations for the AI summary (T-22)', () => {
    expect(observationCount(stats)).toBe(6);
    expect(summaryBlocker(2)).toMatch(/ít nhất 3 ghi chép.*đang có 2/);
    expect(summaryBlocker(3)).toBeNull();
  });
});

describe('chartAxis', () => {
  it('uses whole numbers and leaves room above the tallest bar', () => {
    expect(chartAxis([0, 1, 1])).toEqual({ step: 1, sections: 2, max: 2, labels: ['0', '1', '2'] });
    expect(chartAxis([]).labels).toEqual(['0', '1', '2']);
    const big = chartAxis([3, 10]);
    expect(big.step).toBe(3);
    expect(big.max).toBeGreaterThan(10);
    expect(big.labels.every((l) => Number.isInteger(Number(l)))).toBe(true);
  });
});
