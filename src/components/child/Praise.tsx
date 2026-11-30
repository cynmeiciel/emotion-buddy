/**
 * PraiseOverlay: specific praise, ≤ 2 s, no confetti/flashing (G2). motion 'off' → static,
 * 'reduced' → fade ≤ 200 ms. Sound follows sound_level (no sound asset wired yet).
 */
import { useEffect } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { LIMITS } from '@shared/constants.ts';
import type { Child } from '@shared/types.ts';
import { childType, colors, radius, space } from '@/theme/tokens';
import { Bear } from './Bear';

export function Praise({
  child,
  text,
  visible,
  onDone,
}: {
  child: Child;
  text: string;
  visible: boolean;
  onDone: () => void;
}) {
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(onDone, LIMITS.praiseMaxMs);
    return () => clearTimeout(t);
  }, [visible, onDone]);

  const animated = child.motion_level !== 'off';
  const Box = animated ? Animated.View : View;
  return (
    <Modal visible={visible} transparent animationType="none">
      <View style={s.backdrop}>
        <Box
          {...(animated ? { entering: FadeIn.duration(200), exiting: FadeOut.duration(200) } : {})}
          style={s.card}
        >
          <Bear size={140} pose="praise" motion={child.motion_level} />
          <Text
            style={[
              childType('childTitle', child.font_scale as 1 | 2 | 3),
              { color: colors.ink, textAlign: 'center' },
            ]}
          >
            {text}
          </Text>
        </Box>
      </View>
    </Modal>
  );
}

export function praiseText(pronoun: string, what: string): string {
  const P = pronoun.charAt(0).toUpperCase() + pronoun.slice(1);
  return `${P} đã ${what.toLowerCase()} xong!`;
}

const s = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(247,245,240,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.line,
    padding: space.xl,
    alignItems: 'center',
    gap: space.lg,
  },
});
