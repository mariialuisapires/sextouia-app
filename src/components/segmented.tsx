import { Pressable, Text, View } from 'react-native';

import { makeStyles } from '@/contexts/theme';
import { fonts, pill } from '@/constants/theme';

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

/** Escolha entre poucas opções (ex.: Despesa / Receita): trilho sf2, opção ativa clara. */
export function Segmented<T extends string>({ options, value, onChange }: Props<T>) {
  const styles = useStyles();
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

const useStyles = makeStyles((t) => ({
  track: { flexDirection: 'row', backgroundColor: t.sf2, borderRadius: pill, padding: 4 },
  option: { flex: 1, height: 44, borderRadius: pill, alignItems: 'center', justifyContent: 'center' },
  active: { backgroundColor: t.ink },
  text: { fontSize: 14, fontFamily: fonts.bold, color: t.mut },
  activeText: { color: t.bg },
}));
