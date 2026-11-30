/**
 * The bear. Static SVG (src/lib/iconArt.ts) unless the child's motion setting allows the pose to
 * animate (report Bảng 54): 'off' → always static; 'reduced' → only the short praise; 'normal' →
 * praise and hello. Animations are team-made Lottie (src/lib/bearLottie.ts), play once and end on
 * the static pose, so nothing loops or keeps moving on screen.
 */
import LottieView, { type AnimationObject } from 'lottie-react-native';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import type { MotionLevel } from '@shared/types.ts';
import { bearAnimates, bearLottie } from '@/lib/bearLottie';
import { bearSvg, type BearPose } from '@/lib/iconArt';

export function Bear({
  size = 120,
  pose = 'idle',
  motion = 'off',
}: {
  size?: number;
  pose?: BearPose;
  motion?: MotionLevel;
}) {
  const width = (size * 128) / 120;
  if (!bearAnimates(pose, motion))
    return <SvgXml xml={bearSvg(pose)} width={width} height={size} accessibilityLabel="Gấu" />;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Gấu"
      style={{ width, height: size }}
    >
      <LottieView
        source={bearLottie(pose) as AnimationObject}
        autoPlay
        loop={false}
        style={{ width, height: size }}
      />
    </View>
  );
}
