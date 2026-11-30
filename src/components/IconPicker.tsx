// Sheet chọn icon (FR-10, 04 §5 IconPicker): bottom sheet with Vietnamese search without diacritics
// and a grid of catalog icons. Same props as before (visible/onPick/onClose), so P6, P7 and P9 use
// it unchanged. Closes with the Back button (04 A7), the backdrop, a swipe down or "Đóng".
// Parent screens only — Child Mode never opens a sheet.
import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetFlatList,
  BottomSheetModal,
  BottomSheetTextInput,
  BottomSheetView,
} from '@gorhom/bottom-sheet';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, View } from 'react-native';
import { searchIcons } from '@shared/icons.ts';
import { colors, radius, space } from '@/theme/tokens';
import { AppIcon } from './AppIcon';
import { Button, inputStyle, T } from './ui';

type IconItem = ReturnType<typeof searchIcons>[number];
const SEARCH_LABEL = 'Tìm (ví dụ: đánh răng, ăn sáng)';

export function IconPicker({
  visible,
  onPick,
  onClose,
}: {
  visible: boolean;
  onPick: (key: string) => void;
  onClose: () => void;
}) {
  const ref = useRef<BottomSheetModal>(null);
  const [q, setQ] = useState('');
  const results = searchIcons(q, 60);

  useEffect(() => {
    if (visible) ref.current?.present();
    else ref.current?.dismiss();
  }, [visible]);

  // 04 A7: Back closes the sheet instead of leaving the screen
  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      ref.current?.dismiss();
      return true;
    });
    return () => sub.remove();
  }, [visible]);

  return (
    <BottomSheetModal
      ref={ref}
      snapPoints={['85%']}
      enableDynamicSizing={false}
      keyboardBehavior="extend"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      onDismiss={() => {
        setQ('');
        onClose();
      }}
      backdropComponent={Backdrop}
      backgroundStyle={{ backgroundColor: colors.bg, borderRadius: radius.lg }}
      handleIndicatorStyle={{ backgroundColor: colors.line, width: 40 }}
      // parent mode: a light shadow only on bottom sheets (04 §5)
      style={{ shadowColor: colors.ink, shadowOpacity: 0.12, shadowRadius: 12, elevation: 8 }}
    >
      <BottomSheetView style={{ paddingHorizontal: space.lg, gap: space.md }}>
        <T v="h1">Chọn hình</T>
        <View style={{ gap: space.xs }}>
          <T v="small" color={colors.muted}>
            {SEARCH_LABEL}
          </T>
          <BottomSheetTextInput
            accessibilityLabel={SEARCH_LABEL}
            value={q}
            onChangeText={setQ}
            placeholderTextColor={colors.muted}
            style={inputStyle}
          />
        </View>
      </BottomSheetView>
      <BottomSheetFlatList
        data={results}
        numColumns={4}
        keyExtractor={(i: IconItem) => i.key}
        keyboardShouldPersistTaps="handled"
        columnWrapperStyle={{ gap: space.sm }}
        contentContainerStyle={{ gap: space.sm, padding: space.lg }}
        renderItem={({ item }: { item: IconItem }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.vi}
            onPress={() => {
              onPick(item.key);
              ref.current?.dismiss();
            }}
            style={{
              flex: 1,
              maxWidth: '25%',
              alignItems: 'center',
              gap: space.xs,
              padding: space.xs,
              borderRadius: radius.sm,
            }}
          >
            <AppIcon iconKey={item.key} size={64} />
            <T v="label" color={colors.muted} numberOfLines={1}>
              {item.vi}
            </T>
          </Pressable>
        )}
        ListEmptyComponent={<T color={colors.muted}>Không tìm thấy hình phù hợp.</T>}
        ListFooterComponent={
          <Button label="Đóng" variant="secondary" onPress={() => ref.current?.dismiss()} />
        }
      />
    </BottomSheetModal>
  );
}

function Backdrop(props: BottomSheetBackdropProps) {
  return <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} />;
}
