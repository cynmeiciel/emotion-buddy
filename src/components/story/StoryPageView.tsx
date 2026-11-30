// StoryPage (04 §6): one page = large icon + 1–2 sentences. Used by C5 and by P9 "Xem như bé",
// so the parent previews exactly what the child will see.
import { Text, View } from 'react-native';
import type { FontScale, StoryPage } from '@shared/types.ts';
import { AppIcon } from '@/components/AppIcon';
import { childType, colors, space } from '@/theme/tokens';

export function StoryPageView({
  page,
  fontScale,
  iconSize = 200,
}: {
  page: Pick<StoryPage, 'text' | 'icon_key'>;
  fontScale: FontScale;
  iconSize?: number;
}) {
  return (
    <View style={{ alignItems: 'center', gap: space.lg }}>
      <AppIcon iconKey={page.icon_key} size={iconSize} />
      <Text style={[childType('childBody', fontScale), { color: colors.ink, textAlign: 'center' }]}>
        {page.text}
      </Text>
    </View>
  );
}
