import { useState, type Ref } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { fonts, radiusInput, theme } from '@/constants/theme';

type Props = TextInputProps & {
  label: string;
  error?: string;
  ref?: Ref<TextInputInstance>;
};

/** Label acima (13, cinza) e campo de 54 de altura em sf2; com foco, borda clara. */
export function TextField({ label, error, style, onFocus, onBlur, ref, multiline, ...props }: Props) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        ref={ref}
        placeholderTextColor={theme.mut}
        selectionColor={theme.ac}
        cursorColor={theme.ac}
        keyboardAppearance="dark"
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

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  label: { fontSize: 13, fontFamily: fonts.semibold, color: theme.mut },
  input: {
    minHeight: 54,
    paddingHorizontal: 18,
    paddingVertical: 14,
    fontSize: 15,
    fontFamily: fonts.medium,
    color: theme.ink,
    backgroundColor: theme.sf2,
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderRadius: radiusInput,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  inputFocused: { borderColor: theme.ink },
  inputError: { borderColor: theme.neg },
  error: { fontSize: 12, fontFamily: fonts.semibold, color: theme.neg },
});
