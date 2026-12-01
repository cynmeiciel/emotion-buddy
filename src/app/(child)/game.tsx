// C8 — Trò chơi cảm xúc (US-14, FR-44, UC16). One face per round (primary line drawing, neutral
// fill), four names with a color dot + text. Wrong → that name dims + "Thử lại nhé" (no red, no
// sound); after 2 wrong tries the right name is outlined. Tiếp is dimmed until the right answer.
// No timer, no score; "Bỏ qua" / "Dừng" always there. Nothing is recorded — it is only practice.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Child, FontScale } from '@shared/types.ts';
import { useChildContent } from '@/hooks/useChildContent';
import { feelingLabel, makeGameRounds, type EmotionKey, type GameRound } from '@/lib/feelings';
import { emptyAnswer, isSolved, shouldReveal, tapOption, type AnswerState } from '@/lib/stories';
import { ChildFrame } from '@/components/child/ChildFrame';
import { EmotionFace } from '@/components/child/EmotionFace';
import { Praise, praiseText } from '@/components/child/Praise';
import { ProgressDots } from '@/components/child/ProgressDots';
import { QuietActions } from '@/components/child/QuietActions';
import { childType, colors, radius, selected, space, touch } from '@/theme/tokens';

const DOT: Record<EmotionKey, string> = {
  happy: colors.emoHappy,
  sad: colors.emoSad,
  angry: colors.emoAngry,
  scared: colors.emoScared,
};
const PROMPT = 'Bạn này đang thấy thế nào?';

export default function Game() {
  const { content } = useChildContent();
  if (!content) return null;
  return <EmotionGame child={content.child} />;
}

function EmotionGame({ child }: { child: Child }) {
  const scale = child.font_scale as FontScale;
  const [rounds] = useState<GameRound[]>(() => makeGameRounds());
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState<AnswerState>(emptyAnswer);
  const [praise, setPraise] = useState(false);
  const round = rounds[i]!;

  const next = () => {
    if (i + 1 < rounds.length) {
      setI(i + 1);
      setAnswer(emptyAnswer());
    } else setPraise(true);
  };

  return (
    <ChildFrame
      child={child}
      title="Trò chơi"
      speakText={`${PROMPT} ${round.options.map(feelingLabel).join(', ')}`}
      primary={{ label: 'Tiếp', icon: 'next', disabled: !isSolved(answer), onPress: next }}
    >
      {/* the whole question in the content area: the one-line title slot cut it off on a phone */}
      <Text style={[childType('childTitle', scale), { color: colors.ink, textAlign: 'center' }]}>
        {PROMPT}
      </Text>
      <EmotionFace emotion={round.face} size={140} />
      <Choices
        round={round}
        state={answer}
        fontScale={scale}
        onTap={(o) => setAnswer(tapOption(answer, o, round.correct_index))}
      />
      <ProgressDots total={rounds.length} current={i} done={(k) => k < i} />
      <QuietActions fontScale={scale} onSkip={next} onStop={() => router.back()} />
      <Praise
        child={child}
        text={praiseText(child.pronoun, 'chơi')}
        visible={praise}
        onDone={() => {
          setPraise(false);
          router.back();
        }}
      />
    </ChildFrame>
  );
}

function Choices({
  round,
  state,
  fontScale,
  onTap,
}: {
  round: GameRound;
  state: AnswerState;
  fontScale: FontScale;
  onTap: (option: number) => void;
}) {
  const solved = isSolved(state);
  const reveal = shouldReveal(state);
  const lastWrong = !solved && state.wrong.length > 0;
  return (
    <View style={{ alignSelf: 'stretch', alignItems: 'center', gap: space.sm }}>
      <View style={s.grid}>
        {round.options.map((key, k) => {
          const dim = state.wrong.includes(k);
          const chosen = state.chosen === k;
          return (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={feelingLabel(key)}
              accessibilityState={{ disabled: dim || solved, selected: chosen }}
              onPress={dim || solved ? undefined : () => onTap(k)}
              style={[
                s.option,
                chosen && selected,
                reveal && k === round.correct_index && s.outlined,
                dim && { opacity: 0.4 },
              ]}
            >
              <View style={[s.dot, { backgroundColor: DOT[key] }]} />
              <Text style={[childType('childButton', fontScale), { color: colors.ink }]}>
                {feelingLabel(key)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {/* fixed-height line so the layout never jumps (G3) */}
      <Text
        accessibilityLiveRegion="polite"
        style={[childType('childBody', fontScale), { color: colors.muted, minHeight: 32 }]}
      >
        {solved ? 'Đúng rồi!' : lastWrong ? 'Thử lại nhé' : ' '}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.md,
    justifyContent: 'center',
    alignSelf: 'stretch',
  },
  option: {
    width: '47%',
    minHeight: touch.childPrimary,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
  },
  dot: { width: 20, height: 20, borderRadius: 10 },
  outlined: { borderColor: colors.primary, borderWidth: 3 },
});
