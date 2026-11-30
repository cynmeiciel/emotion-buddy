import type { Child, Observation, Story, Task } from '@shared/types.ts';
import { mergeObservations } from '../observations';
import {
  contentsLine,
  esc,
  journalSection,
  journalWeekStarts,
  renderExport,
} from '../pdf/templates';

const child = { id: 'c1', nickname: 'Bin <3' } as Child;
const task = (over: Partial<Task>): Task => ({
  id: 't1',
  child_id: 'c1',
  title: 'Đánh răng',
  note: null,
  prompt_level: 'full',
  source: 'ai',
  status: 'approved',
  flags: [],
  approved_at: '2026-11-20T03:00:00Z',
  updated_at: '2026-11-20T03:00:00Z',
  revision: 2,
  steps: [{ position: 0, text: 'Lấy bàn chải', icon_key: 'toothbrush' }],
  ...over,
});
const story = {
  id: 's1',
  title: 'Đi cắt tóc',
  situation: 'cắt tóc',
  place: null,
  source: 'manual',
  status: 'draft',
  approved_at: null,
  pages: [{ position: 0, text: 'Trang nháp', icon_key: 'placeholder' }],
  questions: [],
} as unknown as Story;
const obs = (id: string, at: string, updated = at, deleted = false): Observation => ({
  id,
  child_id: 'c1',
  occurred_at: at,
  place: 'home',
  what: `Ghi chép ${id}`,
  before_text: null,
  after_text: null,
  intensity: 'mild',
  updated_at: updated,
  deleted,
});
const sel = { schedules: [], tasks: [], stories: [], journalWeeks: 0, withSummary: false };

describe('PDF templates (FR-62, T-34)', () => {
  it('escapes user text and keeps Vietnamese as-is', () => {
    expect(esc('<b>"a" & \'b\'</b>')).toBe('&lt;b&gt;&quot;a&quot; &amp; &#39;b&#39;&lt;/b&gt;');
    const html = renderExport(child, { ...sel, tasks: [task({})] }, []);
    expect(html).toContain('Bin &lt;3');
    expect(html).toContain('Lấy bàn chải');
    expect(html).toContain('<meta charset="utf-8">');
  });
  it('labels approved AI content and never renders drafts', () => {
    const html = renderExport(
      child,
      {
        ...sel,
        tasks: [task({}), task({ id: 't2', title: 'Việc nháp', status: 'draft' })],
        stories: [story],
      },
      [],
    );
    expect(html).toContain('AI soạn, phụ huynh đã duyệt ngày 20/11/2026');
    expect(html).not.toContain('Việc nháp');
    expect(html).not.toContain('Trang nháp');
  });
  it('journal has no AI summary unless ticked, and labels it as reference when present', () => {
    const week = {
      weekStart: '2026-11-23',
      stats: null,
      observations: [obs('a', '2026-11-24T10:00:00Z')],
    };
    expect(journalSection([week])).not.toContain('Tóm tắt tuần');
    const withSum = journalSection([
      {
        ...week,
        summary: { description: 'Tuần ổn', patterns: [], suggestions: [], flags: [], cached: true },
      },
    ]);
    expect(withSum).toContain('chỉ để tham khảo');
    expect(withSum).toContain('Nhật ký tuần 23/11/2026 – 29/11/2026');
  });
  it('says what the file contains', () => {
    expect(
      contentsLine({ schedules: 0, tasks: 1, stories: 0, journalWeeks: 2, withSummary: true }),
    ).toBe('File gồm: 1 việc, nhật ký 2 tuần (kèm tóm tắt AI).');
    expect(
      contentsLine({ schedules: 0, tasks: 0, stories: 0, journalWeeks: 0, withSummary: false }),
    ).toBe('Chọn ít nhất một nội dung để xuất.');
  });
  it('journal weeks end with the current week (UTC+7)', () => {
    expect(journalWeekStarts(2, new Date('2026-11-30T03:00:00Z'))).toEqual([
      '2026-11-23',
      '2026-11-30',
    ]);
  });
});

describe('mergeObservations', () => {
  it('newer updated_at wins, deleted dropped, newest first', () => {
    const list = mergeObservations(
      [obs('a', '2026-11-24T10:00:00Z'), obs('b', '2026-11-25T10:00:00Z')],
      [
        obs('b', '2026-11-25T10:00:00Z', '2026-11-26T00:00:00Z', true),
        obs('c', '2026-11-26T10:00:00Z'),
      ],
    );
    expect(list.map((o) => o.id)).toEqual(['c', 'a']);
  });
});
