// Thở cùng gấu (US-13, FR-43): breathe in for breath_seconds, out for breath_seconds, no numbers.
// motion 'off' → text cue + a static bar that changes size in 1-second steps (report Bảng 54);
// otherwise the bear slowly grows and shrinks with the rhythm (no flashing, no bounce).
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import type { Child, FontScale } from '@shared/types.ts';
import { BREATH_SECONDS, breathAt } from '@/lib/feelings';
import { Bear } from '@/components/child/Bear';
import { childType, colors, radius } from '@/theme/tokens';

export const breathCue = (phase: 'in' | 'out') => (phase === 'in' ? 'Hít vào…' : 'Thở ra…');

export function Breathe({
  child,
  onCue,
}: {
  child: Child;
  /** current cue, for the speaker */
  onCue?: (cue: string) => void;
}) {
  const seconds = Math.min(
    Math.max(child.breath_seconds ?? BREATH_SECONDS.default, BREATH_SECONDS.min),
    BREATH_SECONDS.max,
  );
  const animated = child.motion_level !== 'off';
  const [tick, setTick] = useState(0);
  const { phase, step } = breathAt(tick, seconds);
  const scale = useSharedValue(0.9);

  useEffect(() => {
    const t = setInterval(() => setTick((k) => k + 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    onCue?.(breathCue(phase));
    if (animated)
      scale.value = withTiming(phase === 'in' ? 1.15 : 0.9, {
        duration: seconds * 1000,
        easing: Easing.inOut(Easing.sin),
      });
  }, [phase, animated, seconds, scale, onCue]);

  const bearStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  // bar: grows while breathing in, shrinks while breathing out, one step per second
  const fill = phase === 'in' ? step / seconds : 1 - step / seconds;

  return (
    <View style={{ alignItems: 'center', alignSelf: 'stretch', gap: 24 }}>
      {animated ? (
        <Animated.View style={bearStyle}>
          <Bear size={180} />
        </Animated.View>
      ) : (
        <Bear size={180} />
      )}
      <Text
        accessibilityLiveRegion="polite"
        style={[childType('childTitle', child.font_scale as FontScale), { color: colors.ink }]}
      >
        {breathCue(phase)}
      </Text>
      {!animated && (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            alignSelf: 'stretch',
            height: 24,
            borderRadius: radius.lg,
            backgroundColor: colors.primarySoft,
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              width: `${Math.max(fill, 0.08) * 100}%`,
              height: '100%',
              backgroundColor: colors.primary,
              borderRadius: radius.lg,
            }}
          />
        </View>
      )}
    </View>
  );
}
