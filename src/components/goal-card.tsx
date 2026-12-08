import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ProgressBar } from '@/components/progress-bar';
import { display, fonts, pill, radius, theme } from '@/constants/theme';
import type { Goal } from '@/services/goals';
import { formatMonthYear } from '@/utils/date';
import { formatMoneyCompact } from '@/utils/money';

type Props = { goal: Goal; onPress?: () => void };

/** Card de meta da tela Metas: emoji, nome, valores, porcentagem grande e barra. Concluída: check verde. */
export function GoalCard({ goal, onPress }: Props) {
  const done = goal.status === 'completed';

  let line = `${formatMoneyCompact(goal.currentAmount)} / ${formatMoneyCompact(goal.targetAmount)}`;
  if (done && goal.completedAt) line += ` · Concluída em ${formatMonthYear(goal.completedAt)}`;
  else if (goal.deadline) line += ` · até ${formatMonthYear(goal.deadline)}`;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${goal.title}, ${done ? 'concluída' : `${Math.floor(goal.percent)}%`}`}
      style={({ pressed }) => [styles.card, done ? styles.cardDone : styles.cardActive, pressed && styles.pressed]}>
      <View style={styles.row}>
        <View style={styles.tile}>
          <Text style={styles.emoji}>{goal.emoji}</Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {goal.title}
          </Text>
          <Text style={styles.line} numberOfLines={1}>
            {line}
          </Text>
        </View>
        {done ? (
          <View style={styles.check}>
            <Text style={styles.checkText}>✓</Text>
          </View>
        ) : (
          <Text style={styles.pct}>{Math.floor(goal.percent)}%</Text>
        )}
      </View>
      {done ? null : <ProgressBar value={goal.percent / 100} height={8} />}
    </Pressable>
  );
}

/** Card compacto de meta para a grade de 2 colunas do Início. */
export function GoalTile({ goal, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${goal.title}, ${Math.floor(goal.percent)}%`}
      style={({ pressed }) => [styles.tileCard, pressed && styles.pressed]}>
      <View style={styles.tileTop}>
        <Text style={styles.tileEmoji}>{goal.emoji}</Text>
        <Text style={styles.tilePct}>{Math.floor(goal.percent)}%</Text>
      </View>
      <Text style={styles.tileName} numberOfLines={1}>
        {goal.title}
      </Text>
      <ProgressBar value={goal.percent / 100} height={6} />
      <Text style={styles.tileLine} numberOfLines={1}>
        {formatMoneyCompact(goal.currentAmount)} de {formatMoneyCompact(goal.targetAmount)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: theme.sf, borderWidth: 1, borderColor: theme.ln, borderRadius: radius },
  cardActive: { padding: 18, gap: 14 },
  cardDone: { paddingVertical: 16, paddingHorizontal: 18 },
  pressed: { opacity: 0.8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  tile: { width: 52, height: 52, borderRadius: 16, backgroundColor: theme.sf2, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 26 },
  info: { flex: 1, minWidth: 0, gap: 3 },
  name: { fontSize: 16, fontFamily: fonts.bold, color: theme.ink },
  line: { fontSize: 12, fontFamily: fonts.medium, color: theme.mut },
  pct: display(30),
  check: { width: 32, height: 32, borderRadius: pill, backgroundColor: theme.pos, alignItems: 'center', justifyContent: 'center' },
  checkText: { fontSize: 15, fontFamily: fonts.extrabold, color: theme.bg },

  tileCard: {
    flex: 1,
    backgroundColor: theme.sf,
    borderWidth: 1,
    borderColor: theme.ln,
    borderRadius: radius,
    padding: 16,
    gap: 10,
  },
  tileTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  tileEmoji: { fontSize: 26 },
  tilePct: display(24),
  tileName: { fontSize: 14, fontFamily: fonts.bold, color: theme.ink },
  tileLine: { fontSize: 11, fontFamily: fonts.medium, color: theme.mut },
});
