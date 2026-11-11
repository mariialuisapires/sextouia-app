// Perfil → Histórico de semanas (GET /api/budgets). Tocar numa semana abre as transações dela.
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/back-header';
import { colors, fonts, radius } from '@/constants/theme';
import { getErrorMessage } from '@/services/api';
import { budgetKeys, getBudgets, type Budget } from '@/services/budgets';
import { formatWeekRange } from '@/utils/date';
import { formatMoney } from '@/utils/money';

export default function Historico() {
  const insets = useSafeAreaInsets();
  const weeks = useQuery({ queryKey: [...budgetKeys.all, 'list'], queryFn: getBudgets });

  const closed = weeks.data ? weeks.data.filter((w) => w.status === 'closed') : [];
  const inControl = closed.filter((w) => w.totalSpent <= w.totalBudget).length;

  return (
    <View style={styles.screen}>
      <BackHeader title="Histórico de semanas" fallbackHref="/perfil" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        refreshControl={
          <RefreshControl refreshing={weeks.isRefetching} onRefresh={() => void weeks.refetch()} tintColor={colors.primary} />
        }>
        {weeks.isPending ? (
          <ActivityIndicator color={colors.primary} style={styles.loading} />
        ) : weeks.isError ? (
          <Text style={styles.error}>{getErrorMessage(weeks.error)}</Text>
        ) : (
          <>
            {closed.length > 0 ? (
              <Text style={styles.summary}>
                {inControl} de {closed.length} semana(s) encerrada(s) dentro do orçamento
              </Text>
            ) : null}
            {weeks.data.map((w) => (
              <WeekRow key={w.id} week={w} />
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function WeekRow({ week: w }: { week: Budget }) {
  const over = w.totalSpent > w.totalBudget;
  const active = w.status === 'active';
  const fill = Math.min(Math.max(w.percentSpent, 0), 100);

  return (
    <Pressable
      onPress={() => router.navigate({ pathname: '/transacoes', params: { semana: w.weekStart } })}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      accessibilityRole="button">
      <View style={styles.row}>
        <Text style={styles.week}>{formatWeekRange(w.weekStart, w.weekEnd)}</Text>
        <Text style={[styles.status, active ? styles.statusActive : over ? styles.statusOver : styles.statusOk]}>
          {active ? 'Esta semana' : over ? 'Estourou ⚠️' : 'No controle ✅'}
        </Text>
      </View>
      <View style={styles.bar}>
        <View style={[styles.barFill, { width: `${fill}%`, backgroundColor: over ? colors.red : colors.primary }]} />
      </View>
      <Text style={styles.amounts}>
        {formatMoney(w.totalSpent)} de {formatMoney(w.totalBudget)}
        {!active && !over ? `  ·  sobrou ${formatMoney(w.available)}` : ''}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 10 },
  loading: { marginTop: 40 },
  summary: { fontSize: 13, fontFamily: fonts.medium, color: colors.textSecondary, marginBottom: 4 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 8,
  },
  pressed: { opacity: 0.6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  week: { fontSize: 14, fontFamily: fonts.semibold, color: colors.text },
  status: { fontSize: 11, fontFamily: fonts.bold },
  statusActive: { color: colors.primary },
  statusOver: { color: colors.red },
  statusOk: { color: colors.green },
  bar: { height: 6, backgroundColor: colors.border, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3 },
  amounts: { fontSize: 12, fontFamily: fonts.regular, color: colors.textMuted },
  error: { fontSize: 13, fontFamily: fonts.medium, color: colors.red, textAlign: 'center', margin: 20 },
});
