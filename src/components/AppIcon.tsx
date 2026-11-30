/**
 * Renders a catalog icon by key with the drawn SVG from src/lib/iconArt.ts (every catalog key has
 * one); the emoji glyph is only a fallback. Keys never change — they are stored in the database.
 */
import { Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { getIcon } from '@shared/icons.ts';
import { iconSvg } from '@/lib/iconArt';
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
  const svg = iconSvg(icon.key);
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
      {svg ? (
        <SvgXml xml={svg} width={size * 0.82} height={size * 0.82} />
      ) : (
        <Text style={{ fontSize: size * 0.55, lineHeight: size * 0.7 }} allowFontScaling={false}>
          {icon.glyph}
        </Text>
      )}
    </View>
  );
}
