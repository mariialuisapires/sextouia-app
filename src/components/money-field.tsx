import type { Ref } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { display, fonts, theme } from '@/constants/theme';

type Props = Omit<TextInputProps, 'style'> & {
  label?: string;
  /** Tamanho do valor em Space Grotesk: 40 (Cadastro), 48 (Renda), 56 (Nova transação). */
  size?: number;
  align?: 'left' | 'center';
  error?: string;
  ref?: Ref<TextInputInstance>;
};

/** Valor em destaque: "R$" em cinza + número grande, sem borda (vai dentro de um card ou solto no topo). */
export function MoneyField({ label, size = 48, align = 'left', error, ref, placeholder = '0,00', ...props }: Props) {
  const centered = align === 'center';

  return (
    <View style={[styles.wrap, centered && styles.centered]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.row, centered && styles.rowCentered]}>
        <Text style={[display(Math.round(size / 2)), styles.currency]}>R$</Text>
        <TextInput
          ref={ref}
          keyboardType="decimal-pad"
          keyboardAppearance="dark"
          placeholder={placeholder}
          placeholderTextColor="rgba(157,156,166,0.45)"
          selectionColor={theme.ac}
          cursorColor={theme.ac}
          {...props}
          style={[display(size), styles.input, centered ? { width: size * 4 } : styles.flex]}
        />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  centered: { alignItems: 'center' },
  label: { fontSize: 13, fontFamily: fonts.semibold, color: theme.mut },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowCentered: { justifyContent: 'center' },
  currency: { color: theme.mut },
  input: { padding: 0, margin: 0 },
  flex: { flex: 1, minWidth: 0 },
  error: { fontSize: 12, fontFamily: fonts.semibold, color: theme.neg },
});
