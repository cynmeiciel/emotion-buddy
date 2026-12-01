// Hold-and-drag reordering for parent screens (US-02 "kéo thả đổi thứ tự"). The only file that
// imports the drag library, so it can be swapped here.
//
// Library: react-native-reorderable-list. The report (Bảng 59) named react-native-draggable-flatlist,
// but on a real phone (Android 16, gesture-handler 3, Reanimated 4) that one threw during render and
// pushed rows off screen; reorderable-list is maintained and uses the Gesture API that
// gesture-handler 3 still supports.
//
// Use inside <SortableScroll> so the rest of the screen scrolls together with the list. Each row gets
// a drag handle: long-press it to drag; TalkBack users get "Lên"/"Xuống" actions on the same handle.
import { useCallback, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import {
  NestedReorderableList,
  reorderItems,
  ScrollViewContainer,
  useIsActive,
  useReorderableDrag,
  type ReorderableListReorderEvent,
} from 'react-native-reorderable-list';
import Svg, { Circle } from 'react-native-svg';
import { moveItem } from '@/lib/order';
import { colors, radius, selected, touch } from '@/theme/tokens';

export const SortableScroll = ScrollViewContainer;

// no scaling or fading while dragging; the lifted row is shown with the selected token instead
const STILL = { opacity: 1, transform: [] };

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
  const handleReorder = useCallback(
    ({ from, to }: ReorderableListReorderEvent) => onReorder(reorderItems(data, from, to)),
    [data, onReorder],
  );
  return (
    <NestedReorderableList
      data={data}
      keyExtractor={keyOf}
      onReorder={handleReorder}
      cellAnimations={STILL}
      shouldUpdateActiveItem
      // the outer SortableScroll scrolls; the nested list itself must not (VirtualizedList warning)
      scrollEnabled={false}
      renderItem={({ item, index }) => (
        <Row
          gap={gap}
          label={`Đổi thứ tự ${itemName(item, index)}`}
          onMove={(delta) => onReorder(moveItem(data, index, index + delta))}
          render={(handle) => renderItem(item, index, handle)}
        />
      )}
    />
  );
}

/** A list cell: hooks of the library only work inside the item component. */
function Row({
  gap,
  label,
  onMove,
  render,
}: {
  gap: number;
  label: string;
  /** -1 = up, +1 = down (TalkBack actions) */
  onMove: (delta: -1 | 1) => void;
  render: (handle: ReactNode) => ReactNode;
}) {
  const drag = useReorderableDrag();
  const active = useIsActive();
  const handle = (
    <Pressable
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityHint="Giữ rồi kéo để đổi thứ tự"
      accessibilityActions={[
        { name: 'increment', label: 'Xuống' },
        { name: 'decrement', label: 'Lên' },
      ]}
      onAccessibilityAction={(e) => onMove(e.nativeEvent.actionName === 'decrement' ? -1 : 1)}
      onLongPress={drag}
      delayLongPress={200}
      disabled={active}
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
        active && selected,
      ]}
    >
      {render(handle)}
    </View>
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
