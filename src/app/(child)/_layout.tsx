/**
 * Child Mode stack: full screen, no tabs, no swipe-back, Android Back does nothing (FR-41).
 * Leaving is only possible through ParentGate (lock button in ChildFrame).
 */
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { BackHandler } from 'react-native';
import { colors } from '@/theme/tokens';

export default function ChildLayout() {
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, []);
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        gestureEnabled: false,
        animation: 'fade',
        contentStyle: { backgroundColor: colors.bg },
      }}
    />
  );
}
