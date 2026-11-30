// P9 — Duyệt truyện (US-08, FR-20/22/55/56/59, report §5.3.3, 04 §3.3).
// Tab "Xem như bé · n/N" shows the SAVED revision with the C5 page component and counts the pages
// viewed for that revision; tab "Sửa" edits pages and questions (rules re-run live). "Duyệt" needs
// every page viewed + no block + every warn handled; approve-content re-checks the same rules.
// After approval: reminders (this device schedules the notification).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { aiDraftLabel, approvalHint, evaluateStoryApproval } from '@shared/approval.ts';
import { ageFromBirthYear } from '@shared/dates.ts';
import { LIMITS } from '@shared/constants.ts';
import { flagKey as keyOf } from '@shared/rules.ts';
import type { Child, Flag, Story } from '@shared/types.ts';
import { StoryRepository } from '@/repositories/content';
import { AiService } from '@/repositories/ai';
import { useChildren } from '@/hooks/useChildren';
import { useSession } from '@/stores/session';
import { errorText } from '@/lib/errors';
import { emptyAnswer, tapOption, type AnswerState } from '@/lib/stories';
import { syncNow } from '@/lib/sync/syncEngine';
import { AppIcon } from '@/components/AppIcon';
import { IconPicker } from '@/components/IconPicker';
import { SortableList, SortableScroll } from '@/components/SortableList';
import { applyKeyOrder } from '@/lib/order';
import { uuid } from '@/lib/device';
import { ProgressDots } from '@/components/child/ProgressDots';
import { AiLabel, FeedbackLink, FlagNotice, SelfCheck } from '@/components/review';
import { QuestionChoices } from '@/components/story/QuestionChoices';
import { ReminderSection } from '@/components/story/ReminderSection';
import { StoryPageView } from '@/components/story/StoryPageView';
import { Banner, Button, Card, Field, Screen, Segmented, T } from '@/components/ui';
import { colors, radius, selected, space, type } from '@/theme/tokens';

type Page = { text: string; icon_key: string };
type Question = {
  prompt: string;
  options: { label: string; icon_key: string }[];
  correct_index: number;
};
type Draft = { title: string; pages: Page[]; questions: Question[] };
type PickerTarget = { kind: 'page'; i: number } | { kind: 'option'; q: number; o: number };

const SELF_CHECK = [
  'Truyện kể đúng điều sẽ xảy ra ở tình huống thật?',
  'Có câu nào làm bé lo hoặc sợ không?',
  'Hình có giống nơi và đồ vật bé sẽ gặp?',
];

export default function StoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useQuery({ queryKey: ['story', id], queryFn: () => StoryRepository.get(id) });
  const { children } = useChildren();
  const [note, setNote] = useState<{ tone: 'info' | 'warn'; text: string } | null>(null);
  const child = children.find((c) => c.id === q.data?.child_id);
  if (!q.data || !child)
    return (
      <Screen title="Truyện">
        {q.isError ? (
          <Banner tone="warn">{errorText(q.error)}</Banner>
        ) : (
          <T color={colors.muted}>Đang tải…</T>
        )}
      </Screen>
    );
  // New revision → fresh state: acknowledgements and pages viewed belong to one revision.
  return (
    <StoryEditor
      key={`${q.data.id}:${q.data.revision}:${q.data.status}`}
      story={q.data}
      child={child}
      note={note}
      setNote={setNote}
    />
  );
}

