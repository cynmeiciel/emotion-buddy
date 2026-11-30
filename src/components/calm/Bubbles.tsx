// Chạm bong bóng (US-13, FR-43): a few bubbles drift up slowly (16–22 s per trip); a tap pops one
// gently (fade + slight grow, 200 ms), and it comes back from the bottom a moment later.
// motion 'off' → bubbles stand still and a tap simply hides one (report Bảng 54). No sound, no
// count, no flashing. Bubbles are ≥ 80 dp so they stay easy to hit while moving.
import { useEffect, useRef, useState } from 'react';
import { type LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '@/theme/tokens';

const SLOTS = [
  { x: 0.08, y: 0.15, size: 96, secs: 18, start: 0.1 },
  { x: 0.42, y: 0.05, size: 84, secs: 22, start: 0.55 },
  { x: 0.7, y: 0.3, size: 92, secs: 16, start: 0.3 },
  { x: 0.2, y: 0.6, size: 80, secs: 20, start: 0.8 },
  { x: 0.55, y: 0.65, size: 96, secs: 19, start: 0.05 },
] as const;
const RESPAWN_MS = 1500;

export function Bubbles({ animated }: { animated: boolean }) {
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const onLayout = (e: LayoutChangeEvent) =>
    setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  return (
    <View style={s.area} onLayout={onLayout}>
      {box &&
        SLOTS.map((slot, i) => <BubbleSlot key={i} slot={slot} box={box} animated={animated} />)}
    </View>
  );
}

function BubbleSlot({
  slot,
  box,
  animated,
}: {
  slot: (typeof SLOTS)[number];
  box: { w: number; h: number };
  animated: boolean;
}) {
  // a new generation re-mounts the bubble at the bottom after a pop
  const [gen, setGen] = useState(0);
  const [popped, setPopped] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const pop = () => {
    setPopped(true);
    timer.current = setTimeout(() => {
      setPopped(false);
      setGen((g) => g + 1);
    }, RESPAWN_MS);
  };

  if (popped && !animated) return null;
  return (
    <Bubble
      key={gen}
      slot={slot}
      box={box}
      animated={animated}
      fromBottom={gen > 0}
      popped={popped}
      onPop={pop}
    />
  );
}

function Bubble({
  slot,
  box,
  animated,
  fromBottom,
  popped,
  onPop,
}: {
  slot: (typeof SLOTS)[number];
  box: { w: number; h: number };
  animated: boolean;
  fromBottom: boolean;
  popped: boolean;
  onPop: () => void;
}) {
  const travel = box.h + slot.size * 2;
  const progress = useSharedValue(fromBottom ? 0 : slot.start);
  const gone = useSharedValue(0);

  useEffect(() => {
    if (!animated) return;
    const full = slot.secs * 1000;
    // finish the current trip, then loop whole trips from the bottom
    progress.value = withTiming(
      1,
      { duration: full * (1 - progress.value), easing: Easing.linear },
      (done) => {
        if (!done) return;
        progress.value = 0;
        progress.value = withRepeat(withTiming(1, { duration: full, easing: Easing.linear }), -1);
      },
    );
    return () => cancelAnimation(progress);
  }, [animated, progress, slot.secs]);

  useEffect(() => {
    if (popped) gone.value = withTiming(1, { duration: 200 });
  }, [popped, gone]);

  const style = useAnimatedStyle(() => ({
    opacity: 1 - gone.value,
    transform: [
      {
        translateY: animated
          ? box.h + slot.size - progress.value * travel
          : Math.min(slot.y * box.h, box.h - slot.size),
      },
      { scale: 1 + gone.value * 0.2 },
    ],
  }));

  const left = Math.min(slot.x * box.w, box.w - slot.size);
  return (
    <Animated.View style={[{ position: 'absolute', top: 0, left }, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Bong bóng"
        onPress={popped ? undefined : onPop}
        style={[s.bubble, { width: slot.size, height: slot.size, borderRadius: slot.size / 2 }]}
      >
        <View style={[s.shine, { width: slot.size * 0.22, height: slot.size * 0.22 }]} />
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  area: { flex: 1, alignSelf: 'stretch', overflow: 'hidden' },
  bubble: {
    backgroundColor: colors.primarySoft,
    borderWidth: 2,
    borderColor: colors.primary,
    opacity: 0.85,
  },
  shine: {
    position: 'absolute',
    top: '18%',
    left: '22%',
    borderRadius: 999,
    backgroundColor: colors.surface,
  },
});
