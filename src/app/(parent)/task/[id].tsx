// P7 — Tạo / duyệt việc (US-04, FR-13/50/55/56/59, report §4.2.1, §5.3.3)
// id = 'new' → title/note form, then "AI gợi ý bước" or "Tự thêm bước".
// Existing → edit steps (hold the grip to reorder); rules re-run live; approve via approve-content.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { aiDraftLabel, approvalHint, evaluateTaskApproval } from '@shared/approval.ts';
import type { PromptLevel, Task } from '@shared/types.ts';
import { flagKey as keyOf, UNSAFE_REQUEST_MESSAGE, unsafeRequest } from '@shared/rules.ts';
import { TaskRepository } from '@/repositories/content';
import { AiService } from '@/repositories/ai';
import { useChildren } from '@/hooks/useChildren';
import { useSession } from '@/stores/session';
import { errorText } from '@/lib/errors';
import { syncNow } from '@/lib/sync/syncEngine';
import { AppIcon } from '@/components/AppIcon';
import { IconPicker } from '@/components/IconPicker';
import { SortableList, SortableScroll } from '@/components/SortableList';
import { uuid } from '@/lib/device';
import { applyKeyOrder } from '@/lib/order';
import { AiLabel, FeedbackLink, FlagNotice, SelfCheck } from '@/components/review';
import { Banner, Button, Card, Field, Screen, Segmented, T } from '@/components/ui';
import { colors, space, type } from '@/theme/tokens';

type Step = { text: string; icon_key: string };

const SELF_CHECK = [
  'Các bước đúng với cách nhà mình làm?',
  'Bé đã làm được bước nào rồi? (có thể xoá bớt)',
  'Hình có đúng với đồ vật ở nhà?',
];

export default function TaskScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return id === 'new' ? <NewTask /> : <ReviewTask id={id} />;
}

function NewTask() {
  const { selected } = useChildren();
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const qc = useQueryClient();
  // T-18: frightening/punishing requests are stopped here, before any AI call or save
  const unsafe = unsafeRequest(title, note);

  const ai = useMutation({
    mutationFn: () =>
      AiService.breakdownTask({
        child_id: selected!.id,
        title: title.trim(),
        note: note.trim() || undefined,
      }),
    onSuccess: async ({ task }) => {
      await qc.invalidateQueries({ queryKey: ['tasks'] });
      router.replace({ pathname: '/(parent)/task/[id]', params: { id: task.id } });
    },
    onError: (e) => setErr(errorText(e)),
  });
  const manual = useMutation({
    mutationFn: () =>
      TaskRepository.save({
        child_id: selected!.id,
        title: title.trim(),
        note: note.trim() || null,
        prompt_level: 'full',
        steps: [{ text: 'Bước 1', icon_key: 'placeholder' }],
        flags: [],
      }),
    onSuccess: async (r) => {
      await qc.invalidateQueries({ queryKey: ['tasks'] });
      router.replace({ pathname: '/(parent)/task/[id]', params: { id: r.id } });
    },
    onError: (e) => setErr(errorText(e)),
  });

  return (
    <Screen title="Việc mới">
      <Field
        label="Tên việc"
        value={title}
        onChangeText={setTitle}
        maxLength={60}
        placeholder="Ví dụ: Đánh răng"
      />
      <Field
        label="Ghi chú cho AI (không bắt buộc)"
        value={note}
        onChangeText={setNote}
        maxLength={200}
        placeholder="Ví dụ: bé chưa tự vặn được vòi"
        multiline
      />
      {unsafe && <Banner tone="warn">{UNSAFE_REQUEST_MESSAGE}</Banner>}
      {ai.isPending && <Banner tone="info">AI đang soạn, khoảng 10–20 giây…</Banner>}
      {err && <Banner tone="warn">{err}</Banner>}
      <Button
        label="AI gợi ý bước"
        onPress={() => ai.mutate()}
        loading={ai.isPending}
        disabled={!title.trim() || !selected || unsafe}
      />
      <Button
        label="Tự thêm bước"
        variant="secondary"
        onPress={() => manual.mutate()}
        loading={manual.isPending}
        disabled={!title.trim() || !selected || unsafe}
      />
    </Screen>
  );
}