function StoryEditor({
  story,
  child,
  note,
  setNote,
}: {
  story: Story;
  child: Child;
  note: { tone: 'info' | 'warn'; text: string } | null;
  setNote: (n: { tone: 'info' | 'warn'; text: string } | null) => void;
}) {
  const id = story.id;
  const qc = useQueryClient();
  const accountId = useSession((s) => s.session?.user.id)!;
  const [draft, setDraft] = useState<Draft>(() => serialize(story));
  // client-only row keys, parallel to draft.pages (kept out of draft so `dirty` stays a content diff)
  const [pageKeys, setPageKeys] = useState<string[]>(() => story.pages.map(() => uuid()));
  const [ack, setAck] = useState<string[]>([]);
  const [tab, setTab] = useState<'preview' | 'edit'>('preview');
  const [viewed, setViewed] = useState<Set<number>>(() => new Set([0]));
  const [picker, setPicker] = useState<PickerTarget | null>(null);

  const ctx = useMemo(
    () => ({ age: ageFromBirthYear(child.birth_year), pronoun: child.pronoun }),
    [child],
  );
  const result = useMemo(
    () => evaluateStoryApproval(draft, ctx, story.flags, ack, viewed.size),
    [draft, ctx, story, ack, viewed],
  );
  const dirty = JSON.stringify(serialize(story)) !== JSON.stringify(draft);
  const incomplete =
    draft.pages.some((p) => !p.text.trim()) ||
    draft.questions.some((q) => !q.prompt.trim() || q.options.some((o) => !o.label.trim()));

  const refresh = async (s?: Story) => {
    if (s) qc.setQueryData(['story', id], s);
    else await qc.invalidateQueries({ queryKey: ['story', id] });
    await qc.invalidateQueries({ queryKey: ['stories'] });
  };
  const onError = async (e: unknown) => {
    setNote({ tone: 'warn', text: errorText(e) });
    await refresh(); // CONFLICT → reload newest revision
  };

  const save = useMutation({
    mutationFn: () =>
      StoryRepository.save({
        id,
        child_id: story.child_id,
        revision: story.revision,
        title: draft.title.trim(),
        situation: story.situation,
        target_behavior: story.target_behavior,
        place: story.place,
        pages: draft.pages.map((p) => ({ ...p, text: p.text.trim() })),
        questions: draft.questions,
        flags: result.flags,
      }),
    onSuccess: () => {
      setNote(null);
      return refresh();
    },
    onError,
  });
  const approve = useMutation({
    mutationFn: () => StoryRepository.approve(id, story.revision, ack, viewed.size),
    onSuccess: async () => {
      setNote({
        tone: 'info',
        text: 'Đã duyệt. Bé sẽ thấy truyện trong chế độ trẻ sau lần đồng bộ tới.',
      });
      await refresh();
      void syncNow(accountId);
    },
    onError,
  });
  const regenerate = useMutation({
    mutationFn: () =>
      AiService.generateStory({
        child_id: story.child_id,
        situation: story.situation,
        target_behavior: story.target_behavior,
        place: story.place ?? undefined,
        story_id: id,
      }),
    onSuccess: ({ story: s }) => {
      setNote(null);
      return refresh(s);
    },
    onError,
  });

  // ---------- draft edits ----------
  const setPage = (i: number, patch: Partial<Page>) =>
    setDraft({ ...draft, pages: draft.pages.map((p, k) => (k === i ? { ...p, ...patch } : p)) });
  const reorderPages = (next: string[]) => {
    setDraft({ ...draft, pages: applyKeyOrder(draft.pages, pageKeys, next) });
    setPageKeys(next);
  };
  const removePage = (i: number) => {
    setDraft({ ...draft, pages: draft.pages.filter((_, k) => k !== i) });
    setPageKeys(pageKeys.filter((_, k) => k !== i));
  };
  const setQuestion = (qi: number, patch: Partial<Question>) =>
    setDraft({
      ...draft,
      questions: draft.questions.map((q, k) => (k === qi ? { ...q, ...patch } : q)),
    });
  const setOption = (qi: number, oi: number, patch: Partial<Question['options'][number]>) => {
    const q = draft.questions[qi]!;
    setQuestion(qi, { options: q.options.map((o, k) => (k === oi ? { ...o, ...patch } : o)) });
  };
  const removeOption = (qi: number, oi: number) => {
    const q = draft.questions[qi]!;
    const options = q.options.filter((_, k) => k !== oi);
    const correct_index =
      q.correct_index === oi ? 0 : q.correct_index > oi ? q.correct_index - 1 : q.correct_index;
    setQuestion(qi, { options, correct_index });
  };

  const flagsAt = (kind: 'page' | 'question', i: number) =>
    result.flags.filter((f) => f.target?.kind === kind && f.target.index === i);
  const general = result.flags.filter(
    (f) => !f.target || (f.target.kind !== 'page' && f.target.kind !== 'question'),
  );
  const notice = (f: Flag, k: number) => (
    <FlagNotice
      key={k}
      flag={f}
      acknowledged={ack.includes(keyOf(f))}
      onAcknowledge={(key) => setAck([...ack, key])}
    />
  );

  const isDraftAi = story.source === 'ai' && story.status === 'draft';
  const busy = save.isPending || approve.isPending || regenerate.isPending;
  const nPages = story.pages.length;

  return (
    <Screen title={`Truyện: ${story.title}`} scroll={false}>
      <SortableScroll
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: space.lg, paddingBottom: space.xxl }}
        keyboardShouldPersistTaps="handled"
      >
        {isDraftAi && <AiLabel text={aiDraftLabel(result.flags, ack, 'trang')} />}
        {story.status === 'approved' && !note && (
          <Banner tone="info">
            Đã duyệt. Sửa nội dung sẽ chuyển về bản nháp và cần duyệt lại.
          </Banner>
        )}
        {note && <Banner tone={note.tone}>{note.text}</Banner>}

        <Segmented
          label="Chế độ"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'preview', label: `Xem như bé · ${Math.min(viewed.size, nPages)}/${nPages}` },
            { value: 'edit', label: 'Sửa' },
          ]}
        />

        {tab === 'preview' ? (
          <>
            {dirty && (
              <Banner tone="info">
                Đang hiện bản đã lưu. Lưu thay đổi để xem như bé và duyệt bản mới.
              </Banner>
            )}
            <Preview
              story={story}
              child={child}
              onViewPage={(i) => setViewed((v) => (v.has(i) ? v : new Set(v).add(i)))}
            />
          </>
        ) : (
          <>
            <Field
              label="Tên truyện"
              value={draft.title}
              onChangeText={(title) => setDraft({ ...draft, title })}
              maxLength={80}
            />
            {general.map(notice)}

            <T v="h2">Các trang</T>
            {draft.pages.length > 1 && (
              <T v="small" color={colors.muted}>
                Giữ ⠿ rồi kéo để đổi thứ tự trang.
              </T>
            )}
            <SortableList
              data={pageKeys}
              keyOf={(k) => k}
              onReorder={reorderPages}
              itemName={(_, i) => `trang ${i + 1}`}
              renderItem={(_, i, handle) => {
                const p = draft.pages[i]!;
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
                        onPress={() => setPicker({ kind: 'page', i })}
                      >
                        <AppIcon iconKey={p.icon_key} size={52} />
                      </Pressable>
                      <TextInput
                        accessibilityLabel={`Trang ${i + 1}`}
                        value={p.text}
                        onChangeText={(text) => setPage(i, { text })}
                        maxLength={240}
                        style={inputStyle}
                        multiline
                      />
                    </View>
                    {flagsAt('page', i).map(notice)}
                    <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
                      <Button
                        label="Xoá"
                        variant="ghost"
                        onPress={() => removePage(i)}
                        disabled={draft.pages.length <= 1}
                      />
                    </View>
                  </Card>
                );
              }}
            />
            <Button
              label="+ Thêm trang"
              variant="secondary"
              onPress={() => {
                setDraft({
                  ...draft,
                  pages: [...draft.pages, { text: '', icon_key: 'placeholder' }],
                });
                setPageKeys([...pageKeys, uuid()]);
              }}
              disabled={draft.pages.length >= 20}
            />

            <T v="h2">Câu hỏi cuối truyện</T>
            {draft.questions.map((q, qi) => (
              <Card key={qi} style={{ gap: space.sm }}>
                <Field
                  label={`Câu hỏi ${qi + 1}`}
                  value={q.prompt}
                  onChangeText={(prompt) => setQuestion(qi, { prompt })}
                  maxLength={100}
                />
                {q.options.map((o, oi) => {
                  const correct = q.correct_index === oi;
                  return (
                    <View
                      key={oi}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}
                    >
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Đổi hình"
                        onPress={() => setPicker({ kind: 'option', q: qi, o: oi })}
                      >
                        <AppIcon iconKey={o.icon_key} size={48} />
                      </Pressable>
                      <TextInput
                        accessibilityLabel={`Lựa chọn ${oi + 1}`}
                        value={o.label}
                        onChangeText={(label) => setOption(qi, oi, { label })}
                        maxLength={30}
                        style={inputStyle}
                      />
                      <Pressable
                        accessibilityRole="radio"
                        accessibilityState={{ selected: correct }}
                        accessibilityLabel="Đáp án đúng"
                        onPress={() => setQuestion(qi, { correct_index: oi })}
                        style={[optionChip, correct && selected]}
                      >
                        <T v="small">{correct ? '✓ Đúng' : 'Đúng?'}</T>
                      </Pressable>
                      {q.options.length > LIMITS.questionOptions.min && (
                        <Button label="Xoá" variant="ghost" onPress={() => removeOption(qi, oi)} />
                      )}
                    </View>
                  );
                })}
                {flagsAt('question', qi).map(notice)}
                <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
                  {q.options.length < LIMITS.questionOptions.max && (
                    <Button
                      label="+ Lựa chọn"
                      variant="secondary"
                      onPress={() =>
                        setQuestion(qi, {
                          options: [...q.options, { label: '', icon_key: 'placeholder' }],
                        })
                      }
                    />
                  )}
                  <Button
                    label="Xoá câu hỏi"
                    variant="ghost"
                    onPress={() =>
                      setDraft({ ...draft, questions: draft.questions.filter((_, k) => k !== qi) })
                    }
                  />
                </View>
              </Card>
            ))}
            {draft.questions.length < LIMITS.aiStoryQuestions.max && (
              <Button
                label="+ Thêm câu hỏi"
                variant="secondary"
                onPress={() =>
                  setDraft({
                    ...draft,
                    questions: [
                      ...draft.questions,
                      {
                        prompt: '',
                        options: [
                          { label: '', icon_key: 'placeholder' },
                          { label: '', icon_key: 'placeholder' },
                        ],
                        correct_index: 0,
                      },
                    ],
                  })
                }
              />
            )}
          </>
        )}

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
            <>
              <Button
                label="Lưu thay đổi"
                onPress={() => save.mutate()}
                loading={save.isPending}
                disabled={incomplete || !draft.title.trim()}
              />
              {incomplete && (
                <T v="small" color={colors.muted}>
                  Điền nội dung cho mọi trang, câu hỏi và lựa chọn trước khi lưu
                </T>
              )}
            </>
          ) : (
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              {story.source === 'ai' && (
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
                locked={!result.ok || story.status === 'approved'}
                disabled={busy}
                style={{ flex: 1 }}
              />
            </View>
          )}
          {!dirty && !result.ok && story.status !== 'approved' && (
            <T v="small" color={colors.muted}>
              {approvalHint(result)}
            </T>
          )}
          {story.source === 'ai' && (
            <FeedbackLink
              onSend={(reason) =>
                AiService.feedback({
                  parent_id: accountId,
                  target_type: 'story',
                  target_id: id,
                  reason,
                })
              }
            />
          )}
        </View>

        {!dirty &&
          (story.status === 'approved' ? (
            <ReminderSection story={story} accountId={accountId} />
          ) : (
            <T v="small" color={colors.muted}>
              Duyệt truyện để đặt nhắc đọc trước tình huống.
            </T>
          ))}
      </SortableScroll>
      <IconPicker
        visible={picker !== null}
        onClose={() => setPicker(null)}
        onPick={(icon_key) => {
          if (!picker) return;
          if (picker.kind === 'page') setPage(picker.i, { icon_key });
          else setOption(picker.q, picker.o, { icon_key });
        }}
      />
    </Screen>
  );
}

