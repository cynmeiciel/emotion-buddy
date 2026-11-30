// C4 — Truyện của con (US-09) · GĐ2
// TODO: Grid of approved story covers (page-1 icon + title); stories with reminder_today first, highlighted border. Data: content.stories from useChildContent().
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
