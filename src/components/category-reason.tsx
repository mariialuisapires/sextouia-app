import { Text, View } from 'react-native';

import { makeStyles, useTheme } from '@/contexts/theme';
import { Badge } from '@/components/badge';
import { Overline } from '@/components/overline';
import { fonts, radiusInput, type Theme } from '@/constants/theme';
import type { CategorySource } from '@/services/imports';

type ThemeColor = Exclude<keyof Theme, 'statusBar'>;
export type RowSource = CategorySource | 'pending';

// Cores como chaves do tema: o selo acompanha o tema claro/escuro.
export const SOURCE_BADGE: Record<RowSource, { label: string; color: ThemeColor; background: ThemeColor }> = {
  ai: { label: 'IA', color: 'ai', background: 'aiBg' },
  rules: { label: 'REGRA', color: 'mut', background: 'sf2' },
  manual: { label: 'VOCÊ', color: 'acTx', background: 'sf2' },
  pending: { label: 'PENDENTE', color: 'warn', background: 'warnBg' },
};

type Props = {
  /** Quem escolheu a categoria (null = ninguém ainda ou não se sabe). */
  source: RowSource | null;
  /** Em que a IA ou a regra se baseou (vem do banco). */
  reason: string | null;
  /** Descrição completa, como veio no extrato. */
  statement: string;
};

/** "Por que essa categoria?" (selo + motivo) e o texto do extrato inteiro, sem cortar. */
export function CategoryReason({ source, reason, statement }: Props) {
  const styles = useStyles();
  const { theme } = useTheme();
  const automatic = (source === 'ai' || source === 'rules') && reason;
  const badge = source ? SOURCE_BADGE[source] : null;

  return (
    <View style={styles.box}>
      {automatic && badge ? (
        <View style={styles.block}>
          <View style={styles.head}>
            <Overline>Por que essa categoria?</Overline>
            <Badge label={badge.label} color={theme[badge.color]} background={theme[badge.background]} />
          </View>
          <Text style={styles.reason}>{reason}</Text>
        </View>
      ) : source === 'manual' ? (
        <Text style={styles.reason}>Você escolheu esta categoria.</Text>
      ) : null}
      <View style={styles.block}>
        <Overline>No extrato</Overline>
        <Text style={styles.statement} selectable>
          {statement}
        </Text>
      </View>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  box: { backgroundColor: t.sf2, borderRadius: radiusInput, padding: 14, gap: 12 },
  block: { gap: 6 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  reason: { fontSize: 14, lineHeight: 20, fontFamily: fonts.semibold, color: t.ink },
  statement: { fontSize: 13, lineHeight: 19, fontFamily: fonts.medium, color: t.mut },
}));
