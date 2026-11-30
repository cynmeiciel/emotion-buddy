/// <reference types="jest" />
import { mockComplete } from '../mockLlm.ts';
import { StoryOutRaw, SummaryOut, TaskOutRaw } from '../schemas.ts';
import { checkStory, checkSummary, checkTask } from '../rules.ts';

describe('mock LLM produces outputs the real pipeline accepts', () => {
  it('task: attempt 0 has one MULTI_ACTION warn, attempt 1 is clean', () => {
    const a0 = TaskOutRaw.parse(
      JSON.parse(mockComplete('breakdown-task', { kind: 'task', title: 'Đánh răng' }, 0)),
    );
    const a1 = TaskOutRaw.parse(
      JSON.parse(mockComplete('breakdown-task', { kind: 'task', title: 'Đánh răng' }, 1)),
    );
    if (!('steps' in a0) || !('steps' in a1)) throw new Error('refusal');
    expect(checkTask({ title: 'Đánh răng', steps: a0.steps }).map((f) => f.code)).toEqual([
      'MULTI_ACTION',
    ]);
    expect(checkTask({ title: 'Đánh răng', steps: a1.steps })).toEqual([]);
  });

  it('story: valid schema, ratio ok, answers in story', () => {
    const raw = StoryOutRaw.parse(
      JSON.parse(
        mockComplete(
          'generate-story',
          {
            kind: 'story',
            situation: 'Đi cắt tóc',
            target_behavior: 'Ngồi yên trên ghế',
            place: 'tiệm tóc',
            pronoun: 'con',
          },
          0,
        ),
      ),
    );
    if (!('pages' in raw)) throw new Error('refusal');
    const pages = raw.pages.map((p) => ({
      text: p.sentences.map((s) => s.text).join(' '),
      icon_key: p.icon_key,
    }));
    const flags = checkStory(
      { title: raw.title, pages, questions: raw.questions },
      {
        age: 6,
        pronoun: 'con',
        sentenceKinds: raw.pages.flatMap((p) => p.sentences.map((s) => s.kind)),
      },
    );
    expect(flags.filter((f) => f.severity !== 'info')).toEqual([]);
  });

  it('summary: evidence codes are valid', () => {
    const obs = [1, 2, 3].map((i) => ({
      code: `o${i}`,
      slot: 'chiều',
      weekday: 'Thứ 3',
      place: 'school',
    }));
    const s = SummaryOut.parse(
      JSON.parse(
        mockComplete(
          'summarize-week',
          {
            kind: 'summary',
            observations: obs,
            library: [{ code: 's1', title: 'Con đi khám răng' }],
          },
          0,
        ),
      ),
    );
    expect(checkSummary(s, new Set(['o1', 'o2', 'o3']))).toEqual([]);
    expect(s.description).toMatch(/mock/);
  });
});
