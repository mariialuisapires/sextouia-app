import type { PropsWithChildren } from 'react';
import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

import { fonts, theme } from '@/constants/theme';

type Props = PropsWithChildren<{ color?: string; style?: StyleProp<TextStyle> }>;

/** Rótulo de seção em caixa alta (ATIVAS, CONCLUÍDAS, INSIGHT PRINCIPAL…). */
export function Overline({ color = theme.mut, style, children }: Props) {
  return (
    <Text style={[styles.text, { color }, style]} accessibilityRole="header">
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 11, fontFamily: fonts.extrabold, letterSpacing: 1.3, textTransform: 'uppercase' },
});
