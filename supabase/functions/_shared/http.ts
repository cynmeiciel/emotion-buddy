// HTTP helpers shared by all Edge Functions (Deno).
import { API_ERROR_HTTP, type ApiErrorCode } from './domain/types.ts';

export class ApiFailure extends Error {
  constructor(
    public code: ApiErrorCode,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

export function errorResponse(code: ApiErrorCode, message: string, details?: unknown): Response {
  // Never include prompts, keys or stack traces (report §4.6.2).
  return json(
    { error: { code, message, ...(details === undefined ? {} : { details }) } },
    API_ERROR_HTTP[code],
  );
}

const CODES = new Set(Object.keys(API_ERROR_HTTP));

/** RPCs raise 'CODE: message' (see migrations). Map them back to ApiFailure. */
export function fromDbError(
  e: { message?: string } | null | undefined,
  fallback: ApiErrorCode = 'SAVE_FAILED',
): ApiFailure {
  const msg = e?.message ?? '';
  const m = /^([A-Z_]+):\s*(.*)$/s.exec(msg);
  if (m && CODES.has(m[1]!)) return new ApiFailure(m[1] as ApiErrorCode, m[2]!);
  if (msg.includes('permission denied')) return new ApiFailure('NOT_OWNER', 'Không có quyền');
  return new ApiFailure(
    fallback,
    fallback === 'SAVE_FAILED' ? 'Không lưu được, vui lòng thử lại' : msg,
  );
}

export function serve(handler: (req: Request) => Promise<Response>): void {
  Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
    if (req.method !== 'POST') return errorResponse('INVALID_INPUT', 'Chỉ hỗ trợ POST');
    try {
      return await handler(req);
    } catch (e) {
      if (e instanceof ApiFailure) return errorResponse(e.code, e.message, e.details);
      // Log the error class only — no request bodies (they can contain child data).
      console.error('unhandled', e instanceof Error ? e.name : typeof e);
      return errorResponse('SAVE_FAILED', 'Có lỗi xảy ra, vui lòng thử lại');
    }
  });
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ApiFailure('INVALID_INPUT', 'Dữ liệu gửi lên không hợp lệ');
  }
}
