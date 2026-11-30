/**
 * Mock LLM (report §6.3.2): deterministic JSON shaped exactly like the real outputs, built
 * from the request context. Used for the demo and tests; never claims to be real AI output
 * in the report. Pure TypeScript so Jest can test it.
 *
 * attempt=0 deliberately includes one MULTI_ACTION step for tasks (so the review screen has
 * a warn flag to demo); attempt=1 is clean.
 */
import { foldVi } from './icons.ts';
import type { Pronoun } from './types.ts';
import { unsafeRequest, UNSAFE_REQUEST_MESSAGE } from './rules.ts';

export type MockContext =
  | { kind: 'task'; title: string; note?: string }
  | { kind: 'story'; situation: string; target_behavior: string; place?: string; pronoun: Pronoun }
  | {
      kind: 'summary';
      observations: { code: string; slot: string; weekday: string; place: string | null }[];
      library: { code: string; title: string }[];
    };

type Fn = 'breakdown-task' | 'generate-story' | 'summarize-week';

const TASK_TEMPLATES: { match: string[]; steps: [string, string][] }[] = [
  {
    match: ['rang'],
    steps: [
      ['Lấy bàn chải và kem', 'toothbrush'],
      ['Bóp kem bằng hạt đậu', 'toothpaste'],
      ['Chải răng hàm trên', 'brush_teeth'],
      ['Chải răng hàm dưới', 'brush_teeth'],
      ['Súc miệng bằng nước', 'rinse_mouth'],
      ['Cất bàn chải vào cốc', 'cup'],
    ],
  },
  {
    match: ['ao', 'mac', 'quan'],
    steps: [
      ['Lấy áo và quần', 'shirt'],
      ['Mặc áo qua đầu', 'shirt'],
      ['Xỏ tay vào ống tay', 'shirt'],
      ['Mặc quần', 'pants'],
      ['Đi tất', 'socks'],
    ],
  },
  {
    match: ['tay'],
    steps: [
      ['Mở vòi nước và làm ướt tay', 'wash_hands'],
      ['Xoa xà phòng', 'wash_hands'],
      ['Chà hai bàn tay', 'wash_hands'],
      ['Rửa sạch xà phòng', 'wash_hands'],
      ['Lau tay bằng khăn', 'towel'],
    ],
  },
];

const GENERIC_STEPS: [string, string][] = [
  ['Lấy đồ dùng và nhìn mẹ', 'toy'],
  ['Nghe mẹ nói việc cần làm', 'listen'],
  ['Làm bước đầu tiên', 'play'],
  ['Làm bước tiếp theo', 'play'],
  ['Cất đồ dùng', 'clean_up'],
];

function mockTask(ctx: Extract<MockContext, { kind: 'task' }>, attempt: number) {
  const t = foldVi(ctx.title);
  const tpl =
    TASK_TEMPLATES.find((x) => x.match.some((m) => t.includes(m)))?.steps ?? GENERIC_STEPS;
  const steps = tpl.map(([text, icon_key]) => ({ text, icon_key }));
  if (attempt > 0 && steps[0])
    steps[0] = { text: steps[0].text.split(' và ')[0]!, icon_key: steps[0].icon_key };
  return { steps };
}

function mockStory(ctx: Extract<MockContext, { kind: 'story' }>) {
  const p = ctx.pronoun;
  const P = p.charAt(0).toUpperCase() + p.slice(1);
  const place = ctx.place?.trim() || 'nơi mới';
  const behavior = ctx.target_behavior.trim().toLowerCase();
  return {
    title: `${P} và ${ctx.situation.trim().toLowerCase()}`.slice(0, 60),
    pages: [
      {
        sentences: [
          { text: `Hôm nay ${p} sẽ ${ctx.situation.trim().toLowerCase()}.`, kind: 'descriptive' },
        ],
        icon_key: 'clock',
      },
      {
        sentences: [{ text: `${P} đi cùng mẹ tới ${place}.`, kind: 'descriptive' }],
        icon_key: 'walk',
      },
      {
        sentences: [{ text: `Ở đó có nhiều người và có thể hơi ồn.`, kind: 'descriptive' }],
        icon_key: 'listen',
      },
      {
        sentences: [{ text: `Mọi người muốn giúp ${p} thấy dễ chịu.`, kind: 'perspective' }],
        icon_key: 'adult_helps',
      },
      {
        sentences: [
          { text: `${P} có thể thử ${behavior}.`, kind: 'directive' },
          { text: `Mẹ ở ngay bên cạnh ${p}.`, kind: 'affirmative' },
        ],
        icon_key: 'sit',
      },
      {
        sentences: [{ text: `Khi xong, ${p} cùng mẹ về nhà.`, kind: 'descriptive' }],
        icon_key: 'home',
      },
    ],
    questions: [
      {
        prompt: `Ở đó, ${p} có thể làm gì?`,
        options: [
          { label: behavior.split(' ').slice(0, 3).join(' ') || 'Ngồi yên', icon_key: 'sit' },
          { label: 'Chạy đi', icon_key: 'run' },
        ],
        correct_index: 0,
      },
      {
        prompt: `Ai ở bên cạnh ${p}?`,
        options: [
          { label: 'Mẹ', icon_key: 'mom' },
          { label: 'Bạn', icon_key: 'friend' },
        ],
        correct_index: 0,
      },
    ],
  };
}

function mockSummary(ctx: Extract<MockContext, { kind: 'summary' }>) {
  const bySlot = new Map<string, string[]>();
  for (const o of ctx.observations) bySlot.set(o.slot, [...(bySlot.get(o.slot) ?? []), o.code]);
  const top = [...bySlot.entries()].sort((a, b) => b[1].length - a[1].length)[0];
  const patterns =
    top && top[1].length >= 2
      ? [{ text: `Nhiều ghi chép rơi vào buổi ${top[0]}.`, evidence: top[1].slice(0, 3) }]
      : [];
  const story = ctx.library.find((l) => l.code.startsWith('s'));
  return {
    description: `Tuần này có ${ctx.observations.length} ghi chép. ${
      patterns.length ? `Có thể đáng để ý buổi ${top![0]}.` : 'Chưa thấy quy luật rõ.'
    } Đây là tóm tắt mẫu (mock), không phải kết quả của mô hình AI.`,
    patterns,
    suggestions: [
      story
        ? {
            kind: 'story',
            text: `Đọc lại truyện "${story.title}" trước tình huống tương tự.`,
            ref: story.code,
          }
        : { kind: 'calm', text: 'Thử góc bình tĩnh sau những lúc bé khó chịu.' },
    ],
  };
}

export function mockComplete(fn: Fn, ctx: MockContext, attempt: number): string {
  // behave like the real model's refusal (03 §3.1 step 9) so the refund path is exercised too
  const asked =
    ctx.kind === 'task'
      ? [ctx.title, ctx.note]
      : ctx.kind === 'story'
        ? [ctx.situation, ctx.target_behavior, ctx.place]
        : [];
  if (unsafeRequest(...asked))
    return JSON.stringify({ refuse: true, reason: UNSAFE_REQUEST_MESSAGE });
  if (fn === 'breakdown-task' && ctx.kind === 'task') return JSON.stringify(mockTask(ctx, attempt));
  if (fn === 'generate-story' && ctx.kind === 'story') return JSON.stringify(mockStory(ctx));
  if (fn === 'summarize-week' && ctx.kind === 'summary') return JSON.stringify(mockSummary(ctx));
  throw new Error(`mock: context ${ctx.kind} does not match ${fn}`);
}
