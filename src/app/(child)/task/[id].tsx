// C3 — Từng bước (US-05, FR-14, FR-15). One step per screen. Prompt level:
//   full   → icon + text + speaker
//   medium → icon + text
//   low    → icon only (parent's choice, A5 exception)
// Step position survives app kills; if the task revision changed, progress restarts (report §4.7.1).
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { localDate } from '@shared/dates.ts';
import type { Task } from '@shared/types.ts';
import type { LocalChildContent, OfflineStore } from '@/lib/db/offlineStore';
import { useChildContent } from '@/hooks/useChildContent';
import { uuid } from '@/lib/device';
import { AppIcon } from '@/components/AppIcon';
import { ChildFrame } from '@/components/child/ChildFrame';
import { Praise, praiseText } from '@/components/child/Praise';
import { ProgressDots } from '@/components/child/ProgressDots';
import { childType, colors } from '@/theme/tokens';

export default function ChildTask() {
  const { id, item } = useLocalSearchParams<{ id: string; item?: string }>();
  const { content, progress, store, loading } = useChildContent();
  const task = content?.tasks.find((t) => t.id === id);
  const itemKey = item ?? id;

  useEffect(() => {
    // task was un-approved/archived since the last sync: never show drafts
    if (!loading && content && !task) router.back();
  }, [loading, content, task]);

  if (!content || !store || !task) return null;
  const p = progress.get(itemKey);
  const initialStep =
    p && p.content_revision === task.revision && !p.completed
      ? Math.min(p.current_step, task.steps.length - 1)
      : 0;
  return (
    <TaskRunner
      key={`${task.id}:${task.revision}:${initialStep}`}
      content={content}
      store={store}
      task={task}
      item={item}
      itemKey={itemKey}
      initialStep={initialStep}
    />
  );
}

function TaskRunner({
  content,
  store,
  task,
  item,
  itemKey,
  initialStep,
}: {
  content: LocalChildContent;
  store: OfflineStore;
  task: Task;
  item?: string;
  itemKey: string;
  initialStep: number;
}) {
  const [step, setStep] = useState(initialStep);
  const [praise, setPraise] = useState<string | null>(null);
  const { child } = content;
  const scale = child.font_scale as 1 | 2 | 3;
  const s = task.steps[step]!;
  const last = step === task.steps.length - 1;
  const showText = task.prompt_level !== 'low';

  const done = async () => {
    if (!last) {
      const n = step + 1;
      setStep(n);
      await store.setStep(child.id, localDate(), itemKey, n, task.revision);
      return;
    }
    await store.recordProgressAndEnqueue(
      {
        id: uuid(),
        child_id: child.id,
        schedule_item_id: item ?? null,
        task_id: task.id,
        completed_at: new Date().toISOString(),
        for_date: localDate(),
        item_label_snapshot: task.title,
      },
      itemKey,
    );
    setPraise(praiseText(child.pronoun, task.title));
  };

  return (
    <ChildFrame
      child={child}
      title={task.title}
      speakText={task.prompt_level === 'full' ? s.text : null}
      primary={{ label: 'Xong', icon: 'check', onPress: done }}
    >
      <AppIcon iconKey={s.icon_key} size={200} />
      {showText && (
        <Text style={[childType('childTitle', scale), { color: colors.ink, textAlign: 'center' }]}>
          {s.text}
        </Text>
      )}
      <ProgressDots total={task.steps.length} current={step} done={(i) => i < step} />
      <Praise
        child={child}
        text={praise ?? ''}
        visible={!!praise}
        onDone={() => {
          setPraise(null);
          router.back();
        }}
      />
    </ChildFrame>
  );
}
