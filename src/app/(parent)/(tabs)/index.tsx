// P2 — Hôm nay (US-02, US-06; GĐ2 adds upcoming stories + quick observation)
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { localDate } from '@shared/dates.ts';
import { ScheduleRepository } from '@/repositories/content';
import { useChildren } from '@/hooks/useChildren';
import { useSession } from '@/stores/session';
import { useChildMode } from '@/stores/childMode';
import { syncNow } from '@/lib/sync/syncEngine';
import { OfflineStore } from '@/lib/db/offlineStore';
import { AppError, errorText } from '@/lib/errors';
import { AppIcon } from '@/components/AppIcon';
import { ChildSwitcher } from '@/components/ChildSwitcher';
import { Banner, Button, Card, Empty, Screen, T } from '@/components/ui';
import { colors, space } from '@/theme/tokens';

export default function Today() {
  const today = localDate();
  const accountId = useSession((s) => s.session?.user.id)!;
  const { children, selected, isLoading } = useChildren();
  const enter = useChildMode((s) => s.enter);
  const qc = useQueryClient();
  const [handing, setHanding] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const schedule = useQuery({
    queryKey: ['schedule', selected?.id, today],
    queryFn: () => ScheduleRepository.forDate(selected!.id, today),
    enabled: !!selected,
  });
  const templates = useQuery({
    queryKey: ['templates', selected?.id],
    queryFn: () => ScheduleRepository.templates(selected!.id),
    enabled: !!selected,
  });

  if (!isLoading && children.length === 0) {
    return (
      <Screen title="Hôm nay" back={false}>
        <Empty
          text="Chưa có hồ sơ bé. Tạo hồ sơ đầu tiên để bắt đầu."
          action={
            <Button label="Tạo hồ sơ bé" onPress={() => router.push('/(parent)/child/new')} />
          }
        />
      </Screen>
    );
  }

  // US-06: pull the latest snapshot first (if online), then enter Child Mode from the local cache.
  const handToChild = async () => {
    if (!selected) return;
    setHanding(true);
    setMsg(null);
    await syncNow(accountId, { childId: selected.id });
    const cached = await new OfflineStore(accountId).getChildContent(selected.id);
    setHanding(false);
    if (!cached) return setMsg('Cần kết nối mạng một lần để tải nội dung cho bé.');
    enter(accountId, selected.id);
  };

  const applyTemplate = async (templateId: string) => {
    try {
      await ScheduleRepository.applyTemplate(templateId, today, !!schedule.data);
      await qc.invalidateQueries({ queryKey: ['schedule'] });
    } catch (e) {
      setMsg(e instanceof AppError ? errorText(e) : 'Chưa áp dụng được mẫu');
    }
  };

  const s = schedule.data;
  return (
    <Screen title={`Hôm nay${selected ? ` · ${selected.nickname}` : ''}`} back={false}>
      <ChildSwitcher items={children} selectedId={selected?.id ?? null} />

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <T v="h2" style={{ flex: 1 }}>
            Lịch trình hôm nay
          </T>
          {s && (
            <Button
              label="Sửa"
              variant="secondary"
              onPress={() =>
                router.push({ pathname: '/(parent)/schedule/[id]', params: { id: s.id } })
              }
            />
          )}
        </View>
        {s ? (
          s.items.map((it) => (
            <View key={it.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <AppIcon iconKey={it.icon_key} size={48} />
              <T style={{ flex: 1 }}>{it.label}</T>
              {it.at_time ? (
                <T v="small" color={colors.muted}>
                  {it.at_time.slice(0, 5)}
                </T>
              ) : null}
            </View>
          ))
        ) : (
          <View style={{ gap: space.sm }}>
            <T color={colors.muted}>Chưa có lịch cho hôm nay.</T>
            <Button
              label="Tạo lịch hôm nay"
              variant="secondary"
              onPress={() =>
                router.push({
                  pathname: '/(parent)/schedule/[id]',
                  params: { id: 'new', date: today },
                })
              }
            />
          </View>
        )}
        {(templates.data ?? []).length > 0 && (
          <View style={{ gap: space.sm }}>
            <T v="label" color={colors.muted}>
              Áp dụng mẫu{s ? ' (thay lịch hiện tại)' : ''}
            </T>
            {templates.data!.map((t) => (
              <Pressable
                key={t.id}
                accessibilityRole="button"
                onPress={() => applyTemplate(t.id)}
                style={{ minHeight: 48, justifyContent: 'center' }}
              >
                <T color={colors.primary}>{t.title}</T>
              </Pressable>
            ))}
          </View>
        )}
      </Card>

      {msg && <Banner tone="warn">{msg}</Banner>}
      <Button label="Đưa máy cho bé" onPress={handToChild} loading={handing} disabled={!selected} />
      <Button
        label="Ghi nhanh quan sát"
        variant="secondary"
        onPress={() =>
          router.push({ pathname: '/(parent)/observation/[id]', params: { id: 'new' } })
        }
      />
    </Screen>
  );
}
