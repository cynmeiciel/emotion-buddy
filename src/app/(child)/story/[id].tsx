// C5 — Đọc truyện (US-09, FR-21, FR-23, UC10). One page per screen, bottom zone [Lùi] [loa] [Tiếp].
// After the last page: questions ("Câu hỏi 1 / 2"), Tiếp dimmed until the right answer; the child may
// skip a question ("Bỏ qua") or stop ("Dừng"). Finishing or stopping queues ONE story_read (pages
// viewed + answers with attempts) through the outbox — no network here. No swipe, no autoplay.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Child, Story } from '@shared/types.ts';
import type { OfflineStore } from '@/lib/db/offlineStore';
import { useChildContent } from '@/hooks/useChildContent';
import { uuid } from '@/lib/device';
import {
  emptyAnswer,
  isSolved,
  skip,
  tapOption,
  toStoryAnswers,
  type AnswerState,
} from '@/lib/stories';
import { ChildFrame } from '@/components/child/ChildFrame';
import { Praise, praiseText } from '@/components/child/Praise';
import { ProgressDots } from '@/components/child/ProgressDots';
import { QuestionChoices } from '@/components/story/QuestionChoices';
import { StoryPageView } from '@/components/story/StoryPageView';
import { childType, colors, radius, space, touch } from '@/theme/tokens';

export default function ChildStory() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { content, store, loading } = useChildContent();
  const story = content?.stories.find((s) => s.id === id);

  useEffect(() => {
    // un-approved/archived since the last sync: never show drafts
    if (!loading && content && !story) router.back();
  }, [loading, content, story]);

  if (!content || !store || !story || story.pages.length === 0) return null;
  return (
    <StoryReader
      key={`${story.id}:${story.revision}`}
      child={content.child}
      store={store}
      story={story}
    />
  );
}

function StoryReader({ child, store, story }: { child: Child; store: OfflineStore; story: Story }) {
  const scale = child.font_scale as 1 | 2 | 3;
  const nPages = story.pages.length;
  const nQs = story.questions.length;
  // position 0..nPages-1 = pages, nPages..nPages+nQs-1 = questions
  const [pos, setPos] = useState(0);
  const [maxPage, setMaxPage] = useState(0);
  const [answers, setAnswers] = useState<AnswerState[]>(() => story.questions.map(emptyAnswer));
  const [readId] = useState(uuid); // one id per reading → re-taps never double-count
  const [praise, setPraise] = useState<string | null>(null);

  const onPage = pos < nPages;
  const qIdx = pos - nPages;
  const question = onPage ? null : story.questions[qIdx]!;
  const answer = onPage ? null : answers[qIdx]!;

  const goTo = (p: number) => {
    setPos(p);
    if (p < nPages) setMaxPage((m) => Math.max(m, p));
  };

  const finish = async (final: AnswerState[] = answers) => {
    await store.enqueueStoryRead({
      id: readId,
      child_id: child.id,
      story_id: story.id,
      pages_viewed: maxPage + 1,
      answers: toStoryAnswers(final, nQs),
      read_at: new Date().toISOString(),
      story_title_snapshot: story.title,
    });
    setPraise(praiseText(child.pronoun, 'đọc truyện'));
  };

  const next = () => {
    if (pos + 1 < nPages + nQs) goTo(pos + 1);
    else void finish();
  };

  const updateAnswer = (s: AnswerState) => setAnswers((a) => a.map((x, i) => (i === qIdx ? s : x)));

  const onSkip = () => {
    const final = answers.map((x, i) => (i === qIdx ? skip(x) : x));
    setAnswers(final);
    if (pos + 1 < nPages + nQs) goTo(pos + 1);
    else void finish(final);
  };

  const speakText = onPage
    ? story.pages[pos]!.text
    : `${question!.prompt} ${question!.options.map((o) => o.label).join(', ')}`;

  return (
    <ChildFrame
      child={child}
      title={onPage ? story.title : `Câu hỏi ${qIdx + 1} / ${nQs}`}
      speakText={speakText}
      leftExtra={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Lùi"
          accessibilityState={{ disabled: pos === 0 }}
          onPress={pos === 0 ? undefined : () => goTo(pos - 1)}
          style={[s.back, pos === 0 && { opacity: 0.4 }]}
        >
          <Text style={[childType('childButton', scale), { color: colors.ink }]}>Lùi</Text>
        </Pressable>
      }
      primary={{
        label: 'Tiếp',
        icon: 'next',
        disabled: !onPage && !isSolved(answer!),
        onPress: next,
      }}
    >
      {onPage ? (
        <>
          <StoryPageView page={story.pages[pos]!} fontScale={scale} />
          <ProgressDots total={nPages} current={pos} done={(i) => i < pos} />
        </>
      ) : (
        <>
          <QuestionChoices
            question={question!}
            state={answer!}
            fontScale={scale}
            onTap={(o) => updateAnswer(tapOption(answer!, o, question!.correct_index))}
          />
          <View style={s.quiet}>
            <Pressable accessibilityRole="button" onPress={onSkip} style={s.quietBtn}>
              <Text style={[childType('childLabel', scale), { color: colors.muted }]}>Bỏ qua</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => void finish()} style={s.quietBtn}>
              <Text style={[childType('childLabel', scale), { color: colors.muted }]}>Dừng</Text>
            </Pressable>
          </View>
        </>
      )}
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

const s = StyleSheet.create({
  back: {
    width: touch.childPrimary + space.lg,
    height: touch.childPrimary,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quiet: { flexDirection: 'row', gap: space.lg },
  quietBtn: {
    minWidth: 120,
    minHeight: touch.childMin,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
  },
});
