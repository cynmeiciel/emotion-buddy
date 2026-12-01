// Bottom sheet for parent screens (IconPicker, ExportSheet; 04 §5). Built on React Native's Modal:
// Back closes it through onRequestClose (04 A7) and a tap on the dimmed area closes it too.
// Replaces @gorhom/bottom-sheet, whose first present() never opened on a real phone (Android 16,
// Reanimated 4.7, new architecture) — and then held the Back button, so the parent was stuck.
// Parent mode only: Child Mode never opens a sheet.
import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, space } from '@/theme/tokens';

export function Sheet({
  visible,
  onClose,
  height = '88%',
  children,
}: {
  visible: boolean;
  onClose: () => void;
  height?: `${number}%`;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={s.root}>
        <Animated.View entering={FadeIn.duration(150)} style={StyleSheet.absoluteFill}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Đóng"
            onPress={onClose}
            style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
          />
        </Animated.View>
        <Animated.View
          entering={SlideInDown.duration(220)}
          style={[s.panel, { height, paddingBottom: insets.bottom }]}
        >
          <View style={s.handle} />
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  panel: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    // parent mode: a light shadow only on bottom sheets (04 §5)
    shadowColor: colors.ink,
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.line,
    marginVertical: space.sm,
  },
});
