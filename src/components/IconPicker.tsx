// Sheet chọn icon (FR-10): Vietnamese search without diacritics, grid of catalog icons.
import { useState } from 'react';
import { FlatList, Modal, Pressable, View } from 'react-native';
import { searchIcons } from '@shared/icons.ts';
import { colors, radius, space } from '@/theme/tokens';
import { AppIcon } from './AppIcon';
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
  const results = searchIcons(q, 60);
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.bg, padding: space.lg, gap: space.md }}>
        <T v="h1">Chọn hình</T>
        <Field label="Tìm (ví dụ: đánh răng, ăn sáng)" value={q} onChangeText={setQ} autoFocus />
        <FlatList
          data={results}
          numColumns={4}
          keyExtractor={(i) => i.key}
          columnWrapperStyle={{ gap: space.sm }}
          contentContainerStyle={{ gap: space.sm }}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.vi}
              onPress={() => {
                onPick(item.key);
                onClose();
              }}
              style={{
                flex: 1,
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
        />
        <Button label="Đóng" variant="secondary" onPress={onClose} />
      </View>
    </Modal>
  );
}
