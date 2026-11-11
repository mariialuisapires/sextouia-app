// Detalhe da meta e aportes (o protótipo não tem esta tela; segue o mesmo visual das outras).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/back-header';
import { Button } from '@/components/button';
import { KeyboardScreen } from '@/components/keyboard-screen';
import { TextField } from '@/components/text-field';
import { colors, fonts, radius } from '@/constants/theme';
import { getErrorMessage } from '@/services/api';
import { budgetKeys } from '@/services/budgets';
import { deleteGoal, depositToGoal, getGoal, goalKeys, type Goal } from '@/services/goals';
import { transactionKeys } from '@/services/transactions';
import { formatFullDate } from '@/utils/date';
import { formatMoney, parseMoney } from '@/utils/money';

export default function MetaDetalhe() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const goal = useQuery({ queryKey: goalKeys.detail(id), queryFn: () => getGoal(id) });

  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  const deposit = useMutation({
    mutationFn: (value: number) => depositToGoal(id, value),
    onSuccess: (updated) => {
      queryClient.setQueryData(goalKeys.detail(id), updated);
      // O aporte vira uma despesa na semana: relemos metas, orçamento e transações.
      void queryClient.invalidateQueries({ queryKey: goalKeys.all });
      void queryClient.invalidateQueries({ queryKey: budgetKeys.all });
      void queryClient.invalidateQueries({ queryKey: transactionKeys.all });
      setAmount('');
      if (updated.status === 'completed') {
        Alert.alert('Meta concluída! 🎉', `Você juntou ${formatMoney(updated.targetAmount)} para "${updated.title}".`);
      }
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
          <ActivityIndicator style={styles.loading} color={colors.primary} />
        )}
      </View>
    );
  }

  const g = goal.data;
  const active = g.status === 'active';

  return (
    <View style={styles.screen}>
      <BackHeader title="Meta" fallbackHref="/metas" />
      <KeyboardScreen contentStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.hero}>
          <Text style={styles.heroEmoji}>{g.emoji}</Text>
          <Text style={styles.title}>{g.title}</Text>
          {g.description ? <Text style={styles.description}>{g.description}</Text> : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.amounts}>
            <Text style={styles.current}>{formatMoney(g.currentAmount)}</Text> de {formatMoney(g.targetAmount)}
          </Text>
          <View style={styles.bar}>
            <View style={[styles.barFill, { width: `${Math.min(g.percent, 100)}%` }, !active && styles.barDone]} />
          </View>
          <View style={styles.row}>
            <Text style={styles.small}>{Math.floor(g.percent)}% guardado</Text>
            {active ? <Text style={styles.small}>Faltam {formatMoney(g.remaining)}</Text> : null}
          </View>
          {active ? <SavingPlanHint goal={g} /> : null}
          {g.status === 'completed' && g.completedAt ? (
            <Text style={styles.doneText}>Meta concluída em {formatFullDate(g.completedAt.slice(0, 10))} 🎉</Text>
          ) : null}
        </View>

        {active ? (
          <View style={styles.depositBox}>
            <TextField
              label="Quanto você quer guardar agora? (R$)"
              value={amount}
              onChangeText={setAmount}
              placeholder="50,00"
              keyboardType="decimal-pad"
              style={styles.depositInput}
              error={error ?? undefined}
            />
            <Button title="Guardar dinheiro 💰" onPress={handleDeposit} loading={deposit.isPending} />
            <Text style={styles.small}>O valor guardado é descontado do saldo desta semana.</Text>
          </View>
        ) : null}

        {g.status !== 'cancelled' ? (
          <Button
            title="Editar meta"
            variant="secondary"
            onPress={() => router.push({ pathname: '/meta/nova', params: { id: g.id } })}
          />
        ) : null}
        <Button title="Apagar meta" variant="danger" onPress={() => confirmDelete(g)} loading={remove.isPending} />
      </KeyboardScreen>
    </View>
  );
}

/** Quanto guardar por semana até o prazo (calculado pela API com as semanas de segunda a domingo). */
function SavingPlanHint({ goal }: { goal: Goal }) {
  if (goal.deadline === null) return null;
  const deadline = formatFullDate(goal.deadline);

  if (goal.deadlinePassed) {
    return (
      <View style={[styles.hint, styles.hintLate]}>
        <Text style={styles.hintText}>
          ⏰ O prazo terminou em {deadline}. Edite a meta para definir uma nova data.
        </Text>
      </View>
    );
  }
  if (goal.weeklyAmount === null || goal.weeksLeft === null) return null;

  return (
    <View style={styles.hint}>
      <Text style={styles.hintText}>
        {goal.weeksLeft === 1 ? (
          <>
            📅 O prazo é nesta semana (até {deadline}): guarde{' '}
            <Text style={styles.hintStrong}>{formatMoney(goal.weeklyAmount)}</Text> para concluir.
          </>
        ) : (
          <>
            📅 Para chegar até {deadline}, guarde <Text style={styles.hintStrong}>{formatMoney(goal.weeklyAmount)}</Text>{' '}
            por semana ({goal.weeksLeft} semanas, contando esta).
          </>
        )}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hint: { backgroundColor: colors.primaryLight, borderRadius: 10, padding: 12, marginTop: 4 },
  hintLate: { backgroundColor: colors.orangeBg },
  hintText: { fontSize: 13, fontFamily: fonts.regular, color: colors.textSecondary, lineHeight: 19 },
  hintStrong: { fontFamily: fonts.bold, color: colors.primaryDark },
  screen: { flex: 1, backgroundColor: colors.background },
  loading: { marginTop: 40 },
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 16 },
  hero: { alignItems: 'center', gap: 4 },
  heroEmoji: { fontSize: 48, marginBottom: 4 },
  title: { fontSize: 20, fontFamily: fonts.extrabold, color: colors.text, textAlign: 'center' },
  description: { fontSize: 13, fontFamily: fonts.regular, color: colors.textSecondary, textAlign: 'center' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 8,
  },
  amounts: { fontSize: 14, fontFamily: fonts.regular, color: colors.textSecondary },
  current: { fontSize: 22, fontFamily: fonts.extrabold, color: colors.primaryDark },
  bar: { height: 8, backgroundColor: colors.border, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 4 },
  barDone: { backgroundColor: colors.green },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  small: { fontSize: 12, fontFamily: fonts.regular, color: colors.textMuted },
  doneText: { fontSize: 13, fontFamily: fonts.bold, color: colors.green },
  depositBox: { gap: 12 },
  depositInput: { fontSize: 20, fontFamily: fonts.bold },
  error: { fontSize: 13, fontFamily: fonts.medium, color: colors.red, textAlign: 'center', margin: 20 },
});