/** "Xem như bé": the saved revision, rendered with the same components as C5. */
function Preview({
  story,
  child,
  onViewPage,
}: {
  story: Story;
  child: Child;
  onViewPage: (i: number) => void;
}) {
  const scale = child.font_scale as 1 | 2 | 3;
  const nPages = story.pages.length;
  const total = nPages + story.questions.length;
  const [pos, setPos] = useState(0);
  const [answers, setAnswers] = useState<AnswerState[]>(() => story.questions.map(emptyAnswer));
  const go = (p: number) => {
    setPos(p);
    if (p < nPages) onViewPage(p);
  };
  const qi = pos - nPages;
  const question = pos >= nPages ? story.questions[qi] : undefined;

  return (
    <View
      style={{
        backgroundColor: colors.bg,
        borderWidth: 2,
        borderColor: colors.line,
        borderRadius: radius.lg,
        padding: space.lg,
        gap: space.lg,
        alignItems: 'center',
      }}
    >
      <T v="label" color={colors.muted}>
        {question
          ? `Câu hỏi ${qi + 1} / ${story.questions.length}`
          : `Trang ${pos + 1} / ${nPages}`}
      </T>
      {question ? (
        <QuestionChoices
          question={question}
          state={answers[qi]!}
          fontScale={scale}
          onTap={(o) =>
            setAnswers((a) =>
              a.map((x, k) => (k === qi ? tapOption(x, o, question.correct_index) : x)),
            )
          }
        />
      ) : (
        <>
          <StoryPageView page={story.pages[pos]!} fontScale={scale} iconSize={140} />
          <ProgressDots total={nPages} current={pos} done={(i) => i < pos} />
        </>
      )}
      <View style={{ flexDirection: 'row', gap: space.sm, alignSelf: 'stretch' }}>
        <Button
          label="Lùi"
          variant="secondary"
          onPress={() => go(pos - 1)}
          disabled={pos === 0}
          style={{ flex: 1 }}
        />
        <Button
          label="Tiếp"
          variant="secondary"
          onPress={() => go(pos + 1)}
          disabled={pos >= total - 1}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

const inputStyle = {
  flex: 1,
  ...type.body,
  color: colors.ink,
  minHeight: 48,
  borderBottomWidth: 1,
  borderBottomColor: colors.line,
};

const optionChip = {
  minHeight: 48,
  paddingHorizontal: space.md,
  borderRadius: radius.sm,
  borderWidth: 1,
  borderColor: colors.line,
  justifyContent: 'center' as const,
};

function serialize(s: Story): Draft {
  return {
    title: s.title,
    pages: s.pages.map(({ text, icon_key }) => ({ text, icon_key })),
    questions: s.questions.map(({ prompt, options, correct_index }) => ({
      prompt,
      options: options.map(({ label, icon_key }) => ({ label, icon_key })),
      correct_index,
    })),
  };
}
