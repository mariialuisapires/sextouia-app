import { Text, View } from 'react-native';

import { makeStyles, useTheme } from '@/contexts/theme';
import { fonts, pill } from '@/constants/theme';

type Props = {
  label: string;
  /** Cor do texto: IA = ai, REGRA = mut, VOCÊ = acTx, PENDENTE = warn… */
  color?: string;
  background?: string;
};

/** Selo pequeno em pílula (origem da categoria, status da semana). */
export function Badge({ label, color, background }: Props) {
  const styles = useStyles();
  const { theme } = useTheme();
  return (
    <View style={[styles.badge, { backgroundColor: background ?? theme.sf2 }]}>
      <Text style={[styles.text, { color: color ?? theme.mut }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  badge: { alignSelf: 'flex-start', paddingVertical: 3, paddingHorizontal: 9, borderRadius: pill },
  text: { fontSize: 10, fontFamily: fonts.extrabold, letterSpacing: 0.6 },
}));