function ReviewTask({ id }: { id: string }) {
  const q = useQuery({ queryKey: ['task', id], queryFn: () => TaskRepository.get(id) });
  const [err, setErr] = useState<string | null>(null);
  if (!q.data)
    return (
      <Screen title="Việc">
        {q.isError ? (
          <Banner tone="warn">{errorText(q.error)}</Banner>
        ) : (
          <T color={colors.muted}>Đang tải…</T>
        )}
      </Screen>
    );
  // New revision → fresh editor state; acknowledgements belong to one revision.
  return (
    <TaskEditor
      key={`${q.data.id}:${q.data.revision}:${q.data.status}`}
      task={q.data}
      err={err}
      setErr={setErr}
    />
  );
}

function TaskEditor({
  task,
  err,
  setErr,
}: {
  task: Task;
  err: string | null;
  setErr: (e: string | null) => void;
}) {
  const id = task.id;
  const qc = useQueryClient();
  const accountId = useSession((s) => s.session?.user.id)!;
  const [draft, setDraft] = useState<{
    title: string;
    note: string;
    prompt_level: PromptLevel;
    steps: Step[];
  }>(() => serialize(task));
  // client-only row keys, parallel to draft.steps (kept out of draft so `dirty` stays a content diff)
  const [keys, setKeys] = useState<string[]>(() => task.steps.map(() => uuid()));
  const [ack, setAck] = useState<string[]>([]);
  const [picker, setPicker] = useState<number | null>(null);

  const result = useMemo(
    () => evaluateTaskApproval({ title: draft.title, steps: draft.steps }, task.flags, ack),
    [draft, task, ack],
  );
  const dirty = JSON.stringify(serialize(task)) !== JSON.stringify(draft);

  const refresh = async (t?: Task) => {
    if (t) qc.setQueryData(['task', id], t);
    else await qc.invalidateQueries({ queryKey: ['task', id] });
    await qc.invalidateQueries({ queryKey: ['tasks'] });
  };
  const onError = async (e: unknown) => {
    setErr(errorText(e));
    await refresh(); // CONFLICT → reload newest revision
  };

  const save = useMutation({
    mutationFn: () =>
      TaskRepository.save({
        id,
        child_id: task.child_id,
        revision: task.revision,
        title: draft.title.trim(),
        note: draft.note.trim() || null,
        prompt_level: draft.prompt_level,
        steps: draft.steps,
        flags: result.flags,
      }),
    onSuccess: () => refresh(),
    onError,
  });
  const approve = useMutation({
    mutationFn: () => TaskRepository.approve(id, task.revision, ack),
    onSuccess: async () => {
      await refresh();
      void syncNow(accountId);
      router.back();
    },
    onError,
  });
  const regenerate = useMutation({
    mutationFn: () =>
      AiService.breakdownTask({
        child_id: task.child_id,
        title: draft.title.trim(),
        note: draft.note.trim() || undefined,
        task_id: id,
      }),
    onSuccess: ({ task: t }) => refresh(t),
    onError,
  });

  const setStep = (i: number, patch: Partial<Step>) =>
    setDraft({ ...draft, steps: draft.steps.map((s, k) => (k === i ? { ...s, ...patch } : s)) });
  const reorder = (next: string[]) => {
    setDraft({ ...draft, steps: applyKeyOrder(draft.steps, keys, next) });
    setKeys(next);
  };
  const removeStep = (i: number) => {
    setDraft({ ...draft, steps: draft.steps.filter((_, k) => k !== i) });
    setKeys(keys.filter((_, k) => k !== i));
  };
  const flagsFor = (i: number) =>
    result.flags.filter((f) => f.target?.kind === 'step' && f.target.index === i);
  const general = result.flags.filter((f) => !f.target || f.target.kind !== 'step');
  const isDraftAi = task.source === 'ai' && task.status === 'draft';
  const busy = save.isPending || approve.isPending || regenerate.isPending;

  return (
    <Screen title={`Việc: ${task.title}`} scroll={false}>
      <SortableScroll
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: space.lg, paddingBottom: space.xxl }}
        keyboardShouldPersistTaps="handled"
      >
        {isDraftAi && <AiLabel text={aiDraftLabel(result.flags, ack, 'bước')} />}
        {task.status === 'approved' && (
          <Banner tone="info">
            Đã duyệt. Sửa nội dung sẽ chuyển về bản nháp và cần duyệt lại.
          </Banner>
        )}
        {err && <Banner tone="warn">{err}</Banner>}

        <Field
          label="Tên việc"
          value={draft.title}
          onChangeText={(title) => setDraft({ ...draft, title })}
          maxLength={60}
        />
        {general.map((f, k) => (
          <FlagNotice
            key={k}
            flag={f}
            acknowledged={ack.includes(keyOf(f))}
            onAcknowledge={(key) => setAck([...ack, key])}
          />
        ))}

        {draft.steps.length > 1 && (
          <T v="small" color={colors.muted}>
            Giữ ⠿ rồi kéo để đổi thứ tự bước.
          </T>
        )}
        <SortableList
          data={keys}
          keyOf={(k) => k}
          onReorder={reorder}
          itemName={(_, i) => `bước ${i + 1}`}
          renderItem={(_, i, handle) => {
            const s = draft.steps[i]!;
            return (
              <Card style={{ gap: space.sm }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  {handle}
                  <T v="h2" color={colors.muted}>
                    {i + 1}
                  </T>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Đổi hình"
                    onPress={() => setPicker(i)}
                  >
                    <AppIcon iconKey={s.icon_key} size={52} />
                  </Pressable>
                  <TextInput
                    accessibilityLabel={`Bước ${i + 1}`}
                    value={s.text}
                    onChangeText={(text) => setStep(i, { text })}
                    style={{
                      flex: 1,
                      ...type.body,
                      color: colors.ink,
                      minHeight: 48,
                      borderBottomWidth: 1,
                      borderBottomColor: colors.line,
                    }}
                    multiline
                  />
                </View>
                {flagsFor(i).map((f, k) => (
                  <FlagNotice
                    key={k}
                    flag={f}
                    acknowledged={ack.includes(keyOf(f))}
                    onAcknowledge={(key) => setAck([...ack, key])}
                  />
                ))}
                <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
                  <Button label="Xoá" variant="ghost" onPress={() => removeStep(i)} />
                </View>
              </Card>
            );
          }}
        />
        <Button
          label="+ Thêm bước"
          variant="secondary"
          onPress={() => {
            setDraft({ ...draft, steps: [...draft.steps, { text: '', icon_key: 'placeholder' }] });
            setKeys([...keys, uuid()]);
          }}
        />

        <Segmented
          label="Mức gợi ý cho bé"
          value={draft.prompt_level}
          onChange={(prompt_level) => setDraft({ ...draft, prompt_level })}
          options={[
            { value: 'full', label: 'Đầy đủ' },
            { value: 'medium', label: 'Vừa' },
            { value: 'low', label: 'Ít' },
          ]}
        />
        <SelfCheck questions={SELF_CHECK} />

        <View
          style={{
            gap: space.sm,
            borderTopWidth: 1,
            borderTopColor: colors.line,
            paddingTop: space.md,
          }}
        >
          {dirty ? (
            <Button label="Lưu thay đổi" onPress={() => save.mutate()} loading={save.isPending} />
          ) : (
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              {task.source === 'ai' && (
                <Button
                  label="Tạo lại"
                  variant="secondary"
                  onPress={() => regenerate.mutate()}
                  loading={regenerate.isPending}
                  disabled={busy}
                  style={{ flex: 1 }}
                />
              )}
              <Button
                label="Duyệt"
                onPress={() => approve.mutate()}
                loading={approve.isPending}
                locked={!result.ok || task.status === 'approved'}
                disabled={busy}
                style={{ flex: 1 }}
              />
            </View>
          )}
          {!dirty && !result.ok && (
            <T v="small" color={colors.muted}>
              {approvalHint(result)}
            </T>
          )}
          {task.source === 'ai' && (
            <FeedbackLink
              onSend={(reason) =>
                AiService.feedback({
                  parent_id: accountId,
                  target_type: 'task',
                  target_id: id,
                  reason,
                })
              }
            />
          )}
        </View>
      </SortableScroll>
      <IconPicker
        visible={picker !== null}
        onClose={() => setPicker(null)}
        onPick={(icon_key) => picker !== null && setStep(picker, { icon_key })}
      />
    </Screen>
  );
}

function serialize(t: Task) {
  return {
    title: t.title,
    note: t.note ?? '',
    prompt_level: t.prompt_level,
    steps: t.steps.map(({ text, icon_key }) => ({ text, icon_key })),
  };
}
