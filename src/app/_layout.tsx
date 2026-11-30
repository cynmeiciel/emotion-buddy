/**
 * Root: providers + route guards. Three groups (report §6.1.2):
 *   (auth)   — no session, or session without data consent (P0, P1)
 *   (child)  — Child Mode active (persisted, survives app restart)
 *   (parent) — everything else
 */
// Import per weight so only the 3 weights in use are bundled.
import { Lexend_400Regular } from '@expo-google-fonts/lexend/400Regular';
import { Lexend_500Medium } from '@expo-google-fonts/lexend/500Medium';
import { Lexend_600SemiBold } from '@expo-google-fonts/lexend/600SemiBold';
import { useFonts } from 'expo-font';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { QueryClientProvider } from '@tanstack/react-query';
import { SplashScreen, Stack } from 'expo-router';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { queryClient } from '@/lib/queryClient';
import { initSession, useSession } from '@/stores/session';
import { useChildMode } from '@/stores/childMode';
import { useSyncTriggers } from '@/hooks/useSyncTriggers';
import { colors } from '@/theme/tokens';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Lexend_400Regular, Lexend_500Medium, Lexend_600SemiBold });
  const { ready, session, consented } = useSession();
  const childMode = useChildMode();
  useEffect(() => initSession(), []);
  useSyncTriggers();

  // A different account signing in must not land in someone else's Child Mode.
  const childActive = childMode.active && !!session && childMode.accountId === session.user.id;
  const loading = !fontsLoaded || !ready || (!!session && consented === null);

  useEffect(() => {
    if (!loading) void SplashScreen.hideAsync();
  }, [loading]);
  if (loading) return null;

  const signedIn = !!session && consented === true;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <BottomSheetModalProvider>
            <StatusBar style="dark" />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.bg },
                animation: 'fade',
              }}
            >
              <Stack.Protected guard={!signedIn}>
                <Stack.Screen name="(auth)" />
              </Stack.Protected>
              <Stack.Protected guard={signedIn && childActive}>
                <Stack.Screen name="(child)" options={{ gestureEnabled: false }} />
              </Stack.Protected>
              <Stack.Protected guard={signedIn && !childActive}>
                <Stack.Screen name="(parent)" />
              </Stack.Protected>
            </Stack>
          </BottomSheetModalProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
