// P0 — Đăng ký (US-01, FR-01)
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Banner, Button, Field, Screen } from '@/components/ui';

export default function SignUp() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setMsg(null);
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
    setBusy(false);
    if (error)
      return setMsg(
        error.message.includes('password')
          ? 'Mật khẩu cần ít nhất 6 ký tự.'
          : 'Chưa tạo được tài khoản, thử lại sau.',
      );
    if (!data.session) setMsg('Kiểm tra email để xác nhận tài khoản, rồi đăng nhập.');
    // with a session the root guard moves to the consent screen (P1)
  };

  return (
    <Screen title="Tạo tài khoản">
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <Field
        label="Mật khẩu"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        hint="Ít nhất 6 ký tự"
      />
      {msg && <Banner tone="info">{msg}</Banner>}
      <Button
        label="Tạo tài khoản"
        onPress={submit}
        loading={busy}
        disabled={!email || password.length < 6}
      />
    </Screen>
  );
}
