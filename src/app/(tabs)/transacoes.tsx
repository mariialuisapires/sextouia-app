import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { makeStyles, useTheme } from '@/contexts/theme';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { EmptyState } from '@/components/empty-state';
import { ScreenHeader } from '@/components/screen-header';
import { useTabBarSpace } from '@/components/tab-bar';
import { TransactionItem } from '@/components/transaction-item';
import { display, fonts, pill, radius } from '@/constants/theme';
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
import { formatMoney } from '@/utils/money';

type ChipKey = 'all' | 'expense' | 'income' | 'uncategorized';

const CHIPS: { key: ChipKey; label: string }[] = [
  { key: 'all', label: 'Todas' },
  { key: 'expense', label: 'Despesas' },
  { key: 'income', label: 'Receitas' },
  { key: 'uncategorized', label: 'Sem categoria' },
];

type Params = { semana?: string; filtro?: string };

export default function Transacoes() {
  const styles = useStyles();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const tabBarSpace = useTabBarSpace();
  const params = useLocalSearchParams<Params>();
  const currentWeek = weekStartOf(todayIso());

  // A lista mostra uma semana (segunda a domingo), como no protótipo; dá para voltar às anteriores.
  const [week, setWeek] = useState(params.semana ?? currentWeek);
  const [chip, setChip] = useState<ChipKey>(params.filtro === 'uncategorized' ? 'uncategorized' : 'all');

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

  // "Sem categoria" é uma lista do que falta revisar: mostra todas as semanas.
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
  const weekLabel = allWeeks ? 'Todas as semanas' : `${isCurrentWeek ? 'Esta semana' : 'Semana'} · ${formatWeekRange(week, weekEnd)}`;

  // Entradas e saídas da semana inteira, sem o filtro do chip (com "Todas" é a mesma consulta da lista, vem do cache).
  const weekFilter: TransactionFilter = { from: week, to: weekEnd };
  const weekTotals = useQuery({
    queryKey: transactionKeys.list(weekFilter),
    queryFn: () => getTransactions(weekFilter),
    enabled: !allWeeks,
  });
  const totals = sumByType(weekTotals.data ?? []);

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Transações" />

      <View style={styles.weekNav}>
        <WeekArrow label="‹" hint="Semana anterior" disabled={allWeeks} onPress={() => setWeek(addDays(week, -7))} />
        <Text style={styles.weekLabel} numberOfLines={1}>
          {weekLabel}
        </Text>
        <WeekArrow
          label="›"
          hint="Próxima semana"
          disabled={allWeeks || week >= currentWeek}
          onPress={() => setWeek(addDays(week, 7))}
        />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: tabBarSpace }]}
        refreshControl={
          <RefreshControl
            refreshing={list.isRefetching}
            onRefresh={() => {
              void list.refetch();
              if (!allWeeks) void weekTotals.refetch();
            }}
            tintColor={theme.ink}
          />
        }>
        {allWeeks ? null : (
          <View style={styles.summary}>
            <Card padding={16} gap={4} style={styles.flex}>
              <Text style={styles.summaryLabel}>Entradas</Text>
              <Text style={[styles.summaryValue, { color: theme.pos }]} numberOfLines={1} adjustsFontSizeToFit>
                {weekTotals.data ? formatMoney(totals.income) : '—'}
              </Text>
            </Card>
            <Card padding={16} gap={4} style={styles.flex}>
              <Text style={styles.summaryLabel}>Saídas</Text>
              <Text style={styles.summaryValue} numberOfLines={1} adjustsFontSizeToFit>
                {weekTotals.data ? formatMoney(totals.expense) : '—'}
              </Text>
            </Card>
          </View>
        )}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipsScroll}
          contentContainerStyle={styles.chips}>
          {CHIPS.map((c) => (
            <Chip key={c.key} label={c.label} selected={c.key === chip} onPress={() => setChip(c.key)} />
          ))}
        </ScrollView>

        {list.isError ? (
          <Text style={styles.errorText}>{getErrorMessage(list.error)}</Text>
        ) : !list.data ? (
          <ActivityIndicator style={styles.loading} color={theme.ink} />
        ) : list.data.length === 0 ? (
          <EmptyList chip={chip} isCurrentWeek={isCurrentWeek} onShowAll={() => setChip('all')} />
        ) : (
          <View style={styles.listCard}>
            {list.data.map((t) => (
              <TransactionItem
                key={t.id}
                transaction={t}
                onPress={() => router.push({ pathname: '/transacao/nova', params: { id: t.id } })}
                onLongPress={() => confirmDelete(t)}
              />
            ))}
          </View>
        )}

        <Button title="✦ Revisar e categorizar com a IA →" variant="ai" onPress={() => router.push('/categorizacao')} />
        {list.data && list.data.length > 0 ? (
          <Text style={styles.hint}>Toque para editar · toque e segure para excluir.</Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

function sumByType(transactions: Transaction[]) {
  let income = 0;
  let expense = 0;
  for (const t of transactions) {
    if (t.type === 'income') income += t.amount;
    else expense += t.amount;
  }
  return { income, expense };
}

function WeekArrow({ label, hint, disabled, onPress }: { label: string; hint: string; disabled: boolean; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      style={({ pressed }) => [styles.weekArrow, disabled && styles.weekArrowDisabled, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={hint}
      accessibilityState={{ disabled }}>
      <Text style={styles.weekArrowText}>{label}</Text>
    </Pressable>
  );
}

const newExpense = () => router.push('/transacao/nova');
const newIncome = () => router.push({ pathname: '/transacao/nova', params: { tipo: 'income' } });
const importStatement = () => router.push('/importar');

/** Lista vazia: frase do filtro escolhido e a ação que resolve. */
function EmptyList({ chip, isCurrentWeek, onShowAll }: { chip: ChipKey; isCurrentWeek: boolean; onShowAll: () => void }) {
  const week = isCurrentWeek ? 'nesta semana' : 'nessa semana';
  if (chip === 'uncategorized') {
    return (
      <EmptyState
        emoji="🎉"
        title="Tudo categorizado"
        text="Nenhuma transação sem categoria."
        secondary={{ title: 'Ver todas', onPress: onShowAll }}
      />
    );
  }
  if (chip === 'income') {
    return (
      <EmptyState
        emoji="💰"
        title={`Nenhuma receita ${week}`}
        text="Salário, PIX recebido, freela: registre o que entrou."
        primary={{ title: 'Registrar receita', onPress: newIncome }}
      />
    );
  }
  return (
    <EmptyState
      emoji="🧾"
      title={chip === 'expense' ? `Nenhum gasto ${week}` : `Nenhuma transação ${week}`}
      text="Anote à mão ou importe o extrato do banco (OFX ou CSV)."
      primary={{ title: 'Registrar gasto', onPress: newExpense }}
      secondary={{ title: 'Importar extrato', onPress: importStatement }}
    />
  );
}

const useStyles = makeStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  weekNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 5,
    borderRadius: pill,
    backgroundColor: t.sf,
    borderWidth: 1,
    borderColor: t.ln,
  },
  weekLabel: { flex: 1, textAlign: 'center', fontSize: 14, fontFamily: fonts.bold, color: t.ink },
  weekArrow: { width: 40, height: 40, borderRadius: pill, backgroundColor: t.sf2, alignItems: 'center', justifyContent: 'center' },
  weekArrowDisabled: { opacity: 0.35 },
  weekArrowText: { fontSize: 20, lineHeight: 22, fontFamily: fonts.bold, color: t.ink },
  content: { paddingHorizontal: 20, gap: 14 },
  summary: { flexDirection: 'row', gap: 12 },
  summaryLabel: { fontSize: 13, fontFamily: fonts.semibold, color: t.mut },
  summaryValue: { ...display(24), color: t.ink },
  chipsScroll: { flexGrow: 0, marginHorizontal: -20 },
  chips: { gap: 8, paddingHorizontal: 20 },
  loading: { marginTop: 40 },
  listCard: {
    backgroundColor: t.sf,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: t.ln,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  hint: { fontSize: 12, fontFamily: fonts.medium, color: t.mut, textAlign: 'center' },
  errorText: { fontSize: 13, fontFamily: fonts.semibold, color: t.neg, textAlign: 'center', marginVertical: 20 },
}));
