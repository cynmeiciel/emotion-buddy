// QuestionChoices (04 §6, FR-21, G6): 2–3 icon options. Wrong → that option dims + "Thử lại nhé"
// (no red, no sound); after 2 wrong tries the correct option is outlined; correct → selected token.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { FontScale, StoryQuestion } from '@shared/types.ts';
import { AppIcon } from '@/components/AppIcon';
import { isSolved, shouldReveal, type AnswerState } from '@/lib/stories';
import { childType, colors, radius, selected, space, touch } from '@/theme/tokens';

export function QuestionChoices({
  question,
  state,
  fontScale,
  onTap,
}: {
  question: Pick<StoryQuestion, 'prompt' | 'options' | 'correct_index'>;
  state: AnswerState;
  fontScale: FontScale;
  onTap: (option: number) => void;
}) {
  const reveal = shouldReveal(state);
  const solved = isSolved(state);
  const lastWrong = !solved && state.wrong.length > 0;
  return (
    <View style={{ alignSelf: 'stretch', alignItems: 'center', gap: space.lg }}>
      <Text
        style={[childType('childTitle', fontScale), { color: colors.ink, textAlign: 'center' }]}
      >
        {question.prompt}
      </Text>
      <View style={s.row}>
        {question.options.map((o, i) => {
          const dim = state.wrong.includes(i);
          const chosen = state.chosen === i;
          const outlined = reveal && i === question.correct_index;
          return (
            <Pressable
              key={i}
              accessibilityRole="button"
              accessibilityLabel={o.label}
              accessibilityState={{ disabled: dim || solved, selected: chosen }}
              onPress={dim || solved ? undefined : () => onTap(i)}
              style={[
                s.option,
                chosen && selected,
                outlined && s.outlined,
                dim && { opacity: 0.4 },
              ]}
            >
              <AppIcon iconKey={o.icon_key} size={88} framed={false} />
              <Text
                style={[
                  childType('childLabel', fontScale),
                  { color: colors.ink, textAlign: 'center' },
                ]}
              >
                {o.label}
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
  row: { flexDirection: 'row', gap: space.md, justifyContent: 'center', alignSelf: 'stretch' },
  option: {
    flex: 1,
    maxWidth: 180,
    minHeight: touch.childPrimary * 2,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.sm,
    gap: space.xs,
  },
  outlined: { borderColor: colors.primary, borderWidth: 3 },
});
