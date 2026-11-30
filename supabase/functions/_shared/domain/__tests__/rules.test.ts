/// <reference types="jest" />
import {
  checkStory,
  checkSummary,
  checkTask,
  countWords,
  flagKey,
  shouldRegenerate,
} from '../rules.ts';
import { evaluateStoryApproval, evaluateTaskApproval, aiDraftLabel } from '../approval.ts';
import { searchIcons, isIconKey } from '../icons.ts';
import { weekStartOf, slotOf, localDate, addDays } from '../dates.ts';
import { TaskOutRaw, StoryOutRaw } from '../schemas.ts';

const codes = (fs: { code: string }[]) => fs.map((f) => f.code);

const goodTask = {
  title: 'Đánh răng',
  steps: [
    { text: 'Lấy bàn chải', icon_key: 'toothbrush' },
    { text: 'Bóp kem bằng hạt đậu', icon_key: 'toothpaste' },
    { text: 'Chải răng hàm trên', icon_key: 'brush_teeth' },
    { text: 'Chải răng hàm dưới', icon_key: 'brush_teeth' },
    { text: 'Súc miệng bằng nước', icon_key: 'rinse_mouth' },
  ],
};

describe('countWords', () => {
  it('counts Vietnamese syllables', () => expect(countWords('  Chải răng  hàm trên ')).toBe(4));
});

describe('checkTask', () => {
  it('passes a clean task', () => expect(checkTask(goodTask)).toEqual([]));

  it('flags multi-action with "và" at the right step', () => {
    const t = {
      ...goodTask,
      steps: [{ text: 'Lấy bàn chải và kem', icon_key: 'toothbrush' }, ...goodTask.steps.slice(1)],
    };
    const f = checkTask(t).find((x) => x.code === 'MULTI_ACTION');
    expect(f?.target).toEqual({ kind: 'step', index: 0 });
    expect(f?.severity).toBe('warn');
  });

  it('does not treat "và" inside another word as a match', () => {
    const t = {
      ...goodTask,
      steps: [{ text: 'Vào phòng tắm', icon_key: 'bath' }, ...goodTask.steps.slice(1)],
    };
    expect(codes(checkTask(t))).not.toContain('MULTI_ACTION');
  });

  it('blocks threats', () => {
    const t = {
      ...goodTask,
      steps: [...goodTask.steps.slice(0, 4), { text: 'Nếu không thì sẽ bị phạt', icon_key: 'sad' }],
    };
    const f = checkTask(t).find((x) => x.code === 'THREAT_OR_PUNISH');
    expect(f?.severity).toBe('block');
  });

  it('flags step count, length, safety and placeholder icons', () => {
    const t = {
      title: 'Nấu ăn trong bếp',
      steps: [
        { text: 'Một hai ba bốn năm sáu bảy tám chín', icon_key: 'placeholder' },
        { text: 'Rửa tay', icon_key: 'nope' },
      ],
    };
    expect(codes(checkTask(t))).toEqual(
      expect.arrayContaining(['STEP_COUNT', 'SAFETY_REVIEW', 'TOO_LONG', 'ICON_REPLACED']),
    );
  });
});

const story = {
  title: 'Con đi khám răng',
  pages: [
    { text: 'Thứ Bảy, con đi khám răng với mẹ.', icon_key: 'dentist' },
    { text: 'Phòng khám có ghế to và đèn sáng.', icon_key: 'dental_chair' },
    { text: 'Bác sĩ muốn xem răng con có khoẻ không.', icon_key: 'doctor' },
    { text: 'Con có thể thử ngồi yên trên ghế. Mẹ ngồi ngay bên cạnh con.', icon_key: 'sit' },
    { text: 'Con nghe tiếng máy kêu nhỏ.', icon_key: 'listen' },
    { text: 'Khám xong, con về nhà với mẹ.', icon_key: 'home' },
  ],
  questions: [
    {
      prompt: 'Khi bác sĩ khám, con làm gì?',
      options: [
        { label: 'Ngồi yên', icon_key: 'sit' },
        { label: 'Chạy đi', icon_key: 'run' },
      ],
      correct_index: 0,
    },
    {
      prompt: 'Ai ngồi cạnh con?',
      options: [
        { label: 'Mẹ', icon_key: 'mom' },
        { label: 'Bạn', icon_key: 'friend' },
      ],
      correct_index: 0,
    },
  ],
};
const ctx = { age: 6, pronoun: 'con' as const };

describe('checkStory', () => {
  it('passes a clean story', () => expect(checkStory(story, ctx)).toEqual([]));

  it('flags directive ratio only when sentence kinds are known', () => {
    const kinds = ['directive', 'directive', 'descriptive'] as const;
    expect(codes(checkStory(story, { ...ctx, sentenceKinds: [...kinds] }))).toContain(
      'DIRECTIVE_RATIO',
    );
    expect(codes(checkStory(story, ctx))).not.toContain('DIRECTIVE_RATIO');
  });

  it('flags answers that are not in the story', () => {
    const s = {
      ...story,
      questions: [
        {
          ...story.questions[0]!,
          options: [
            { label: 'Nhảy múa', icon_key: 'play' },
            { label: 'Ngồi yên', icon_key: 'sit' },
          ],
          correct_index: 0,
        },
        story.questions[1]!,
      ],
    };
    expect(checkStory(s, ctx).find((f) => f.code === 'ANSWER_NOT_IN_STORY')?.target).toEqual({
      kind: 'question',
      index: 0,
    });
  });

  it('flags scary words and missing pronoun', () => {
    const s = {
      ...story,
      pages: story.pages.map((p) => ({ ...p, text: 'Bác sĩ dùng kim tiêm.' })),
    };
    expect(codes(checkStory(s, ctx))).toEqual(
      expect.arrayContaining(['SCARY_WORD', 'PRONOUN_MISSING']),
    );
  });
});

