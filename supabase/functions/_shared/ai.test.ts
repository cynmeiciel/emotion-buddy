// deno test supabase/functions/_shared/ai.test.ts
import { generateWithOneRetry } from './ai.ts';
import { TaskOutRaw } from './domain/schemas.ts';
import { checkTask, shouldRegenerate } from './domain/rules.ts';

Deno.env.set('LLM_PROVIDER', 'mock');

const request = {
  fn: 'breakdown-task' as const,
  system: 's',
  user: 'u',
  temperature: 0.2,
  maxTokens: 500,
  timeoutMs: 15_000,
  mock: { kind: 'task' as const, title: 'Đánh răng' },
};

Deno.test('keeps the first result when no regeneration is needed', async () => {
  const best = await generateWithOneRetry({
    request,
    parse: (raw) => {
      const r = TaskOutRaw.safeParse(raw);
      return r.success && 'steps' in r.data
        ? { ok: true, value: r.data.steps }
        : { ok: false, problem: 'x' };
    },
    evaluate: (steps) => {
      const flags = checkTask({ title: 'Đánh răng', steps });
      return { flags, regenerate: shouldRegenerate('task', flags) };
    },
  });
  if (best.flags.length !== 1 || best.flags[0]!.code !== 'MULTI_ACTION')
    throw new Error(JSON.stringify(best.flags));
});

Deno.test('retries once and keeps the better generation', async () => {
  let calls = 0;
  const best = await generateWithOneRetry({
    request,
    parse: (raw) => {
      calls++;
      const r = TaskOutRaw.safeParse(raw);
      return r.success && 'steps' in r.data
        ? { ok: true, value: r.data.steps }
        : { ok: false, problem: 'x' };
    },
    evaluate: (steps) => {
      const flags = checkTask({ title: 'Đánh răng', steps });
      return { flags, regenerate: flags.length > 0 }; // force a retry on the first attempt
    },
  });
  if (calls !== 2) throw new Error(`expected 2 attempts, got ${calls}`);
  if (best.flags.length !== 0) throw new Error('expected the clean second attempt to win');
});

Deno.test('two schema failures → AI_UNAVAILABLE (no third call)', async () => {
  let calls = 0;
  try {
    await generateWithOneRetry({
      request,
      parse: () => (calls++, { ok: false, problem: 'bad' }),
      evaluate: () => ({ flags: [], regenerate: false }),
    });
    throw new Error('should fail');
  } catch (e) {
    if ((e as { code?: string }).code !== 'AI_UNAVAILABLE' || calls !== 2) throw e;
  }
});
