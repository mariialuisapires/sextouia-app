import type { PropsWithChildren } from 'react';
import { Text, type StyleProp, type TextStyle } from 'react-native';

import { makeStyles, useTheme } from '@/contexts/theme';
import { fonts } from '@/constants/theme';

type Props = PropsWithChildren<{ color?: string; style?: StyleProp<TextStyle> }>;

/** Rótulo de seção em caixa alta (ATIVAS, CONCLUÍDAS, INSIGHT PRINCIPAL…). */
export function Overline({ color, style, children }: Props) {
  const styles = useStyles();
  const { theme } = useTheme();
  return (
    <Text style={[styles.text, { color: color ?? theme.mut }, style]} accessibilityRole="header">
      {children}
    </Text>
  );
}

const useStyles = makeStyles((t) => ({
  text: { fontSize: 11, fontFamily: fonts.extrabold, letterSpacing: 1.3, textTransform: 'uppercase' },
}));
