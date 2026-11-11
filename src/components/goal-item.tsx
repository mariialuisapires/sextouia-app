import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import type { Goal } from '@/services/goals';
import { formatMonthYear } from '@/utils/date';
import { formatMoneyCompact } from '@/utils/money';

// No protótipo cada meta ativa tem uma cor de barra.
const BAR_COLORS = [colors.primary, colors.orange, colors.green, colors.purple, colors.pink];

type Props = {
  goal: Goal;
  index: number;
  isLast?: boolean;
  onPress?: () => void;
};

/** Linha .goal do protótipo: emoji, nome, valores, barra de progresso e porcentagem. */
export function GoalItem({ goal, index, isLast = false, onPress }: Props) {
  const done = goal.status === 'completed';
  const barColor = done ? colors.green : BAR_COLORS[index % BAR_COLORS.length];

  let meta = `${formatMoneyCompact(goal.currentAmount)} / ${formatMoneyCompact(goal.targetAmount)}`;
  if (done && goal.completedAt) meta += ` · Concluída em ${formatMonthYear(goal.completedAt)}`;
  else if (goal.deadline) meta += ` · até ${formatMonthYear(goal.deadline)}`;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, !isLast && styles.divider, done && styles.done, pressed && styles.pressed]}
      accessibilityRole="button">
      <View style={styles.emojiBox}>
        <Text style={styles.emoji}>{goal.emoji}</Text>
      </View>
      <View style={styles.info}>
        <Text style={[styles.name, done && styles.nameDone]} numberOfLines={1}>
          {goal.title}
        </Text>
        <Text style={styles.meta}>{meta}</Text>
        <View style={styles.bar}>
          <View style={[styles.barFill, { width: `${Math.min(goal.percent, 100)}%`, backgroundColor: barColor }]} />
        </View>
      </View>
      <Text style={[styles.pct, done && styles.pctDone]}>{done ? '✓' : `${Math.floor(goal.percent)}%`}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  done: { opacity: 0.6 },
  pressed: { opacity: 0.5 },
  emojiBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 28 },
  info: { flex: 1 },
  name: { fontSize: 14, fontFamily: fonts.semibold, color: colors.text },
  nameDone: { textDecorationLine: 'line-through' },
  meta: { fontSize: 11, fontFamily: fonts.regular, color: colors.textMuted, marginTop: 1 },
  bar: { height: 6, backgroundColor: colors.border, borderRadius: 3, marginTop: 6, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3 },
  pct: { fontSize: 13, fontFamily: fonts.bold, color: colors.primary },
  pctDone: { color: colors.green },
});
