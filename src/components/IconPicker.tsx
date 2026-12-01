// Sheet chọn icon (FR-10, 04 §5 IconPicker): Vietnamese search without diacritics and a grid of
// catalog icons, in a bottom sheet. Same props as before (visible/onPick/onClose), so P6, P7 and
// P9 use it unchanged. Closes with Back (04 A7), a tap outside, or "Đóng".
import { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { searchIcons } from '@shared/icons.ts';
import { colors, radius, space } from '@/theme/tokens';
import { AppIcon } from './AppIcon';
import { Sheet } from './Sheet';
import { Button, Field, T } from './ui';

export function IconPicker({
  visible,
  onPick,
  onClose,
}: {
  visible: boolean;
  onPick: (key: string) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState('');
  const results = searchIcons(q, 80);
  const close = () => {
    setQ('');
    onClose();
  };
  return (
    <Sheet visible={visible} onClose={close}>
      <View style={{ paddingHorizontal: space.lg, gap: space.md, paddingBottom: space.sm }}>
        <T v="h1">Chọn hình</T>
        <Field label="Tìm (ví dụ: đánh răng, ăn sáng)" value={q} onChangeText={setQ} />
      </View>
      <FlatList
        data={results}
        numColumns={4}
        keyExtractor={(i) => i.key}
        keyboardShouldPersistTaps="handled"
        columnWrapperStyle={{ gap: space.sm }}
        contentContainerStyle={{
          gap: space.sm,
          paddingHorizontal: space.lg,
          paddingBottom: space.lg,
        }}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.vi}
            onPress={() => {
              onPick(item.key);
              close();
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
        ListFooterComponent={<Button label="Đóng" variant="secondary" onPress={close} />}
      />
    </Sheet>
  );
}
