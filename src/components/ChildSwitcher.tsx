import { Pressable, ScrollView } from 'react-native';
import type { Child } from '@shared/types.ts';
import { colors, radius, selected as selectedStyle, space, touch, type } from '@/theme/tokens';
import { T } from './ui';
import { useChildMode } from '@/stores/childMode';

export function ChildSwitcher({
  items,
  selectedId,
}: {
  items: Child[];
  selectedId: string | null;
}) {
  const select = useChildMode((s) => s.select);
  if (items.length <= 1) return null;
  return (
    <ScrollView
      horizontal
      contentContainerStyle={{ gap: space.sm }}
      showsHorizontalScrollIndicator={false}
    >
      {items.map((c) => {
        const on = c.id === selectedId;
        return (
          <Pressable
            key={c.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => select(c.id)}
            style={[
              {
                minHeight: touch.parentMin,
                paddingHorizontal: space.lg,
                borderRadius: radius.sm,
                borderWidth: 1,
                borderColor: colors.line,
                backgroundColor: colors.surface,
                justifyContent: 'center',
              },
              on && selectedStyle,
            ]}
          >
            <T v="small" style={on ? { fontFamily: type.h2.fontFamily } : undefined}>
              {c.nickname}
            </T>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
