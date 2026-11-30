// LLM adapter (report §6.3.1). Provider and model are server configuration.
//
// Providers:
//  - mock (DEFAULT): canned JSON built from the request, no data leaves Supabase. This is the
//    demo/test path the report commits to until a provider's terms are confirmed (§6.3.2).
//  - groq: OpenAI-compatible chat completions. Enable only after the team confirms Groq's
//    terms/data handling allow this use. There is NO automatic fallback to another provider.
//
// Gemini is intentionally not implemented: its API terms (effective 2026-03-23) exclude apps
// directed at or likely accessed by under-18s (report §6.3.2).
import { mockComplete, type MockContext } from './domain/mockLlm.ts';

export type AiFunction = 'breakdown-task' | 'generate-story' | 'summarize-week';

export interface LlmRequest {
  fn: AiFunction;
  system: string;
  user: string;
  temperature: number;
  maxTokens: number;
  timeoutMs: number;
  /** Structured context for the mock provider only (never sent to a real provider). */
  mock: MockContext;
  /** 0 for the first call, 1 for the single allowed retry. */
  attempt: number;
}

export class LlmError extends Error {
  constructor(
    public kind: 'timeout' | 'http' | 'rate_limited' | 'empty' | 'config',
    message: string,
  ) {
    super(message);
  }
}

export interface LlmProvider {
  name: string;
  complete(req: LlmRequest): Promise<string>; // raw JSON text
}

const mockProvider: LlmProvider = {
  name: 'mock',
  complete: async (req) => {
    // small delay so loading states are visible in the demo
    await new Promise((r) => setTimeout(r, 600));
    return mockComplete(req.fn, req.mock, req.attempt);
  },
};

const groqProvider: LlmProvider = {
  name: 'groq',
  async complete(req) {
    const key = Deno.env.get('GROQ_API_KEY');
    if (!key) throw new LlmError('config', 'GROQ_API_KEY is not set');
    let res: Response;
    try {
      res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        signal: AbortSignal.timeout(req.timeoutMs),
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: Deno.env.get('LLM_MODEL') ?? 'llama-3.3-70b-versatile',
          temperature: req.temperature,
          max_completion_tokens: req.maxTokens,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: req.system },
            { role: 'user', content: req.user },
          ],
        }),
      });
    } catch (e) {
      throw new LlmError(
        e instanceof DOMException && e.name === 'TimeoutError' ? 'timeout' : 'http',
        'LLM request failed',
      );
    }
    if (res.status === 429) throw new LlmError('rate_limited', 'Provider rate limited');
    if (!res.ok) throw new LlmError('http', `Provider HTTP ${res.status}`);
    const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = body.choices?.[0]?.message?.content;
    if (!text) throw new LlmError('empty', 'Empty completion');
    return text;
  },
};

export function getProvider(): LlmProvider {
  const name = (Deno.env.get('LLM_PROVIDER') ?? 'mock').toLowerCase();
  if (name === 'mock') return mockProvider;
  if (name === 'groq') return groqProvider;
  throw new LlmError('config', `Unknown LLM_PROVIDER "${name}"`);
}

/** Strip ```json fences some models add, then JSON.parse. */
export function parseJsonLoose(text: string): unknown {
  const t = text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```$/, '')
    .trim();
  return JSON.parse(t);
}
