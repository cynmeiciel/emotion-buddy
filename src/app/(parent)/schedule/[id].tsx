// P6 — Sửa lịch trình (US-02, FR-11, FR-12). 2–12 items: activity (icon + label) or an approved task.
// Hold the grip to drag an item (SortableList); TalkBack gets Lên/Xuống actions on the grip.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { LIMITS } from '@shared/constants.ts';
import type { Schedule, ScheduleItemKind } from '@shared/types.ts';
import { ScheduleRepository, TaskRepository } from '@/repositories/content';
import { useChildren } from '@/hooks/useChildren';
import { useSession } from '@/stores/session';
import { syncNow } from '@/lib/sync/syncEngine';
import { errorText } from '@/lib/errors';
import { AppIcon } from '@/components/AppIcon';
import { IconPicker } from '@/components/IconPicker';
import { SortableList, SortableScroll } from '@/components/SortableList';
import { uuid } from '@/lib/device';
import { Banner, Button, Card, Field, Screen, T } from '@/components/ui';
import { colors, space, type } from '@/theme/tokens';

type Item = {
  /** client-only key so a dragged row keeps its identity; not saved */
  key: string;
  kind: ScheduleItemKind;
  icon_key: string;
  label: string;
  task_id: string | null;
  at_time: string | null;
  available?: boolean;
};

export default function ScheduleScreen() {
  const { id, date, template } = useLocalSearchParams<{
    id: string;
    date?: string;
    template?: string;
  }>();
  const q = useQuery({
    queryKey: ['schedule-edit', id],
    queryFn: () => ScheduleRepository.get(id),
    enabled: id !== 'new',
  });
  if (id !== 'new' && !q.data)
    return (
      <Screen title="Lịch trình">
        {q.isError ? <Banner tone="warn">{errorText(q.error)}</Banner> : null}
      </Screen>
    );
  return (
    <ScheduleEditor
      key={q.data ? `${q.data.id}:${q.data.revision}` : 'new'}
      id={id}
      date={date}
      template={template}
      loaded={q.data ?? null}
    />
  );
}

