// C2 — Lịch trình hôm nay (US-03, FR-15). Current item big, next item small, ✓ dots.
// Multi-step task item → "Bắt đầu" opens C3. Everything is read from / written to SQLite.
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { localDate } from '@shared/dates.ts';
import { useChildContent } from '@/hooks/useChildContent';
import { uuid } from '@/lib/device';
import { AppIcon } from '@/components/AppIcon';
import { ChildFrame } from '@/components/child/ChildFrame';
import { Praise, praiseText } from '@/components/child/Praise';
import { ProgressDots } from '@/components/child/ProgressDots';
import { Bear } from '@/components/child/Bear';
import { childType, colors, radius, space } from '@/theme/tokens';

export default function ChildSchedule() {
  const { content, progress, store, reload } = useChildContent();
  const [praise, setPraise] = useState<string | null>(null);
  if (!content || !store) return null;
  const { child } = content;
  const scale = child.font_scale as 1 | 2 | 3;
  const items = (content.today?.items ?? []).filter((i) => i.available);

  if (items.length === 0) {
    return (
      <ChildFrame child={child} title="Hôm nay">
        <Bear size={140} />
        <Text style={[childType('childBody', scale), { color: colors.ink, textAlign: 'center' }]}>
          Hôm nay chưa có lịch, {child.pronoun} hỏi bố mẹ nhé.
        </Text>
      </ChildFrame>
    );
  }

  const doneIdx = (i: number) => !!progress.get(items[i]!.id)?.completed;
  const currentIdx = items.findIndex((_, i) => !doneIdx(i));
  const allDone = currentIdx === -1;
  const current = allDone ? null : items[currentIdx]!;
  const next = allDone
    ? null
    : items.slice(currentIdx + 1).find((_, k) => !doneIdx(currentIdx + 1 + k));

  const completeActivity = async () => {
    if (!current) return;
    await store.recordProgressAndEnqueue(
      {
        id: uuid(),
        child_id: child.id,
        schedule_item_id: current.id,
        task_id: null,
        completed_at: new Date().toISOString(),
        for_date: localDate(),
        item_label_snapshot: current.label,
      },
      current.id,
    );
    await reload();
    const finishedAll = items.every((it, i) => i === currentIdx || doneIdx(i));
    setPraise(
      finishedAll
        ? `${child.pronoun.charAt(0).toUpperCase() + child.pronoun.slice(1)} đã làm xong lịch hôm nay!`
        : praiseText(child.pronoun, current.label),
    );
  };

  return (
    <ChildFrame
      child={child}
      title="Hôm nay"
      speakText={current?.label ?? null}
      primary={
        current?.kind === 'task'
          ? {
              label: 'Bắt đầu',
              icon: 'play',
              onPress: () =>
                router.push({
                  pathname: '/(child)/task/[id]',
                  params: { id: current.task_id!, item: current.id },
                }),
            }
          : { label: 'Xong', icon: 'check', onPress: completeActivity, disabled: allDone }
      }
    >
      {current ? (
        <>
          <View
            style={{
              alignSelf: 'stretch',
              backgroundColor: colors.surface,
              borderRadius: radius.lg,
              borderWidth: 2,
              borderColor: colors.primary,
              padding: space.xl,
              alignItems: 'center',
              gap: space.md,
            }}
          >
            <Text style={[childType('childLabel', scale), { color: colors.muted }]}>Bây giờ</Text>
            <AppIcon iconKey={current.icon_key} size={160} framed={false} />
            <Text
              style={[childType('childTitle', scale), { color: colors.ink, textAlign: 'center' }]}
            >
              {current.label}
            </Text>
          </View>
          {next && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <Text style={[childType('childLabel', scale), { color: colors.muted }]}>
                Tiếp theo:
              </Text>
              <AppIcon iconKey={next.icon_key} size={48} />
              <Text style={[childType('childLabel', scale), { color: colors.ink }]}>
                {next.label}
              </Text>
            </View>
          )}
        </>
      ) : (
        <>
          <Bear size={160} />
          <Text
            style={[childType('childTitle', scale), { color: colors.ink, textAlign: 'center' }]}
          >
            Xong hết rồi!
          </Text>
        </>
      )}
      <ProgressDots
        total={items.length}
        current={allDone ? items.length : currentIdx}
        done={doneIdx}
      />
      <Praise child={child} text={praise ?? ''} visible={!!praise} onDone={() => setPraise(null)} />
    </ChildFrame>
  );
}
