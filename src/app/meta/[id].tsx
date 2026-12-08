// Detalhe da meta e aportes (tela 11).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles, useTheme } from '@/contexts/theme';
import { BackHeader } from '@/components/back-header';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { KeyboardScreen } from '@/components/keyboard-screen';
import { MoneyField } from '@/components/money-field';
import { ProgressBar } from '@/components/progress-bar';
import { display, fonts } from '@/constants/theme';
import { useToast } from '@/contexts/toast';
import { getErrorMessage } from '@/services/api';
import { budgetKeys } from '@/services/budgets';
import { deleteGoal, depositToGoal, getGoal, goalKeys, type Goal } from '@/services/goals';
import { transactionKeys } from '@/services/transactions';
import { formatFullDate } from '@/utils/date';
import { formatMoney, parseMoney } from '@/utils/money';

export default function MetaDetalhe() {
  const styles = useStyles();
  const { theme } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const { show } = useToast();
  const goal = useQuery({ queryKey: goalKeys.detail(id), queryFn: () => getGoal(id) });

  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  const deposit = useMutation({
    mutationFn: (value: number) => depositToGoal(id, value),
    onSuccess: (updated, value) => {
      queryClient.setQueryData(goalKeys.detail(id), updated);
      // O aporte vira uma despesa na semana: relemos metas, orçamento e transações.
      void queryClient.invalidateQueries({ queryKey: goalKeys.all });
      void queryClient.invalidateQueries({ queryKey: budgetKeys.all });
      void queryClient.invalidateQueries({ queryKey: transactionKeys.all });
      setAmount('');
      show(updated.status === 'completed' ? 'Meta concluída! 🎉' : `${formatMoney(value)} guardados na meta`);
    },
    onError: (e) => setError(getErrorMessage(e)),
  });

  const remove = useMutation({
    mutationFn: (keepTransactions: boolean) => deleteGoal(id, keepTransactions),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: goalKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: goalKeys.all });
      void queryClient.invalidateQueries({ queryKey: budgetKeys.all });
      void queryClient.invalidateQueries({ queryKey: transactionKeys.all });
      if (router.canGoBack()) router.back();
      else router.replace('/metas');
      show('Meta apagada');
    },
    onError: (e) => Alert.alert('Não foi possível apagar', getErrorMessage(e)),
  });

  function confirmDelete(g: Goal) {
    if (g.currentAmount <= 0) {
      Alert.alert('Apagar meta', `Apagar a meta "${g.title}"?`, [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Apagar', style: 'destructive', onPress: () => remove.mutate(false) },
      ]);
      return;
    }

    // Os aportes viraram despesas nas semanas em que foram feitos: a pessoa decide o que fazer com eles.
    Alert.alert(
      'Apagar meta',
      `Você já guardou ${formatMoney(g.currentAmount)} em "${g.title}".\n\n` +
        'Devolver ao saldo: apaga os lançamentos dos aportes e o valor volta para o saldo das semanas.\n\n' +
        'Manter como gasto: os lançamentos continuam como despesas comuns.',
      [
        { text: 'Devolver ao saldo', style: 'destructive', onPress: () => remove.mutate(false) },
        { text: 'Manter como gasto', onPress: () => remove.mutate(true) },
        { text: 'Cancelar', style: 'cancel' },
      ],
    );
  }

  function handleDeposit() {
    const value = parseMoney(amount);
    if (!(value > 0)) {
      setError('Informe um valor maior que zero (ex.: 50,00).');
      return;
    }
    setError(null);
    deposit.mutate(value);
  }

  if (!goal.data) {
    return (
      <View style={styles.screen}>
        <BackHeader title="Meta" fallbackHref="/metas" />
        {goal.isError ? (
          <Text style={styles.error}>{getErrorMessage(goal.error)}</Text>
        ) : (
          <ActivityIndicator style={styles.loading} color={theme.ink} />
        )}
      </View>
    );
  }

  const g = goal.data;
  const active = g.status === 'active';

  return (
    <View style={styles.screen}>
      <BackHeader title="Meta" fallbackHref="/metas" />
      <KeyboardScreen contentStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
        <Card variant="hero" gap={6}>
          <View style={styles.heroHead}>
            <View style={styles.heroTile}>
              <Text style={styles.heroEmoji}>{g.emoji}</Text>
            </View>
            <View style={styles.flex}>
              <Text style={styles.heroTitle} numberOfLines={2} accessibilityRole="header">
                {g.title}
              </Text>
              {g.description ? (
                <Text style={styles.heroMuted} numberOfLines={2}>
                  {g.description}
                </Text>
              ) : null}
            </View>
          </View>
          <Text style={styles.heroValue} numberOfLines={1} adjustsFontSizeToFit>
            {formatMoney(g.currentAmount)}
          </Text>
          <Text style={styles.heroMuted}>de {formatMoney(g.targetAmount)}</Text>
          <ProgressBar
            value={g.percent / 100}
            height={12}
            color={theme.heroBar}
            track={theme.heroTrack}
            style={styles.heroBar}
          />
          <View style={styles.row}>
            <Text style={styles.heroFoot}>{Math.floor(g.percent)}% guardado</Text>
            {active ? (
              <Text style={styles.heroFoot}>Faltam {formatMoney(g.remaining)}</Text>
            ) : g.status === 'completed' && g.completedAt ? (
              <Text style={styles.heroFoot}>Concluída em {formatFullDate(g.completedAt.slice(0, 10))} 🎉</Text>
            ) : null}
          </View>
        </Card>

        {active ? <SavingPlan goal={g} /> : null}

        {active ? (
          <View style={styles.depositBox}>
            <Card>
              <MoneyField
                label="Quanto você quer guardar agora? (R$)"
                size={40}
                value={amount}
                onChangeText={setAmount}
                placeholder="50,00"
                error={error ?? undefined}
              />
            </Card>
            <Button title="Guardar dinheiro" onPress={handleDeposit} loading={deposit.isPending} />
            <Text style={styles.note}>O valor guardado sai do saldo desta semana e vira um lançamento em Investimentos.</Text>
          </View>
        ) : null}

        <View style={styles.actions}>
          {g.status !== 'cancelled' ? (
            <Button
              title="Editar meta"
              variant="secondary"
              compact
              style={styles.flex}
              onPress={() => router.push({ pathname: '/meta/nova', params: { id: g.id } })}
            />
          ) : null}
          <Button
            title="Apagar meta"
            variant="danger"
            compact
            style={styles.flex}
            onPress={() => confirmDelete(g)}
            loading={remove.isPending}
          />
        </View>
      </KeyboardScreen>
    </View>
  );
}