function ScheduleEditor({
  id,
  date,
  template,
  loaded,
}: {
  id: string;
  date?: string;
  template?: string;
  loaded: Schedule | null;
}) {
  const isNew = id === 'new';
  const { selected } = useChildren();
  const accountId = useSession((s) => s.session?.user.id)!;
  const qc = useQueryClient();
  const childId = loaded?.child_id ?? selected?.id;
  const tasks = useQuery({
    queryKey: ['tasks', childId, 'approved'],
    queryFn: () => TaskRepository.list(childId!, ['approved']),
    enabled: !!childId,
  });

  const [title, setTitle] = useState(loaded?.title ?? 'Hôm nay');
  const [items, setItems] = useState<Item[]>(() =>
    (loaded?.items ?? []).map(({ kind, icon_key, label, task_id, at_time }) => ({
      key: uuid(),
      kind,
      icon_key,
      label,
      task_id,
      at_time,
    })),
  );
  const [asTemplate, setAsTemplate] = useState(loaded ? loaded.is_template : template === '1');
  const [picker, setPicker] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: () =>
      ScheduleRepository.save({
        id: isNew ? undefined : id,
        revision: loaded?.revision,
        child_id: childId!,
        title,
        is_template: asTemplate,
        for_date: asTemplate ? null : (loaded?.for_date ?? date ?? null),
        items: items.map(({ available: _a, key: _k, ...it }) => it),
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['schedule'] });
      await qc.invalidateQueries({ queryKey: ['templates'] });
      void syncNow(accountId, { childId });
      router.back();
    },
    onError: (e) => setErr(errorText(e)),
  });

  const set = (key: string, patch: Partial<Item>) =>
    setItems((prev) => prev.map((it) => (it.key === key ? { ...it, ...patch } : it)));
  const countOk =
    items.length >= LIMITS.scheduleItems.min && items.length <= LIMITS.scheduleItems.max;

  return (
    <Screen title={asTemplate ? 'Lịch mẫu' : 'Lịch trình'} scroll={false}>
      <SortableScroll
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: space.lg, paddingBottom: space.xxl }}
        keyboardShouldPersistTaps="handled"
      >
        <Field label="Tên lịch" value={title} onChangeText={setTitle} maxLength={60} />
        {items.length > 1 && (
          <T v="small" color={colors.muted}>
            Giữ ⠿ rồi kéo để đổi thứ tự.
          </T>
        )}
        <SortableList
          data={items}
          keyOf={(it) => it.key}
          onReorder={setItems}
          itemName={(it, i) => it.label.trim() || `hoạt động ${i + 1}`}
          renderItem={(it, i, handle) => (
            <Card style={{ gap: space.sm }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                {handle}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Đổi hình"
                  onPress={() => it.kind === 'activity' && setPicker(it.key)}
                >
                  <AppIcon iconKey={it.icon_key} size={52} />
                </Pressable>
                {it.kind === 'activity' ? (
                  <TextInput
                    accessibilityLabel="Nhãn hoạt động"
                    value={it.label}
                    onChangeText={(label) => set(it.key, { label })}
                    maxLength={40}
                    style={{ flex: 1, ...type.body, color: colors.ink, minHeight: 48 }}
                    placeholder="Tối đa 4 từ"
                  />
                ) : (
                  <T style={{ flex: 1 }}>{it.label} · việc nhiều bước</T>
                )}
                <TextInput
                  accessibilityLabel="Giờ"
                  value={it.at_time ?? ''}
                  onChangeText={(v) =>
                    set(it.key, { at_time: /^\d{2}:\d{2}$/.test(v) ? v : v || null })
                  }
                  placeholder="hh:mm"
                  maxLength={5}
                  style={{ width: 64, ...type.small, color: colors.ink, minHeight: 48 }}
                />
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
                <Button
                  label="Xoá"
                  variant="ghost"
                  onPress={() => setItems(items.filter((x) => x.key !== it.key))}
                />
              </View>
            </Card>
          )}
        />

        <Button
          label="+ Thêm hoạt động"
          variant="secondary"
          disabled={items.length >= LIMITS.scheduleItems.max}
          onPress={() =>
            setItems([
              ...items,
              {
                key: uuid(),
                kind: 'activity',
                icon_key: 'placeholder',
                label: '',
                task_id: null,
                at_time: null,
              },
            ])
          }
        />
        {(tasks.data ?? []).length > 0 && (
          <Card>
            <T v="small" color={colors.muted}>
              Thêm việc đã duyệt
            </T>
            {tasks.data!.map((t) => (
              <Pressable
                key={t.id}
                accessibilityRole="button"
                disabled={items.length >= LIMITS.scheduleItems.max}
                onPress={() =>
                  setItems([
                    ...items,
                    {
                      key: uuid(),
                      kind: 'task',
                      icon_key: t.steps[0]?.icon_key ?? 'placeholder',
                      label: t.title,
                      task_id: t.id,
                      at_time: null,
                    },
                  ])
                }
                style={{ minHeight: 48, justifyContent: 'center' }}
              >
                <T color={colors.primary}>+ {t.title}</T>
              </Pressable>
            ))}
          </Card>
        )}

        <Button
          label={asTemplate ? 'Lưu như lịch theo ngày' : 'Lưu thành lịch mẫu'}
          variant="ghost"
          onPress={() => setAsTemplate(!asTemplate)}
        />
        {!countOk && (
          <T v="small" color={colors.muted}>
            Lịch trình cần 2–12 hoạt động.
          </T>
        )}
        {err && <Banner tone="warn">{err}</Banner>}
        <Button
          label="Lưu"
          onPress={() => save.mutate()}
          loading={save.isPending}
          disabled={!countOk || !childId || items.some((it) => !it.label.trim())}
        />
      </SortableScroll>
      <IconPicker
        visible={picker !== null}
        onClose={() => setPicker(null)}
        onPick={(icon_key) => picker !== null && set(picker, { icon_key })}
      />
    </Screen>
  );
}
