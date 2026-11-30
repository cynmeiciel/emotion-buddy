// P6 — Sửa lịch trình (US-02, FR-11, FR-12). 2–12 items: activity (icon + label) or an approved task.
// TODO(SV2): drag-and-drop with react-native-draggable-flatlist (report Bảng 59); up/down buttons for now.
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
import { Banner, Button, Card, Field, Screen, T } from '@/components/ui';
import { colors, space, type } from '@/theme/tokens';

type Item = {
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
      kind,
      icon_key,
      label,
      task_id,
      at_time,
    })),
  );
  const [asTemplate, setAsTemplate] = useState(loaded ? loaded.is_template : template === '1');
  const [picker, setPicker] = useState<number | null>(null);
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
        items: items.map(({ available: _a, ...it }) => it),
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['schedule'] });
      await qc.invalidateQueries({ queryKey: ['templates'] });
      void syncNow(accountId, { childId });
      router.back();
    },
    onError: (e) => setErr(errorText(e)),
  });

  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j]!, next[i]!];
    setItems(next);
  };
  const set = (i: number, patch: Partial<Item>) =>
    setItems(items.map((it, k) => (k === i ? { ...it, ...patch } : it)));
  const countOk =
    items.length >= LIMITS.scheduleItems.min && items.length <= LIMITS.scheduleItems.max;

  return (
    <Screen title={asTemplate ? 'Lịch mẫu' : 'Lịch trình'}>
      <Field label="Tên lịch" value={title} onChangeText={setTitle} maxLength={60} />
      {items.map((it, i) => (
        <Card key={i} style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đổi hình"
              onPress={() => it.kind === 'activity' && setPicker(i)}
            >
              <AppIcon iconKey={it.icon_key} size={52} />
            </Pressable>
            {it.kind === 'activity' ? (
              <TextInput
                accessibilityLabel="Nhãn hoạt động"
                value={it.label}
                onChangeText={(label) => set(i, { label })}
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
              onChangeText={(v) => set(i, { at_time: /^\d{2}:\d{2}$/.test(v) ? v : v || null })}
              placeholder="hh:mm"
              maxLength={5}
              style={{ width: 64, ...type.small, color: colors.ink, minHeight: 48 }}
            />
          </View>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Button
              label="Lên"
              variant="secondary"
              onPress={() => move(i, -1)}
              disabled={i === 0}
            />
            <Button
              label="Xuống"
              variant="secondary"
              onPress={() => move(i, 1)}
              disabled={i === items.length - 1}
            />
            <Button
              label="Xoá"
              variant="ghost"
              onPress={() => setItems(items.filter((_, k) => k !== i))}
            />
          </View>
        </Card>
      ))}

      <Button
        label="+ Thêm hoạt động"
        variant="secondary"
        disabled={items.length >= LIMITS.scheduleItems.max}
        onPress={() =>
          setItems([
            ...items,
            { kind: 'activity', icon_key: 'placeholder', label: '', task_id: null, at_time: null },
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
      <IconPicker
        visible={picker !== null}
        onClose={() => setPicker(null)}
        onPick={(icon_key) => picker !== null && set(picker, { icon_key })}
      />
    </Screen>
  );
}
