// Hold-and-drag reordering for parent screens (US-02 "kéo thả đổi thứ tự", report Bảng 59:
// react-native-draggable-flatlist). The only file that imports the library, so it can be swapped
// here if it misbehaves on a device (it predates gesture-handler 3).
//
// Use inside <SortableScroll> (a scroll container the list can share its gesture with), so the
// rest of the screen scrolls together with the list. Each row gets a drag handle: long-press it
// to drag; TalkBack users get "Lên"/"Xuống" actions on the same handle instead.
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import {
  NestableDraggableFlatList,
  NestableScrollContainer,
  type RenderItemParams,
} from 'react-native-draggable-flatlist';
import Svg, { Circle } from 'react-native-svg';
import { moveItem } from '@/lib/order';
import { colors, radius, selected, touch } from '@/theme/tokens';

export const SortableScroll = NestableScrollContainer;

export function SortableList<T>({
  data,
  keyOf,
  onReorder,
  renderItem,
  itemName,
  gap = 12,
}: {
  data: T[];
  keyOf: (item: T) => string;
  onReorder: (next: T[]) => void;
  /** Row content; put `handle` where the grip should sit. */
  renderItem: (item: T, index: number, handle: ReactNode) => ReactNode;
  /** Spoken name of a row for the handle, e.g. "hoạt động 2". */
  itemName: (item: T, index: number) => string;
  gap?: number;
}) {
  const render = ({ item, getIndex, drag, isActive }: RenderItemParams<T>) => {
    const i = getIndex() ?? 0;
    const handle = (
      <Pressable
        accessibilityRole="adjustable"
        accessibilityLabel={`Đổi thứ tự ${itemName(item, i)}`}
        accessibilityHint="Giữ rồi kéo để đổi thứ tự"
        accessibilityActions={[
          { name: 'increment', label: 'Xuống' },
          { name: 'decrement', label: 'Lên' },
        ]}
        onAccessibilityAction={(e) => {
          const to = e.nativeEvent.actionName === 'decrement' ? i - 1 : i + 1;
          onReorder(moveItem(data, i, to));
        }}
        onLongPress={drag}
        delayLongPress={200}
        disabled={isActive}
        style={{
          width: touch.parentMin,
          height: touch.parentMin,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Grip />
      </Pressable>
    );
    return (
      <View
        style={[
          { marginBottom: gap, borderRadius: radius.md, borderWidth: 2, borderColor: 'transparent' },
          // the lifted row uses the selected token, no scaling or shadow animation
          isActive && selected,
        ]}
      >
        {renderItem(item, i, handle)}
      </View>
    );
  };

  return (
    <NestableDraggableFlatList
      data={data}
      keyExtractor={keyOf}
      renderItem={render}
      onDragEnd={({ data: next }) => onReorder(next)}
      activationDistance={8}
    />
  );
}

function Grip() {
  const dots = [6, 12, 18].flatMap((y) => [9, 15].map((x) => ({ x, y })));
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      {dots.map((d) => (
        <Circle key={`${d.x}-${d.y}`} cx={d.x} cy={d.y} r={1.8} fill={colors.muted} />
      ))}
    </Svg>
  );
}