/** Quanto guardar por semana até o prazo (calculado pela API com as semanas de segunda a domingo). */
function SavingPlan({ goal }: { goal: Goal }) {
  const styles = useStyles();
  if (goal.deadline === null) {
    return (
      <Card>
        <Text style={styles.planText}>Defina uma data para ver quanto guardar por semana.</Text>
      </Card>
    );
  }
  const deadline = formatFullDate(goal.deadline);

  if (goal.deadlinePassed) {
    return (
      <Card variant="warn">
        <Text style={styles.planLate}>O prazo terminou em {deadline}. Edite a meta para definir uma nova data.</Text>
      </Card>
    );
  }
  if (goal.weeklyAmount === null || goal.weeksLeft === null) return null;

  const thisWeek = goal.weeksLeft === 1;
  return (
    <Card gap={4}>
      <Text style={styles.planText}>
        {thisWeek ? `O prazo é nesta semana (até ${deadline}): guarde` : `Para chegar até ${deadline}, guarde`}
      </Text>
      <Text style={styles.planValue}>
        {formatMoney(goal.weeklyAmount)}
        {thisWeek ? '' : ' por semana'}
      </Text>
      <Text style={styles.planText}>
        {thisWeek ? 'para concluir.' : `(${goal.weeksLeft} semanas, contando esta).`}
      </Text>
    </Card>
  );
}

const useStyles = makeStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  loading: { marginTop: 40 },
  content: { paddingHorizontal: 20, paddingTop: 4, gap: 16 },
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },

  heroHead: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 10 },
  heroTile: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: t.heroTrack,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroEmoji: { fontSize: 26 },
  heroTitle: { ...display(26, 30), color: t.heroInk },
  heroMuted: { fontSize: 13, fontFamily: fonts.medium, color: t.heroMut },
  heroValue: { ...display(48, 54), color: t.heroInk },
  heroBar: { marginTop: 10, marginBottom: 4 },
  heroFoot: { fontSize: 12, fontFamily: fonts.semibold, color: t.heroMut },

  planText: { fontSize: 14, lineHeight: 20, fontFamily: fonts.medium, color: t.mut },
  planValue: { ...display(30, 36), color: t.acTx },
  planLate: { fontSize: 14, lineHeight: 20, fontFamily: fonts.semibold, color: t.warn },

  depositBox: { gap: 12 },
  note: { fontSize: 12, lineHeight: 17, fontFamily: fonts.medium, color: t.mut, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 10 },
  error: { fontSize: 13, fontFamily: fonts.semibold, color: t.neg, textAlign: 'center', margin: 20 },
}));
