import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, pill, theme } from '@/constants/theme';

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

/** Escolha entre poucas opções (ex.: Despesa / Receita): trilho sf2, opção ativa clara. */
export function Segmented<T extends string>({ options, value, onChange }: Props<T>) {
  return (
    <View style={styles.track} accessibilityRole="radiogroup">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            style={[styles.option, active && styles.active]}>
            <Text style={[styles.text, active && styles.activeText]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', backgroundColor: theme.sf2, borderRadius: pill, padding: 4 },
  option: { flex: 1, height: 44, borderRadius: pill, alignItems: 'center', justifyContent: 'center' },
  active: { backgroundColor: theme.ink },
  text: { fontSize: 14, fontFamily: fonts.bold, color: theme.mut },
  activeText: { color: theme.bg },
});
