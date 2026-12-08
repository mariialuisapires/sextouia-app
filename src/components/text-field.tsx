import { useState, type Ref } from 'react';
import { Text, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { makeStyles, useTheme } from '@/contexts/theme';
import { fonts, radiusInput } from '@/constants/theme';

type Props = TextInputProps & {
  label: string;
  error?: string;
  ref?: Ref<TextInputInstance>;
};

/** Label acima (13, cinza) e campo de 54 de altura em sf2; com foco, borda clara. */
export function TextField({ label, error, style, onFocus, onBlur, ref, multiline, ...props }: Props) {
  const styles = useStyles();
  const { theme, scheme } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        ref={ref}
        placeholderTextColor={theme.mut}
        selectionColor={theme.acTx}
        cursorColor={theme.acTx}
        keyboardAppearance={scheme}
        multiline={multiline}
        {...props}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          multiline && styles.multiline,
          focused && styles.inputFocused,
          !!error && styles.inputError,
          style,
        ]}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  wrap: { gap: 8 },
  label: { fontSize: 13, fontFamily: fonts.semibold, color: t.mut },
  input: {
    minHeight: 54,
    paddingHorizontal: 18,
    paddingVertical: 14,
    fontSize: 15,
    fontFamily: fonts.medium,
    // Explícito de propósito: no iOS o campo nativo é reaproveitado entre telas, e sem um valor aqui
    // o texto de exemplo herdava o espaçamento negativo dos valores grandes do MoneyField (letras coladas).
    letterSpacing: 0,
    color: t.ink,
    backgroundColor: t.sf2,
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderRadius: radiusInput,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  inputFocused: { borderColor: t.ink },
  inputError: { borderColor: t.neg },
  error: { fontSize: 12, fontFamily: fonts.semibold, color: t.neg },
}));
