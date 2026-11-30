import { Stack } from 'expo-router';
import { colors } from '@/theme/tokens';

export default function ParentLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="observation/[id]" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
