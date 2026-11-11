import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ScreenHeader } from '@/components/screen-header';
import { TransactionItem } from '@/components/transaction-item';
import { colors, fonts, radius } from '@/constants/theme';
import { getErrorMessage } from '@/services/api';
import { budgetKeys } from '@/services/budgets';
import { goalKeys } from '@/services/goals';
import {
  deleteTransaction,
  getTransactions,
  transactionKeys,
  type Transaction,
  type TransactionFilter,
} from '@/services/transactions';
import { addDays, formatWeekRange, todayIso, weekStartOf } from '@/utils/date';

type Chip = 'all' | 'expense' | 'income' | 'uncategorized';

const CHIPS: { key: Chip; label: string }[] = [
  { key: 'all', label: 'Todas' },
  { key: 'expense', label: 'Despesas' },
  { key: 'income', label: 'Receitas' },
  { key: 'uncategorized', label: 'Não categoriz.' },
];

type Params = { semana?: string; filtro?: string };

export default function Transacoes() {
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<Params>();
  const currentWeek = weekStartOf(todayIso());

  // A lista mostra uma semana (segunda a domingo), como no protótipo; dá para voltar às anteriores.
  const [week, setWeek] = useState(params.semana ?? currentWeek);
  const [chip, setChip] = useState<Chip>(params.filtro === 'uncategorized' ? 'uncategorized' : 'all');

  // Chegar nesta aba com ?semana=... ou ?filtro=... (ex.: depois de importar um extrato) troca a semana/filtro.
  // Ajuste de estado durante a renderização, no padrão recomendado pelo React (sem useEffect).
  const [lastParams, setLastParams] = useState<Params>({ semana: params.semana, filtro: params.filtro });
  if (params.semana !== lastParams.semana || params.filtro !== lastParams.filtro) {
    setLastParams({ semana: params.semana, filtro: params.filtro });
    if (params.semana) {
      setWeek(params.semana);
      setChip('all');
    }
    if (params.filtro === 'uncategorized') setChip('uncategorized');
  }

  // "Não categoriz." é uma lista do que falta revisar: mostra todas as semanas.
  const allWeeks = chip === 'uncategorized';
  const weekEnd = addDays(week, 6);

  const filter: TransactionFilter = {
    from: allWeeks ? undefined : week,
    to: allWeeks ? undefined : weekEnd,
    type: chip === 'expense' || chip === 'income' ? chip : undefined,
    uncategorized: allWeeks ? true : undefined,
  };
  const list = useQuery({ queryKey: transactionKeys.list(filter), queryFn: () => getTransactions(filter) });

  const remove = useMutation({
    mutationFn: deleteTransaction,
    onSuccess: () => {
      // O trigger do banco já desfez o gasto; relemos o orçamento e as listas.
      void queryClient.invalidateQueries({ queryKey: transactionKeys.all });
      void queryClient.invalidateQueries({ queryKey: budgetKeys.all });
      void queryClient.invalidateQueries({ queryKey: goalKeys.all }); // excluir um aporte desfaz o valor na meta
    },
    onError: (e) => Alert.alert('Não foi possível excluir', getErrorMessage(e)),
  });

  function confirmDelete(t: Transaction) {
    const message = t.goalId
      ? `"${t.description}" é um aporte em meta. Excluir desfaz o aporte: o valor sai da meta e volta para o saldo da semana.`
      : `Excluir "${t.description}"?`;
    Alert.alert('Excluir transação', message, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => remove.mutate(t.id) },
    ]);
  }

  const isCurrentWeek = week === currentWeek;
  const weekLabel = allWeeks
    ? 'Todas as semanas'
    : `${isCurrentWeek ? 'Esta semana' : 'Semana'} · ${formatWeekRange(week, weekEnd)}`;

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Transações" />

      <View style={styles.weekRow}>
        <WeekArrow label="‹" hint="Semana anterior" disabled={allWeeks} onPress={() => setWeek(addDays(week, -7))} />
        <Text style={styles.weekLabel}>{weekLabel}</Text>
        <WeekArrow
          label="›"
          hint="Próxima semana"
          disabled={allWeeks || week >= currentWeek}
          onPress={() => setWeek(addDays(week, 7))}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipsScroll}>
        {CHIPS.map((c) => {
          const active = c.key === chip;
          return (
            <Pressable
              key={c.key}
              onPress={() => setChip(c.key)}
              style={[styles.chip, active && styles.chipActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{c.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={list.isRefetching} onRefresh={() => void list.refetch()} tintColor={colors.primary} />
        }>
        {list.isError ? (
          <Text style={styles.errorText}>{getErrorMessage(list.error)}</Text>
        ) : !list.data ? (
          <ActivityIndicator style={styles.loading} color={colors.primary} />
        ) : list.data.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.empty}>{emptyText(chip)}</Text>
          </View>
        ) : (
          <>
            <View style={styles.card}>
              {list.data.map((t, i) => (
                <TransactionItem
                  key={t.id}
                  transaction={t}
                  isLast={i === list.data.length - 1}
                  onPress={() => router.push({ pathname: '/transacao/nova', params: { id: t.id } })}
                  onLongPress={() => confirmDelete(t)}
                />
              ))}
            </View>
            {allWeeks ? (
              <Text style={styles.reviewLink} onPress={() => router.push('/categorizacao')}>
                🤖 Revisar e categorizar com a IA →
              </Text>
            ) : null}
            <Text style={styles.hint}>Toque para editar · toque e segure para excluir.</Text>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function WeekArrow({ label, hint, disabled, onPress }: { label: string; hint: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      style={[styles.weekArrow, disabled && styles.weekArrowDisabled]}
      accessibilityRole="button"
      accessibilityLabel={hint}>
      <Text style={styles.weekArrowText}>{label}</Text>
    </Pressable>
  );
}

function emptyText(chip: Chip) {
  switch (chip) {
    case 'expense':
      return 'Nenhuma despesa nesta semana.';
    case 'income':
      return 'Nenhuma receita nesta semana.';
    case 'uncategorized':
      return 'Nenhuma transação sem categoria. 🎉';
    default:
      return 'Nenhuma transação nesta semana.';
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: -8,
    marginBottom: 14,
  },
  weekLabel: { flex: 1, textAlign: 'center', fontSize: 13, fontFamily: fonts.semibold, color: colors.textSecondary },
  weekArrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekArrowDisabled: { opacity: 0.35 },
  weekArrowText: { fontSize: 18, lineHeight: 20, fontFamily: fonts.bold, color: colors.primary },
  chipsScroll: { flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: 20, marginBottom: 14 },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 12, fontFamily: fonts.semibold, color: colors.textSecondary },
  chipTextActive: { color: colors.surface },
  content: { paddingBottom: 24 },
  loading: { marginTop: 40 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 4,
    marginHorizontal: 20,
    marginBottom: 12,
  },
  empty: { fontSize: 13, fontFamily: fonts.regular, color: colors.textMuted, textAlign: 'center', paddingVertical: 20 },
  hint: { fontSize: 11, fontFamily: fonts.regular, color: colors.textMuted, textAlign: 'center' },
  reviewLink: { fontSize: 13, fontFamily: fonts.semibold, color: colors.purple, textAlign: 'center', marginBottom: 10 },
  errorText: { fontSize: 13, fontFamily: fonts.medium, color: colors.red, textAlign: 'center', margin: 20 },
});
