/**
 * Sync triggers (report §4.7.2 rule 1): sign-in, app foreground, connectivity restored while
 * active. No background sync. Also re-arms this device's story reminders on open (§4.7.3).
 */
import NetInfo from '@react-native-community/netinfo';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { resyncOnThisDevice } from '@/lib/reminders';
import { syncNow } from '@/lib/sync/syncEngine';
import { useSession } from '@/stores/session';
import { queryClient } from '@/lib/queryClient';

export function useSyncTriggers() {
  const userId = useSession((s) => s.session?.user.id);
  const wasOffline = useRef(false);

  useEffect(() => {
    if (!userId) return;
    const run = () =>
      void syncNow(userId).then((r) => {
        if (r.ok) void queryClient.invalidateQueries({ queryKey: ['sync'] });
      });
    run();
    void resyncOnThisDevice(userId);

    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') run();
    });
    const net = NetInfo.addEventListener((s) => {
      const online = s.isConnected !== false;
      if (online && wasOffline.current && AppState.currentState === 'active') run();
      wasOffline.current = !online;
    });
    return () => {
      app.remove();
      net();
    };
  }, [userId]);
}
