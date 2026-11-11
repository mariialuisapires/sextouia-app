import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radiusSm } from '@/constants/theme';
import { formatFullDate, fromIsoDate, toIsoDate } from '@/utils/date';

type Props = {
  label: string;
  /** "AAAA-MM-DD" ou null (sem data). */
  value: string | null;
  onChange: (iso: string | null) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  /** Permite ficar sem data (mostra "Definir data" e "Remover"). */
  optional?: boolean;
  /** Texto de ajuda abaixo do campo. */
  hint?: string;
  error?: string;
};

/** Campo de data no estilo .form-input, com o seletor nativo do iOS/Android. */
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
    <View>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        {value === null ? (
          <Pressable
            style={[styles.input, styles.flex, !!error && styles.inputError]}
            onPress={() => (Platform.OS === 'android' ? openAndroid() : onChange(toIsoDate(initial)))}
            accessibilityRole="button">
            <Text style={styles.placeholder}>Definir data</Text>
          </Pressable>
        ) : Platform.OS === 'ios' ? (
          <View style={[styles.input, styles.flex, styles.iosBox, !!error && styles.inputError]}>
            <DateTimePicker
              value={fromIsoDate(value)}
              mode="date"
              display="compact"
              locale="pt-BR"
              minimumDate={minimumDate}
              maximumDate={maximumDate}
              accentColor={colors.primary}
              onValueChange={(_event, date) => onChange(toIsoDate(date))}
            />
          </View>
        ) : (
          <Pressable style={[styles.input, styles.flex, !!error && styles.inputError]} onPress={openAndroid} accessibilityRole="button">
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
  label: { fontSize: 12, fontFamily: fonts.semibold, color: colors.textSecondary, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  input: {
    minHeight: 50,
    justifyContent: 'center',
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radiusSm,
  },
  iosBox: { alignItems: 'flex-start', paddingHorizontal: 8 },
  inputError: { borderColor: colors.red },
  value: { fontSize: 15, fontFamily: fonts.regular, color: colors.text },
  placeholder: { fontSize: 15, fontFamily: fonts.regular, color: colors.textMuted },
  clear: { fontSize: 13, fontFamily: fonts.semibold, color: colors.red },
  hint: { fontSize: 12, fontFamily: fonts.regular, color: colors.textMuted, marginTop: 6 },
  error: { fontSize: 12, fontFamily: fonts.medium, color: colors.red, marginTop: 6 },
});
