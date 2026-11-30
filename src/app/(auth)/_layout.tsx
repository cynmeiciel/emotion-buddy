import { Stack } from 'expo-router';
import { useSession } from '@/stores/session';
import { colors } from '@/theme/tokens';

export default function AuthLayout() {
  const hasSession = useSession((s) => !!s.session);
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Protected guard={!hasSession}>
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="sign-up" />
      </Stack.Protected>
      <Stack.Protected guard={hasSession}>
        <Stack.Screen name="consent" />
      </Stack.Protected>
    </Stack>
  );
}
