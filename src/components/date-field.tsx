import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, radiusInput, theme } from '@/constants/theme';
import { formatFullDate, fromIsoDate, toIsoDate } from '@/utils/date';

type Props = {
  label: string;
  /** "AAAA-MM-DD" ou null (sem data). */
  value: string | null;
  onChange: (iso: string | null) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  /** Permite ficar sem data (mostra "Definir data" tracejado e "Remover"). */
  optional?: boolean;
  /** Texto de ajuda abaixo do campo. */
  hint?: string;
  error?: string;
};

/** Campo de data no estilo do TextField, com o seletor nativo do iOS/Android (tema escuro). */
export function DateField({ label, value, onChange, minimumDate, maximumDate, optional = false, hint, error }: Props) {
  const initial = value ? fromIsoDate(value) : (minimumDate ?? new Date());

  function openAndroid() {
    DateTimePickerAndroid.open({
      value: initial,
      mode: 'date',
      minimumDate,
      maximumDate,
      onValueChange: (_event, date) => onChange(toIsoDate(date)),
    });
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        {value === null ? (
          <Pressable
            style={({ pressed }) => [styles.input, styles.flex, styles.empty, !!error && styles.inputError, pressed && styles.pressed]}
            onPress={() => (Platform.OS === 'android' ? openAndroid() : onChange(toIsoDate(initial)))}
            accessibilityRole="button">
            <Text style={styles.emptyText}>Definir data</Text>
          </Pressable>
        ) : Platform.OS === 'ios' ? (
          <View style={[styles.input, styles.flex, styles.iosBox, !!error && styles.inputError]}>
            <DateTimePicker
              value={fromIsoDate(value)}
              mode="date"
              display="compact"
              locale="pt-BR"
              themeVariant="dark"
              minimumDate={minimumDate}
              maximumDate={maximumDate}
              accentColor={theme.ac}
              onValueChange={(_event, date) => onChange(toIsoDate(date))}
            />
          </View>
        ) : (
          <Pressable
            style={({ pressed }) => [styles.input, styles.flex, !!error && styles.inputError, pressed && styles.pressed]}
            onPress={openAndroid}
            accessibilityRole="button">
            <Text style={styles.value}>{formatFullDate(value)}</Text>
          </Pressable>
        )}

        {optional && value !== null ? (
          <Pressable onPress={() => onChange(null)} hitSlop={8} accessibilityRole="button">
            <Text style={styles.clear}>Remover</Text>
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  label: { fontSize: 13, fontFamily: fonts.semibold, color: theme.mut },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  input: {
    minHeight: 54,
    justifyContent: 'center',
    paddingHorizontal: 18,
    backgroundColor: theme.sf2,
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderRadius: radiusInput,
  },
  empty: { backgroundColor: 'transparent', borderStyle: 'dashed', borderColor: theme.mut, alignItems: 'center' },
  emptyText: { fontSize: 15, fontFamily: fonts.semibold, color: theme.ink },
  pressed: { opacity: 0.7 },
  iosBox: { alignItems: 'flex-start', paddingHorizontal: 8 },
  inputError: { borderColor: theme.neg },
  value: { fontSize: 15, fontFamily: fonts.medium, color: theme.ink },
  clear: { fontSize: 13, fontFamily: fonts.bold, color: theme.neg },
  hint: { fontSize: 12, lineHeight: 17, fontFamily: fonts.medium, color: theme.mut },
  error: { fontSize: 12, fontFamily: fonts.semibold, color: theme.neg },
});
