// C8 — Trò chơi cảm xúc (US-14, FR-44) · GĐ3
// TODO: Match a face (primary stroke, neutral fill — no emotion color so the answer is not given away) with 4 labelled options; Tiếp enabled after the right answer; no timer, no score; Bỏ qua / Dừng.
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
