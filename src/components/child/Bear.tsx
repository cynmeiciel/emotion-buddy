/**
 * The bear, drawn in src/lib/iconArt.ts (static poses: idle, hello, praise). Static art is also the
 * motion_level 'off' look; a Lottie animation can replace it later behind the same props.
 */
import { SvgXml } from 'react-native-svg';
import { bearSvg, type BearPose } from '@/lib/iconArt';

export function Bear({ size = 120, pose = 'idle' }: { size?: number; pose?: BearPose }) {
  return (
    <SvgXml xml={bearSvg(pose)} width={(size * 128) / 120} height={size} accessibilityLabel="Gấu" />
  );
}
