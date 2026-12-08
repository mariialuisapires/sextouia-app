import type { Ref } from 'react';
import { Text, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { makeStyles, useTheme } from '@/contexts/theme';
import { display, fonts } from '@/constants/theme';

type Props = Omit<TextInputProps, 'style'> & {
  label?: string;
  /** Tamanho do valor em Space Grotesk: 40 (Cadastro), 48 (Renda), 56 (Nova transação). */
  size?: number;
  align?: 'left' | 'center';
  error?: string;
  ref?: Ref<TextInputInstance>;
  /** Texto antes do valor (padrão "R$"; receita usa "+ R$"). */
  prefix?: string;
  /** Cor do prefixo e do valor (ex.: verde nas receitas). Sem ela: "R$" cinza e valor na cor do texto. */
  color?: string;
};

/** Valor em destaque: "R$" em cinza + número grande, sem borda (vai dentro de um card ou solto no topo). */
export function MoneyField({ label, size = 48, align = 'left', error, ref, placeholder = '0,00', prefix = 'R$', color, ...props }: Props) {
  const styles = useStyles();
  const { theme, scheme } = useTheme();
  const centered = align === 'center';

  return (
    <View style={[styles.wrap, centered && styles.centered]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.row, centered && styles.rowCentered]}>
        <Text style={[display(Math.round(size / 2)), styles.currency, color ? { color } : null]}>{prefix}</Text>
        <TextInput
          ref={ref}
          keyboardType="decimal-pad"
          keyboardAppearance={scheme}
          placeholder={placeholder}
          placeholderTextColor={theme.placeholder}
          selectionColor={theme.acTx}
          cursorColor={theme.acTx}
          {...props}
          style={[display(size), styles.input, color ? { color } : null, centered ? { width: size * 4 } : styles.flex]}
        />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  wrap: { gap: 6 },
  centered: { alignItems: 'center' },
  label: { fontSize: 13, fontFamily: fonts.semibold, color: t.mut },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowCentered: { justifyContent: 'center' },
  currency: { color: t.mut },
  input: { padding: 0, margin: 0, color: t.ink },
  flex: { flex: 1, minWidth: 0 },
  error: { fontSize: 12, fontFamily: fonts.semibold, color: t.neg },
}));
