import { Pressable, Text, View } from 'react-native';

import { makeStyles, useTheme } from '@/contexts/theme';
import { display, fonts } from '@/constants/theme';
import type { Transaction } from '@/services/transactions';
import { categoryBackground, categoryColor, categoryEmoji } from '@/utils/category-icons';
import { formatRelativeDay } from '@/utils/date';
import { formatMoney } from '@/utils/money';

type Props = {
  transaction: Transaction;
  /** Mantido por compatibilidade: no redesign as linhas não têm divisor. */
  isLast?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
};

/**
 * Linha de transação: ícone da categoria (44), descrição, categoria, valor e data.
 * Despesa em texto normal (vermelho fica só para erro e estouro); receita em verde, com "+".
 */
export function TransactionItem({ transaction: t, onPress, onLongPress }: Props) {
  const styles = useStyles();
  const { theme } = useTheme();
  const isIncome = t.type === 'income';

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={[styles.icon, { backgroundColor: categoryBackground(categoryColor(t.category), theme.sf2) }]}>
        {/* Sem categoria: "?" em texto laranja (o emoji ❔ é branco e some no tema claro). */}
        {t.category ? (
          <Text style={styles.emoji}>{categoryEmoji(t.category.icon)}</Text>
        ) : (
          <Text style={styles.unknown}>?</Text>
        )}
      </View>
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {t.description}
        </Text>
        <Text style={[styles.category, !t.category && styles.uncategorized]} numberOfLines={1}>
          {t.category?.name ?? 'Sem categoria'}
        </Text>
      </View>
      <View style={styles.amount}>
        <Text style={[styles.value, isIncome && styles.income]}>
          {isIncome ? '+' : '-'} {formatMoney(t.amount)}
        </Text>
        <Text style={styles.date}>{formatRelativeDay(t.date)}</Text>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  pressed: { opacity: 0.6 },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 20 },
  unknown: { ...display(20), color: t.warn },
  info: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontSize: 15, fontFamily: fonts.semibold, color: t.ink },
  category: { fontSize: 12, fontFamily: fonts.medium, color: t.mut },
  uncategorized: { color: t.warn, fontFamily: fonts.semibold },
  amount: { alignItems: 'flex-end', gap: 2 },
  value: { fontSize: 15, fontFamily: fonts.bold, color: t.ink, fontVariant: ['tabular-nums'] },
  income: { color: t.pos },
  date: { fontSize: 11, fontFamily: fonts.medium, color: t.mut },
}));
