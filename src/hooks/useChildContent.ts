/**
 * Child Mode data: read ONLY from SQLite (no network, NFR-05). Refreshes when the screen regains focus.
 */
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { localDate } from '@shared/dates.ts';
import { OfflineStore, type LocalChildContent, type ProgressRow } from '@/lib/db/offlineStore';
import { useChildMode } from '@/stores/childMode';

export function useChildContent() {
  const { accountId, childId } = useChildMode();
  const store = useMemo(() => (accountId ? new OfflineStore(accountId) : null), [accountId]);
  const [content, setContent] = useState<LocalChildContent | null>(null);
  const [progress, setProgress] = useState<Map<string, ProgressRow>>(new Map());
  const [loading, setLoading] = useState(true);
  const today = localDate();

  const reload = useCallback(async () => {
    if (!store || !childId) return;
    const [c, p] = await Promise.all([
      store.getChildContent(childId),
      store.progress(childId, today),
    ]);
    setContent(c);
    setProgress(p);
    setLoading(false);
  }, [store, childId, today]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { store, childId, content, progress, loading, reload, today };
}
