// C7 — Góc bình tĩnh (US-13, FR-43) · GĐ3
// TODO: Two choices: Thở cùng gấu (breath_seconds rhythm; motion 'off' → static bar), Bong bóng. Bottom: background sound button (if calm_sound) + Xong.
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
