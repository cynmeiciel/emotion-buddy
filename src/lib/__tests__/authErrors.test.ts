import { AuthApiError, AuthRetryableFetchError } from '@supabase/supabase-js';
import { authErrorText } from '../errors';

describe('authErrorText (P0)', () => {
  it('a server that cannot be reached is not a wrong password', () => {
    const e = new AuthRetryableFetchError('Failed to fetch', 0);
    expect(authErrorText(e, 'signIn')).toBe(
      'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.',
    );
  });
  it('wrong credentials say so', () => {
    const e = new AuthApiError('Invalid login credentials', 400, 'invalid_credentials');
    expect(authErrorText(e, 'signIn')).toBe('Email hoặc mật khẩu chưa đúng.');
  });
  it('sign-up explains what to do', () => {
    expect(authErrorText(new AuthApiError('weak', 422, 'weak_password'), 'signUp')).toBe(
      'Mật khẩu cần ít nhất 6 ký tự.',
    );
    expect(authErrorText(new AuthApiError('exists', 422, 'user_already_exists'), 'signUp')).toBe(
      'Email này đã có tài khoản. Hãy đăng nhập.',
    );
  });
});
