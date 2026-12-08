import { useEffect } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { makeStyles, useTheme } from '@/contexts/theme';
import { pill } from '@/constants/theme';

type Props = {
  /** De 0 a 1 (valores fora disso são cortados). */
  value: number;
  height?: number;
  color?: string;
  track?: string;
  style?: StyleProp<ViewStyle>;
};

/** Barra de progresso em pílula; a largura anima em 300 ms ao mudar. */
export function ProgressBar({ value, height = 8, color, track, style }: Props) {
  const styles = useStyles();
  const { theme } = useTheme();
  const pct = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0)) * 100;
  const width = useSharedValue(0);

  useEffect(() => {
    width.set(withTiming(pct, { duration: 300, easing: Easing.out(Easing.cubic) }));
  }, [pct, width]);

  const fill = useAnimatedStyle(() => ({ width: `${width.get()}%` }));

  return (
    <View
      style={[styles.track, { height, backgroundColor: track ?? theme.sf2 }, style]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}>
      <Animated.View style={[styles.fill, { backgroundColor: color ?? theme.ac }, fill]} />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  track: { width: '100%', borderRadius: pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: pill },
}));
