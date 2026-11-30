// P3 — Thư viện: Việc / Truyện / Lịch mẫu, badges "Nháp" / "Đã duyệt" (US-02, US-04, US-07)
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import type { ContentStatus } from '@shared/types.ts';
import { ScheduleRepository, StoryRepository, TaskRepository } from '@/repositories/content';
import { useChildren } from '@/hooks/useChildren';
import { ChildSwitcher } from '@/components/ChildSwitcher';
import { ExportSheet } from '@/components/ExportSheet';
import { FEATURES } from '@/config/features';
import { Button, Card, Empty, Screen, Segmented, T } from '@/components/ui';
import { colors, radius, space } from '@/theme/tokens';

type Tab = 'tasks' | 'stories' | 'templates';

function Badge({ status }: { status: ContentStatus }) {
  const approved = status === 'approved';
  return (
    <View
      style={{
        backgroundColor: approved ? colors.doneSoft : colors.warnBg,
        borderRadius: radius.sm,
        paddingHorizontal: space.sm,
        paddingVertical: 2,
      }}
    >
      <T v="label" color={approved ? colors.done : colors.warnText}>
        {approved ? '✓ Đã duyệt' : 'Nháp'}
      </T>
    </View>
  );
}

function Row({
  title,
  sub,
  status,
  onPress,
}: {
  title: string;
  sub?: string;
  status?: ContentStatus;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}>
      <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T v="h2">{title}</T>
          {sub ? (
            <T v="small" color={colors.muted}>
              {sub}
            </T>
          ) : null}
        </View>
        {status && <Badge status={status} />}
      </Card>
    </Pressable>
  );
}

export default function Library() {
  const [tab, setTab] = useState<Tab>('tasks');
  const [exporting, setExporting] = useState(false);
  const { children, selected } = useChildren();
  const cid = selected?.id;
  const tasks = useQuery({
    queryKey: ['tasks', cid],
    queryFn: () => TaskRepository.list(cid!),
    enabled: !!cid && tab === 'tasks',
  });
  const stories = useQuery({
    queryKey: ['stories', cid],
    queryFn: () => StoryRepository.list(cid!),
    enabled: !!cid && tab === 'stories',
  });
  const templates = useQuery({
    queryKey: ['templates', cid],
    queryFn: () => ScheduleRepository.templates(cid!),
    enabled: !!cid && tab === 'templates',
  });

  return (
    <Screen
      title="Thư viện"
      back={false}
      right={
        FEATURES.pdf && selected ? (
          <Button label="Xuất PDF" variant="ghost" onPress={() => setExporting(true)} />
        ) : undefined
      }
    >
      <ChildSwitcher items={children} selectedId={cid ?? null} />
      <Segmented
        label="Loại"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'tasks', label: 'Việc' },
          { value: 'stories', label: 'Truyện' },
          { value: 'templates', label: 'Lịch mẫu' },
        ]}
      />
      {tab === 'tasks' && (
        <>
          <Button
            label="+ Việc mới"
            onPress={() => router.push({ pathname: '/(parent)/task/[id]', params: { id: 'new' } })}
            disabled={!cid}
          />
          {(tasks.data ?? []).map((t) => (
            <Row
              key={t.id}
              title={t.title}
              sub={`${t.steps.length} bước${t.source === 'ai' ? ' · AI soạn' : ''}`}
              status={t.status}
              onPress={() => router.push({ pathname: '/(parent)/task/[id]', params: { id: t.id } })}
            />
          ))}
          {tasks.data?.length === 0 && (
            <Empty text="Chưa có việc nào. Tạo việc đầu tiên với AI hoặc tự thêm bước." />
          )}
        </>
      )}
      {tab === 'stories' && (
        <>
          <Button
            label="+ Truyện mới"
            onPress={() => router.push('/(parent)/story/new')}
            disabled={!cid}
          />
          {(stories.data ?? []).map((s) => (
            <Row
              key={s.id}
              title={s.title}
              sub={`${s.pages.length} trang`}
              status={s.status}
              onPress={() =>
                router.push({ pathname: '/(parent)/story/[id]', params: { id: s.id } })
              }
            />
          ))}
          {stories.data?.length === 0 && <Empty text="Chưa có truyện nào." />}
        </>
      )}
      {tab === 'templates' && (
        <>
          <Button
            label="+ Lịch mẫu mới"
            onPress={() =>
              router.push({
                pathname: '/(parent)/schedule/[id]',
                params: { id: 'new', template: '1' },
              })
            }
            disabled={!cid}
          />
          {(templates.data ?? []).map((t) => (
            <Row
              key={t.id}
              title={t.title}
              sub={`${t.items.length} hoạt động`}
              onPress={() =>
                router.push({ pathname: '/(parent)/schedule/[id]', params: { id: t.id } })
              }
            />
          ))}
          {templates.data?.length === 0 && (
            <Empty text="Chưa có lịch mẫu. Lưu một lịch thành mẫu để dùng lại." />
          )}
        </>
      )}
      {FEATURES.pdf && selected && exporting && (
        <ExportSheet
          child={selected}
          initialKind={tab === 'tasks' ? 'task' : tab === 'stories' ? 'story' : 'schedule'}
          onClose={() => setExporting(false)}
        />
      )}
    </Screen>
  );
}
