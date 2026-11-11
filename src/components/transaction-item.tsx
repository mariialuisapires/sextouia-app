import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import type { Transaction } from '@/services/transactions';
import { categoryBackground, categoryEmoji } from '@/utils/category-icons';
import { formatRelativeDay } from '@/utils/date';
import { formatMoney } from '@/utils/money';

type Props = {
  transaction: Transaction;
  isLast?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
};

/** Linha .txn do protótipo: ícone, descrição, categoria, valor e data. */
export function TransactionItem({ transaction: t, isLast = false, onPress, onLongPress }: Props) {
  const isIncome = t.type === 'income';

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.row, !isLast && styles.divider, pressed && styles.pressed]}>
      <View style={[styles.icon, { backgroundColor: categoryBackground(t.category?.color) }]}>
        <Text style={styles.emoji}>{categoryEmoji(t.category?.icon)}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {t.description}
        </Text>
        <Text style={[styles.category, !t.category && styles.uncategorized]}>
          {t.category?.name ?? 'Sem categoria'}
        </Text>
      </View>
      <View style={styles.amount}>
        <Text style={[styles.value, { color: isIncome ? colors.green : colors.red }]}>
          {isIncome ? '+' : '-'} {formatMoney(t.amount)}
        </Text>
        <Text style={styles.date}>{formatRelativeDay(t.date)}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  pressed: { opacity: 0.6 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 18 },
  info: { flex: 1, minWidth: 0 },
  name: { fontSize: 14, fontFamily: fonts.semibold, color: colors.text },
  category: { fontSize: 11, fontFamily: fonts.regular, color: colors.textMuted, marginTop: 1 },
  uncategorized: { color: colors.orange, fontFamily: fonts.medium },
  amount: { alignItems: 'flex-end' },
  value: { fontSize: 14, fontFamily: fonts.bold },
  date: { fontSize: 10, fontFamily: fonts.regular, color: colors.textMuted, marginTop: 1 },
});
