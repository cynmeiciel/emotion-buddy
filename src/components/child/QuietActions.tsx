// "Bỏ qua" / "Dừng" under a question (C5, C8 — report §5.3.1, T-30): low-emphasis outlined
// buttons, ≥ 64 dp, so the child can always skip or stop without the primary action.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { FontScale } from '@shared/types.ts';
import { childType, colors, radius, space, touch } from '@/theme/tokens';

export function QuietActions({
  fontScale,
  onSkip,
  onStop,
}: {
  fontScale: FontScale;
  onSkip: () => void;
  onStop: () => void;
}) {
  return (
    <View style={s.row}>
      <QuietButton label="Bỏ qua" fontScale={fontScale} onPress={onSkip} />
      <QuietButton label="Dừng" fontScale={fontScale} onPress={onStop} />
    </View>
  );
}

export function QuietButton({
  label,
  fontScale,
  onPress,
}: {
  label: string;
  fontScale: FontScale;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={s.btn}
    >
      <Text style={[childType('childLabel', fontScale), { color: colors.muted }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.lg },
  btn: {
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
