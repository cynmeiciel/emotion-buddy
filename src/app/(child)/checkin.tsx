// C6 — Con thấy thế nào (US-12, FR-32) · GĐ3
// TODO: Up to 9 tiles from child.checkin_options: 4 emotions (emo* colors), 4 body sensations (white), 'Không biết' (dashed). Line 'Chọn một hình'. Xong → store.enqueueCheckin; bear replies neutrally 'Cảm ơn con đã cho gấu biết.'
// Use ChildFrame so Home / lock / speaker / primary stay in the same place (G3).
import { Text } from 'react-native';
import { useChildContent } from '@/hooks/useChildContent';
import { ChildFrame } from '@/components/child/ChildFrame';
import { Bear } from '@/components/child/Bear';
import { childType, colors } from '@/theme/tokens';

export default function Screen() {
  const { content } = useChildContent();
  if (!content) return null;
  return (
    <ChildFrame
      child={content.child}
      primary={{ label: 'Xong', disabled: true, onPress: () => {} }}
    >
      <Bear size={140} />
      <Text
        style={[
          childType('childBody', content.child.font_scale as 1 | 2 | 3),
          { color: colors.muted, textAlign: 'center' },
        ]}
      >
        Sắp có
      </Text>
    </ChildFrame>
  );
}
