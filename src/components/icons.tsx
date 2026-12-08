// Ícone "+" do botão central da tab bar (traço SVG; o resto da interface usa glifos tipográficos).
import Svg, { Line } from 'react-native-svg';

type IconProps = { color: string; size?: number };

export function PlusIcon({ color, size = 26 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={color} strokeWidth={2.4} strokeLinecap="round" fill="none">
      <Line x1="12" y1="5" x2="12" y2="19" />
      <Line x1="5" y1="12" x2="19" y2="12" />
    </Svg>
  );
}
