// Card "Primeiros passos" no Início: só para contas cadastradas neste celular (flag do onboarding).
// Cada item se marca sozinho com os dados da API; as chaves do React Query são as mesmas que as outras
// telas invalidam, então o card se atualiza ao voltar de Nova transação, Importar, Nova meta ou Sugestão.
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { display, fonts, pill, theme } from '@/constants/theme';
import { useSession } from '@/contexts/session';
import { achievementKeys, getAchievements } from '@/services/achievements';
import { getGoals, goalKeys, type Goal } from '@/services/goals';
import { closeFirstSteps, getOnboardingLocal, onboardingKeys, type OnboardingLocal } from '@/services/onboarding';
import { getTransactions, transactionKeys, type Transaction, type TransactionFilter } from '@/services/transactions';
import { hasReadAnalysis } from '@/utils/achievements';

import { Card } from './card';
import { Overline } from './overline';
import { ProgressBar } from './progress-bar';

const ALL: TransactionFilter = {};

type Step = { key: string; label: string; done: boolean; href?: Href };

function buildSteps(transactions: Transaction[], goals: Goal[], analysisDone: boolean): Step[] {
  return [
    // A renda vem do cadastro (a API exige renda maior que zero): já começa marcado.
    { key: 'renda', label: 'Definir a renda semanal', done: true },
    {
      key: 'gasto',
      label: 'Registrar o primeiro gasto',
      done: transactions.some((t) => t.source === 'manual' && !t.goalId),
      href: '/transacao/nova',
    },
    {
      key: 'importar',
      label: 'Importar um extrato',
      done: transactions.some((t) => t.source === 'ofx' || t.source === 'csv'),
      href: '/importar',
    },
    { key: 'meta', label: 'Criar uma meta', done: goals.length > 0, href: '/meta/nova' },
    { key: 'analise', label: 'Ver a análise da semana', done: analysisDone, href: '/sugestao' },
  ];
}

export function FirstStepsCard() {
  const queryClient = useQueryClient();
  const { session } = useSession();
  const userId = session ? session.user.id : '';

  // Flags locais: lidas uma vez por sessão; quem muda (Ocultar, Sugestão) atualiza o cache na hora.
  const local = useQuery({
    queryKey: onboardingKeys.local(userId),
    queryFn: () => getOnboardingLocal(userId),
    enabled: userId !== '',
    staleTime: Infinity,
  });
  const active = local.data !== undefined && local.data.firstSteps === 'active';

  const transactions = useQuery({
    queryKey: transactionKeys.list(ALL),
    queryFn: () => getTransactions(ALL),
    enabled: active,
  });
  const goals = useQuery({ queryKey: goalKeys.list, queryFn: getGoals, enabled: active });
  const achievements = useQuery({ queryKey: achievementKeys.all, queryFn: getAchievements, enabled: active });

  const ready = active && transactions.data !== undefined && goals.data !== undefined;
  const analysisDone = (local.data !== undefined && local.data.analysisSeen) || hasReadAnalysis(achievements.data);
  const steps = ready ? buildSteps(transactions.data, goals.data, analysisDone) : [];
  const doneCount = steps.filter((s) => s.done).length;
  const allDone = ready && doneCount === steps.length;

  // Tudo feito: grava "closed" no celular. O cache continua "active" nesta sessão, para o parabéns
  // ficar na tela até a pessoa fechar; na próxima abertura do app o card não aparece mais.
  useEffect(() => {
    if (allDone && userId) void closeFirstSteps(userId).catch(() => {});
  }, [allDone, userId]);

  function hide() {
    void closeFirstSteps(userId).catch(() => {});
    queryClient.setQueryData<OnboardingLocal>(onboardingKeys.local(userId), (old) =>
      old ? { ...old, firstSteps: 'closed' } : old,
    );
  }

  if (!ready) return null;

  if (allDone) {
    return (
      <Card variant="hero" gap={6}>
        <Text style={styles.congratsTitle}>Parabéns! 🎉</Text>
        <Text style={styles.congratsText}>
          Você deu os primeiros passos no SextouIA. Agora é manter a semana no controle.
        </Text>
        <Pressable
          onPress={hide}
          hitSlop={8}
          style={({ pressed }) => [styles.congratsClose, pressed && styles.pressed]}
          accessibilityRole="button">
          <Text style={styles.congratsCloseText}>Fechar</Text>
        </Pressable>
      </Card>
    );
  }

  return (
    <Card gap={12}>
      <View style={styles.head}>
        <Overline color={theme.acTx}>Primeiros passos</Overline>
        <Pressable onPress={hide} hitSlop={12} accessibilityRole="button" accessibilityLabel="Ocultar primeiros passos">
          <Text style={styles.hide}>Ocultar</Text>
        </Pressable>
      </View>
      <View style={styles.countRow}>
        <Text style={styles.count}>
          {doneCount} de {steps.length}
        </Text>
        <Text style={styles.countLabel}>concluídos</Text>
      </View>
      <ProgressBar value={doneCount / steps.length} height={6} />

      <View style={styles.list}>
        {steps.map((s) => (
          <StepRow key={s.key} step={s} />
        ))}
      </View>
    </Card>
  );
}

function StepRow({ step }: { step: Step }) {
  const content = (
    <>
      <View style={[styles.check, step.done ? styles.checkDone : styles.checkTodo]}>
        {step.done ? <Text style={styles.checkMark}>✓</Text> : null}
      </View>
      <Text style={[styles.label, step.done && styles.labelDone]} numberOfLines={1}>
        {step.label}
      </Text>
      {step.done ? null : <Text style={styles.arrow}>›</Text>}
    </>
  );

  const href = step.href;
  if (step.done || !href) {
    return (
      <View style={styles.row} accessible accessibilityLabel={`${step.label}, ${step.done ? 'feito' : 'pendente'}`}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      onPress={() => router.push(href)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${step.label}, pendente`}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.7 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hide: { fontSize: 13, fontFamily: fonts.bold, color: theme.mut },
  countRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  count: display(28, 32),
  countLabel: { fontSize: 13, fontFamily: fonts.semibold, color: theme.mut },

  list: { marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingVertical: 4 },
  check: { width: 26, height: 26, borderRadius: pill, alignItems: 'center', justifyContent: 'center' },
  checkDone: { backgroundColor: theme.ac },
  checkTodo: { borderWidth: 1.5, borderColor: theme.ln },
  checkMark: { fontSize: 14, fontFamily: fonts.extrabold, color: theme.acInk },
  label: { flex: 1, fontSize: 14, fontFamily: fonts.semibold, color: theme.ink },
  labelDone: { color: theme.mut, textDecorationLine: 'line-through' },
  arrow: { fontSize: 20, color: theme.mut },

  congratsTitle: { ...display(26, 30), color: theme.heroInk },
  congratsText: { fontSize: 14, lineHeight: 20, fontFamily: fonts.medium, color: theme.heroMut },
  congratsClose: { alignSelf: 'flex-start', marginTop: 6 },
  congratsCloseText: { fontSize: 14, fontFamily: fonts.extrabold, color: theme.heroInk, textDecorationLine: 'underline' },
});
