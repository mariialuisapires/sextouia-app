import { useEffect } from 'react';
import { Pressable } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { makeStyles, useTheme } from '@/contexts/theme';
import { pill } from '@/constants/theme';

type Props = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel: string;
  disabled?: boolean;
};

const TRAVEL = 52 - 26 - 6; // largura − bolinha − padding dos dois lados

/** Chave liga/desliga 52×32: desligada em sf2, ligada em verde-limão. */
export function Toggle({ value, onValueChange, accessibilityLabel, disabled = false }: Props) {
  const styles = useStyles();
  const { theme } = useTheme();
  const x = useSharedValue(value ? TRAVEL : 0);

  useEffect(() => {
    x.set(withTiming(value ? TRAVEL : 0, { duration: 160 }));
  }, [value, x]);

  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      hitSlop={6}
      style={[styles.track, { backgroundColor: value ? theme.ac : theme.sf2 }, disabled && styles.disabled]}>
      <Animated.View style={[styles.knob, knob]} />
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  track: { width: 52, height: 32, borderRadius: pill, padding: 3, justifyContent: 'center' },
  knob: {
    width: 26,
    height: 26,
    borderRadius: pill,
    backgroundColor: t.knob,
    shadowColor: t.shadow,
    shadowOpacity: 0.25,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  disabled: { opacity: 0.5 },
}));
