/**
 * Static bear. TODO(SV1): swap for lottie-react-native animations (hello / idle / praise /
 * breatheIn / breatheOut) when the asset is ready; fall back to this when motion_level = 'off'.
 */
import Svg, { Circle, Ellipse } from 'react-native-svg';
import { colors } from '@/theme/tokens';

export function Bear({ size = 120 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" accessibilityLabel="Gấu">
      <Circle cx={30} cy={30} r={16} fill={colors.bear} />
      <Circle cx={90} cy={30} r={16} fill={colors.bear} />
      <Circle cx={60} cy={64} r={44} fill={colors.bear} />
      <Ellipse cx={60} cy={82} rx={20} ry={15} fill="#F3E1C8" />
      <Ellipse cx={60} cy={75} rx={6} ry={4.5} fill={colors.ink} />
      <Circle cx={44} cy={58} r={4.5} fill={colors.ink} />
      <Circle cx={76} cy={58} r={4.5} fill={colors.ink} />
    </Svg>
  );
}
