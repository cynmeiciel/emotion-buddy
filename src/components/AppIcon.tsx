/**
 * Renders a catalog icon by key. Placeholder glyphs (emoji) until the licensed icon set is chosen —
 * swap the implementation here (e.g. require(`assets/icons/${key}.png`)), keys stay the same.
 */
import { Text, View } from 'react-native';
import { getIcon } from '@shared/icons.ts';
import { colors, radius } from '@/theme/tokens';

export function AppIcon({
  iconKey,
  size = 72,
  framed = true,
}: {
  iconKey: string;
  size?: number;
  framed?: boolean;
}) {
  const icon = getIcon(iconKey);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={icon.vi}
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: framed ? radius.lg : 0,
        backgroundColor: framed ? colors.surface : 'transparent',
        borderWidth: framed ? 2 : 0,
        borderColor: colors.line,
      }}
    >
      <Text style={{ fontSize: size * 0.55, lineHeight: size * 0.7 }} allowFontScaling={false}>
        {icon.glyph}
      </Text>
    </View>
  );
}
