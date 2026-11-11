import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ScreenHeader } from '@/components/screen-header';
import { TransactionItem } from '@/components/transaction-item';
import { colors, fonts, radius } from '@/constants/theme';
import { getErrorMessage } from '@/services/api';
import { budgetKeys, getCurrentBudget } from '@/services/budgets';
import { goalKeys } from '@/services/goals';
import {
  deleteTransaction,
  getTransactions,
  transactionKeys,
  type Transaction,
  type TransactionFilter,
} from '@/services/transactions';
import { formatWeekRange } from '@/utils/date';

type Chip = 'all' | 'expense' | 'income' | 'uncategorized';

const CHIPS: { key: Chip; label: string }[] = [
  { key: 'all', label: 'Todas' },
  { key: 'expense', label: 'Despesas' },
  { key: 'income', label: 'Receitas' },
  { key: 'uncategorized', label: 'Não categoriz.' },
];

export default function Transacoes() {
  const queryClient = useQueryClient();
  const [chip, setChip] = useState<Chip>('all');

  // A lista mostra a semana atual (segunda a domingo), como no protótipo.
  const budget = useQuery({ queryKey: budgetKeys.current, queryFn: getCurrentBudget });

  const filter: TransactionFilter = {
    from: budget.data?.weekStart,
    to: budget.data?.weekEnd,
    type: chip === 'expense' || chip === 'income' ? chip : undefined,
    uncategorized: chip === 'uncategorized' ? true : undefined,
  };
  const list = useQuery({
    queryKey: transactionKeys.list(filter),
    queryFn: () => getTransactions(filter),
    enabled: !!budget.data,
  });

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

  const subtitle = budget.data ? `Semana ${formatWeekRange(budget.data.weekStart, budget.data.weekEnd)}` : undefined;
  const error = budget.error ?? list.error;

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Transações" subtitle={subtitle} />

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
          <RefreshControl
            refreshing={list.isRefetching || budget.isRefetching}
            onRefresh={() => {
              void budget.refetch();
              void list.refetch();
            }}
            tintColor={colors.primary}
          />
        }>
        {error ? (
          <Text style={styles.errorText}>{getErrorMessage(error)}</Text>
        ) : !list.data ? (
          <ActivityIndicator style={styles.loading} color={colors.primary} />
        ) : list.data.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.empty}>Nenhuma transação {chipEmptyText(chip)} nesta semana.</Text>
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
            <Text style={styles.hint}>Toque para editar · toque e segure para excluir.</Text>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function chipEmptyText(chip: Chip) {
  switch (chip) {
    case 'expense':
      return 'de despesa';
    case 'income':
      return 'de receita';
    case 'uncategorized':
      return 'sem categoria';
    default:
      return '';
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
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
  errorText: { fontSize: 13, fontFamily: fonts.medium, color: colors.red, textAlign: 'center', margin: 20 },
});
