// P0 — Đăng nhập (US-01, FR-01)
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { supabase } from '@/lib/supabase';
import { Banner, Button, Field, Screen, T } from '@/components/ui';
import { Bear } from '@/components/child/Bear';
import { colors, space } from '@/theme/tokens';
import { authErrorText } from '@/lib/errors';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const signIn = async () => {
    setBusy(true);
    setMsg(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) setMsg(authErrorText(error, 'signIn'));
  };

  const reset = async () => {
    if (!email.trim()) return setMsg('Nhập email để nhận liên kết đặt lại mật khẩu.');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    setMsg(error ? authErrorText(error, 'reset') : 'Đã gửi email đặt lại mật khẩu.');
  };

  return (
    <Screen title="Emotion Buddy" back={false}>
      <View style={{ alignItems: 'center', gap: space.sm }}>
        <Bear size={96} />
        <T color={colors.muted} style={{ textAlign: 'center' }}>
          Chuẩn bị cùng bé cho ngày mới — lịch trình bằng hình và câu chuyện xã hội.
        </T>
      </View>
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
      />
      <Field
        label="Mật khẩu"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="password"
      />
      {msg && <Banner tone="info">{msg}</Banner>}
      <Button label="Đăng nhập" onPress={signIn} loading={busy} disabled={!email || !password} />
      <Button label="Quên mật khẩu" variant="ghost" onPress={reset} />
      <Button
        label="Tạo tài khoản"
        variant="secondary"
        onPress={() => router.push('/(auth)/sign-up')}
      />
    </Screen>
  );
}