describe('checkSummary', () => {
  it('requires 2 valid evidence codes per pattern and no causal claims', () => {
    const f = checkSummary(
      {
        description: 'Bé khó chịu là do ồn.',
        patterns: [{ text: 'Chiều thứ 3', evidence: ['o1', 'o9'] }],
      },
      new Set(['o1', 'o2']),
    );
    expect(codes(f)).toEqual(expect.arrayContaining(['CAUSAL_CLAIM', 'UNGROUNDED']));
    expect(shouldRegenerate('summary', f)).toBe(true);
  });
});

describe('approval', () => {
  it('requires warn flags to be acknowledged and refuses block flags', () => {
    const t = {
      ...goodTask,
      steps: [{ text: 'Lấy bàn chải và kem', icon_key: 'toothbrush' }, ...goodTask.steps.slice(1)],
    };
    const r1 = evaluateTaskApproval(t, [], []);
    expect(r1.ok).toBe(false);
    const key = flagKey(r1.flags.find((f) => f.code === 'MULTI_ACTION')!);
    expect(key).toBe('MULTI_ACTION@step:0');
    expect(evaluateTaskApproval(t, [], [key]).ok).toBe(true);

    const bad = {
      ...goodTask,
      steps: [...goodTask.steps, { text: 'Không ngoan sẽ bị phạt', icon_key: 'sad' }],
    };
    const keys = evaluateTaskApproval(bad, [], []).flags.map(flagKey);
    expect(evaluateTaskApproval(bad, [], keys).ok).toBe(false);
  });

  it('needs ≥2 steps', () => {
    expect(
      evaluateTaskApproval(
        { title: 'x', steps: [{ text: 'Rửa tay', icon_key: 'wash_hands' }] },
        [],
        [],
      ).reasons[0]?.code,
    ).toBe('MIN_STEPS');
  });

  it('needs every page previewed for stories and carries DIRECTIVE_RATIO', () => {
    expect(evaluateStoryApproval(story, ctx, [], [], 6).ok).toBe(true);
    expect(evaluateStoryApproval(story, ctx, [], [], 5).reasons.map((r) => r.code)).toContain(
      'PREVIEW_INCOMPLETE',
    );
    const stored = [{ code: 'DIRECTIVE_RATIO' as const, severity: 'warn' as const, message: '' }];
    expect(evaluateStoryApproval(story, ctx, stored, [], 6).ok).toBe(false);
    expect(evaluateStoryApproval(story, ctx, stored, ['DIRECTIVE_RATIO'], 6).ok).toBe(true);
  });

  it('builds the AI label', () => {
    expect(aiDraftLabel([], [], 'bước')).toBe('AI soạn · cần bạn kiểm tra trước khi cho bé xem');
    expect(aiDraftLabel([{ code: 'TOO_LONG', severity: 'warn', message: '' }], [], 'bước')).toMatch(
      /1 bước cần bạn xem/,
    );
  });
});

describe('icons', () => {
  it('searches without diacritics', () => {
    expect(searchIcons('ban chai').map((i) => i.key)).toContain('toothbrush');
    expect(isIconKey('toothbrush')).toBe(true);
    expect(isIconKey('nope')).toBe(false);
  });
});

describe('dates (Asia/Ho_Chi_Minh)', () => {
  it('computes Monday week start across the UTC day boundary', () => {
    // Sun 2026-11-29 18:00 UTC = Mon 2026-11-30 01:00 in Vietnam
    expect(weekStartOf(new Date('2026-11-29T18:00:00Z'))).toBe('2026-11-30');
    expect(localDate(new Date('2026-11-29T18:00:00Z'))).toBe('2026-11-30');
    expect(addDays('2026-11-30', 6)).toBe('2026-12-06');
  });
  it('maps slots', () => {
    expect(slotOf(new Date('2026-11-30T08:00:00Z'))).toBe('afternoon'); // 15:00 local
  });
});

describe('LLM output schemas', () => {
  it('accepts refusals and rejects out-of-range answers', () => {
    expect(TaskOutRaw.safeParse({ refuse: true, reason: 'không phù hợp' }).success).toBe(true);
    const bad = {
      title: 't',
      pages: Array(6).fill({ sentences: [{ text: 'a', kind: 'descriptive' }], icon_key: 'x' }),
      questions: [
        {
          prompt: 'p',
          options: [
            { label: 'a', icon_key: 'x' },
            { label: 'b', icon_key: 'y' },
          ],
          correct_index: 2,
        },
      ],
    };
    expect(StoryOutRaw.safeParse(bad).success).toBe(false);
  });
});
