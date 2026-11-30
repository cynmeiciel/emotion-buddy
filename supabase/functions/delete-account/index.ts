// POST /functions/v1/delete-account  (FR-03, report Bảng 43)
// in:  { confirm: "XOA TAI KHOAN" }  — the account is taken from the session, never from the body.
// The app re-authenticates (password) right before calling, so the JWT must be fresh.
// Deleting the auth user cascades: profiles → children → all child data, ai_usage, ai_feedback.
// The app then wipes SQLite, cancels notifications and signs out (src/lib/account.ts).
import { serve, json, readJson, ApiFailure } from '../_shared/http.ts';
import { adminClient, requireCaller } from '../_shared/clients.ts';
import { DeleteAccountInput } from '../_shared/domain/schemas.ts';

const MAX_SESSION_AGE_S = 10 * 60;

serve(async (req) => {
  if (!DeleteAccountInput.safeParse(await readJson(req)).success) {
    throw new ApiFailure('INVALID_INPUT', 'Cần xác nhận xoá tài khoản');
  }
  const caller = await requireCaller(req);
  if (Date.now() / 1000 - caller.issuedAt > MAX_SESSION_AGE_S) {
    throw new ApiFailure('UNAUTHORIZED', 'Vui lòng nhập lại mật khẩu để xác nhận');
  }
  const { error } = await adminClient().auth.admin.deleteUser(caller.userId);
  if (error) throw new ApiFailure('SAVE_FAILED', 'Chưa xoá được tài khoản, vui lòng thử lại');
  return json({ deleted: true });
});
