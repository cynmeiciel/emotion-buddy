// C5 — Đọc truyện (US-09, FR-21, FR-23) · GĐ2
// TODO: Bottom zone [Lùi][loa][Tiếp]; dots; questions at the end ('Câu hỏi 1 / 2'), Tiếp disabled until correct; wrong → dim option + 'Thử lại nhé', after 2 tries outline the answer; Bỏ qua / Dừng. On finish: store.enqueueStoryRead({...}).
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
