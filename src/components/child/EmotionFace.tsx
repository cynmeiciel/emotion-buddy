// Face for the C8 game (04 §2 C8): primary line drawing on a neutral fill — never the emotion
// color, so the color does not give the answer away. Original drawing, no third-party asset.
import Svg, { Circle, Path } from 'react-native-svg';
import type { EmotionKey } from '@/lib/feelings';
import { colors } from '@/theme/tokens';

const FEATURES: Record<EmotionKey, { brows: string[]; mouth: string; eyes?: number }> = {
  happy: { brows: ['M34 40 q8 -5 16 0', 'M70 40 q8 -5 16 0'], mouth: 'M38 76 q22 22 44 0' },
  sad: {
    brows: ['M34 42 l16 -6', 'M70 36 l16 6'],
    mouth: 'M40 88 q20 -16 40 0',
  },
  angry: {
    brows: ['M34 36 l16 8', 'M70 44 l16 -8'],
    mouth: 'M42 84 h36',
  },
  scared: {
    brows: ['M34 38 q8 -8 16 -2', 'M70 36 q8 -6 16 2'],
    mouth: 'M50 82 a10 12 0 1 0 20 0 a10 12 0 1 0 -20 0',
    eyes: 7,
  },
};

export function EmotionFace({ emotion, size = 200 }: { emotion: EmotionKey; size?: number }) {
  const f = FEATURES[emotion];
  const eye = f.eyes ?? 5;
  return (
    // the label is the question, not the answer
    <Svg width={size} height={size} viewBox="0 0 120 120" accessibilityLabel="Khuôn mặt một bạn">
      <Circle
        cx={60}
        cy={60}
        r={54}
        fill={colors.surface}
        stroke={colors.primary}
        strokeWidth={3}
      />
      {f.brows.map((d) => (
        <Path
          key={d}
          d={d}
          stroke={colors.primary}
          strokeWidth={3}
          strokeLinecap="round"
          fill="none"
        />
      ))}
      <Circle cx={42} cy={54} r={eye} fill={colors.primary} />
      <Circle cx={78} cy={54} r={eye} fill={colors.primary} />
      <Path
        d={f.mouth}
        stroke={colors.primary}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
