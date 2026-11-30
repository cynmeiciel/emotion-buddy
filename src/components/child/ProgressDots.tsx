import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '@/theme/tokens';

/** Done dots carry a ✓ (A4: never color alone); current dot is outlined; no numbers. */
export function ProgressDots({
  total,
  current,
  done,
}: {
  total: number;
  current: number;
  done: (i: number) => boolean;
}) {
  return (
    <View
      accessible
      accessibilityLabel={`Bước ${Math.min(current + 1, total)} trên ${total}`}
      style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}
    >
      {Array.from({ length: total }, (_, i) =>
        done(i) ? (
          <View
            key={i}
            style={{
              width: 22,
              height: 22,
              borderRadius: 11,
              backgroundColor: colors.done,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Svg
              width={14}
              height={14}
              viewBox="0 0 24 24"
              fill="none"
              stroke={colors.white}
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <Path d="M5 12.5l4.5 4.5L19 7.5" />
            </Svg>
          </View>
        ) : (
          <View
            key={i}
            style={{
              width: 18,
              height: 18,
              borderRadius: 9,
              borderWidth: 2,
              borderColor: i === current ? colors.primary : colors.line,
              backgroundColor: i === current ? colors.primarySoft : colors.surface,
            }}
          />
        ),
      )}
    </View>
  );
}
