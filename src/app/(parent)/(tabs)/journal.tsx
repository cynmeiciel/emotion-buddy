// P4 — Nhật ký (US-10, US-11; PDF export GĐ3). Shows server rows merged with offline ones.
import { useQuery } from '@tanstack/react-query';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import type { Observation } from '@shared/types.ts';
import { supabase } from '@/lib/supabase';
import { OfflineStore } from '@/lib/db/offlineStore';
import { INTENSITY_VI, mergeObservations } from '@/lib/observations';
import { FEATURES } from '@/config/features';
import { ExportSheet } from '@/components/ExportSheet';
import { useChildren } from '@/hooks/useChildren';
import { useSession } from '@/stores/session';
import { ChildSwitcher } from '@/components/ChildSwitcher';
import { Button, Card, Empty, Screen, T } from '@/components/ui';
import { colors } from '@/theme/tokens';

export default function Journal() {
  const { children, selected } = useChildren();
  const accountId = useSession((s) => s.session?.user.id)!;
  const [local, setLocal] = useState<Observation[]>([]);
  const [exporting, setExporting] = useState(false);
  const remote = useQuery({
    queryKey: ['observations', selected?.id],
    enabled: !!selected,
    queryFn: async () => {
      const { data } = await supabase
        .from('observations')
        .select('*')
        .eq('child_id', selected!.id)
        .eq('deleted', false)
        .order('occurred_at', { ascending: false })
        .limit(100);
      return (data ?? []) as Observation[];
    },
  });
  useFocusEffect(
    useCallback(() => {
      if (selected) void new OfflineStore(accountId).localObservations(selected.id).then(setLocal);
      void remote.refetch();
    }, [selected, accountId]), // eslint-disable-line react-hooks/exhaustive-deps
  );

  const list = mergeObservations(remote.data ?? [], local);

  return (
    <Screen title="Nhật ký" back={false}>
      <ChildSwitcher items={children} selectedId={selected?.id ?? null} />
      <Button
        label="Ghi nhanh quan sát"
        onPress={() =>
          router.push({ pathname: '/(parent)/observation/[id]', params: { id: 'new' } })
        }
        disabled={!selected}
      />
      <Button
        label="Tuần này"
        variant="secondary"
        onPress={() => router.push('/(parent)/week')}
        disabled={!selected}
      />
      {FEATURES.pdf && (
        <Button
          label="Xuất PDF"
          variant="ghost"
          onPress={() => setExporting(true)}
          disabled={!selected}
        />
      )}
      {list.map((o) => (
        <Card key={o.id}>
          <T v="label" color={colors.muted}>
            {new Date(o.occurred_at).toLocaleString('vi-VN')}{' '}
            {o.intensity ? `· mức ${INTENSITY_VI[o.intensity]}` : ''}
          </T>
          <T>{o.what}</T>
        </Card>
      ))}
      {list.length === 0 && (
        <Empty text="Chưa có ghi chép. Ghi lại điều bạn quan sát được để nhìn lại cuối tuần." />
      )}
      {FEATURES.pdf && selected && exporting && (
        <ExportSheet child={selected} initialKind="journal" onClose={() => setExporting(false)} />
      )}
    </Screen>
  );
}
