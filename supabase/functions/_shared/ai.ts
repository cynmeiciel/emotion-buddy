// Shared AI request lifecycle (report §4.6.3, 03 §3.1):
//   reserve quota once → call LLM → parse + Zod → (at most ONE automatic retry, for a schema
//   failure OR a "regenerate" flag set) → keep the better result → caller saves → refund on failure.
import type { SupabaseClient } from '@supabase/supabase-js';
import { ApiFailure, fromDbError } from './http.ts';
import { getProvider, LlmError, parseJsonLoose, type LlmRequest } from './llm.ts';
import { isRefusal } from './domain/schemas.ts';
import { flagScore } from './domain/rules.ts';
import { LIMITS } from './domain/constants.ts';
import type { Flag } from './domain/types.ts';
import { RETRY_SUFFIX } from './prompts.ts';

export class Quota {
  private reserved = false;
  remaining = 0;
  constructor(
    private admin: SupabaseClient,
    private parentId: string,
  ) {}

  async reserve(): Promise<void> {
    const { data, error } = await this.admin.rpc('consume_ai_quota', {
      p_parent: this.parentId,
      p_limit: LIMITS.aiRequestsPerDay,
    });
    if (error) throw fromDbError(error, 'RATE_LIMIT');
    this.reserved = true;
    this.remaining = data as number;
  }

  /** Idempotent: refunds at most once per request. */
  async refund(): Promise<void> {
    if (!this.reserved) return;
    this.reserved = false;
    this.remaining += 1;
    await this.admin.rpc('refund_ai_quota', { p_parent: this.parentId });
  }
}

export interface Candidate<T> {
  value: T;
  flags: Flag[];
}

export interface GenerateOptions<T> {
  request: Omit<LlmRequest, 'attempt'>;
  /** Zod + normalization. Return ok=false with a short reason to trigger the retry. */
  parse: (raw: unknown) => { ok: true; value: T } | { ok: false; problem: string };
  evaluate: (value: T) => { flags: Flag[]; regenerate: boolean };
}

export async function generateWithOneRetry<T>(opts: GenerateOptions<T>): Promise<Candidate<T>> {
  const provider = getProvider();
  const started = Date.now();
  const budget = opts.request.timeoutMs;
  let best: Candidate<T> | null = null;
  let problem: string | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    const left = budget - (Date.now() - started);
    if (attempt === 1 && left < 3_000) break; // no time for a retry inside the budget
    let text: string;
    try {
      text = await provider.complete({
        ...opts.request,
        attempt,
        timeoutMs: Math.max(left, 1_000),
        user: problem ? opts.request.user + RETRY_SUFFIX(problem) : opts.request.user,
      });
    } catch (e) {
      if (e instanceof LlmError && e.kind === 'config') console.error('llm config error');
      if (best) break;
      throw new ApiFailure('AI_UNAVAILABLE', 'AI đang bận, vui lòng thử lại hoặc tạo thủ công');
    }

    let raw: unknown;
    try {
      raw = parseJsonLoose(text);
    } catch {
      problem = 'không phải JSON hợp lệ';
      continue;
    }
    if (isRefusal(raw))
      throw new ApiFailure(
        'INVALID_INPUT',
        raw.reason || 'Yêu cầu chưa phù hợp với trẻ, hãy sửa nội dung',
      );

    const parsed = opts.parse(raw);
    if (!parsed.ok) {
      problem = parsed.problem;
      continue;
    }
    const { flags, regenerate } = opts.evaluate(parsed.value);
    if (!best || flagScore(flags) < flagScore(best.flags)) best = { value: parsed.value, flags };
    if (!regenerate) break;
    problem = 'còn vi phạm quy tắc: ' + [...new Set(flags.map((f) => f.code))].join(', ');
  }

  if (!best)
    throw new ApiFailure(
      'AI_UNAVAILABLE',
      'AI trả kết quả không hợp lệ, vui lòng thử lại hoặc tạo thủ công',
    );
  return best;
}

/** Run `fn` with the quota reserved; refund if anything after the reservation fails. */
export async function withQuota<R>(quota: Quota, fn: () => Promise<R>): Promise<R> {
  await quota.reserve();
  try {
    return await fn();
  } catch (e) {
    await quota.refund();
    throw e;
  }
}
