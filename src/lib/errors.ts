/**
 * One error type for the UI. RPCs raise 'CODE: message'; Edge Functions return
 * { error: { code, message, details } } with the HTTP status from Bảng 44.
 */
import { FunctionsHttpError } from '@supabase/supabase-js';
import type { ApiErrorCode } from '@shared/types.ts';

export class AppError extends Error {
  constructor(
    public code: ApiErrorCode | 'NETWORK',
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

const KNOWN = new Set<string>([
  'INVALID_INPUT',
  'UNAUTHORIZED',
  'NOT_OWNER',
  'CONFLICT',
  'NOT_ENOUGH_DATA',
  'REVIEW_REQUIRED',
  'RATE_LIMIT',
  'AI_UNAVAILABLE',
  'SAVE_FAILED',
]);

export function fromPostgrest(e: { message?: string } | null): AppError {
  const msg = e?.message ?? '';
  const m = /^([A-Z_]+):\s*(.*)$/s.exec(msg);
  if (m && KNOWN.has(m[1]!)) return new AppError(m[1] as ApiErrorCode, m[2]!);
  if (/fetch|network/i.test(msg)) return new AppError('NETWORK', 'Cần kết nối mạng');
  return new AppError('SAVE_FAILED', 'Không lưu được, vui lòng thử lại');
}

export async function fromFunctions(e: unknown): Promise<AppError> {
  if (e instanceof FunctionsHttpError) {
    try {
      const body = (await e.context.json()) as {
        error?: { code?: string; message?: string; details?: unknown };
      };
      if (body.error?.code && KNOWN.has(body.error.code)) {
        return new AppError(
          body.error.code as ApiErrorCode,
          body.error.message ?? '',
          body.error.details,
        );
      }
    } catch {
      /* fall through */
    }
  }
  return new AppError('NETWORK', 'Không kết nối được máy chủ, vui lòng thử lại');
}

/** Message for the parent UI (report §5.7.2: say what to do, no jargon). */
export function errorText(e: unknown): string {
  if (e instanceof AppError) {
    switch (e.code) {
      case 'NETWORK':
        return 'Cần kết nối mạng để thực hiện thao tác này';
      case 'RATE_LIMIT':
        return 'Bạn đã dùng hết 20 lượt AI hôm nay. Bạn vẫn có thể tạo thủ công.';
      case 'AI_UNAVAILABLE':
        return 'AI đang bận, thử lại sau hoặc tạo thủ công.';
      case 'CONFLICT':
        return 'Nội dung đã được sửa ở nơi khác. Đã tải bản mới, hãy kiểm tra lại.';
      case 'UNAUTHORIZED':
        return 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.';
      default:
        return e.message || 'Có lỗi xảy ra, vui lòng thử lại';
    }
  }
  return 'Có lỗi xảy ra, vui lòng thử lại';
}
