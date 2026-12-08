import { StyleSheet, Text, View } from 'react-native';

import { fonts, pill, theme } from '@/constants/theme';

type Props = {
  label: string;
  /** Cor do texto: IA = ai, REGRA = mut, VOCÊ = acTx, PENDENTE = warn… */
  color?: string;
  background?: string;
};

/** Selo pequeno em pílula (origem da categoria, status da semana). */
export function Badge({ label, color = theme.mut, background = theme.sf2 }: Props) {
  return (
    <View style={[styles.badge, { backgroundColor: background }]}>
      <Text style={[styles.text, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', paddingVertical: 3, paddingHorizontal: 9, borderRadius: pill },
  text: { fontSize: 10, fontFamily: fonts.extrabold, letterSpacing: 0.6 },
});
