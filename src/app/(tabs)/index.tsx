import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { GoalItem } from '@/components/goal-item';
import { TransactionItem } from '@/components/transaction-item';
import { colors, fonts, radius } from '@/constants/theme';
import { useSession } from '@/contexts/session';
import { useLightStatusBar } from '@/hooks/use-light-status-bar';
import { getErrorMessage } from '@/services/api';
import { budgetKeys, getCurrentBudget, type Budget } from '@/services/budgets';
import { getGoals, goalKeys } from '@/services/goals';
import { getCurrentSuggestion, suggestionKeys } from '@/services/suggestions';
import { achievementKeys, getAchievements } from '@/services/achievements';
import { getTransactions, transactionKeys } from '@/services/transactions';
import { formatWeekRange } from '@/utils/date';
import { formatMoney } from '@/utils/money';

const RECENT_FILTER = { limit: 3 };
const percent = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

export default function Dashboard() {
  const { session } = useSession();
  const insets = useSafeAreaInsets();
  useLightStatusBar();

  const budget = useQuery({ queryKey: budgetKeys.current, queryFn: getCurrentBudget });
  const recent = useQuery({
    queryKey: transactionKeys.list(RECENT_FILTER),
    queryFn: () => getTransactions(RECENT_FILTER),
  });

  const goals = useQuery({ queryKey: goalKeys.list, queryFn: getGoals });
  const suggestion = useQuery({ queryKey: suggestionKeys.current, queryFn: getCurrentSuggestion });
  // Consultar as conquistas também avalia as regras: "newlyUnlocked" traz o que acabou de ser desbloqueado.
  const achievements = useQuery({ queryKey: achievementKeys.all, queryFn: getAchievements });
  const [dismissed, setDismissed] = useState<string[]>([]);

  // As abas ficam montadas: ao voltar para o Início (ex.: depois de concluir uma meta), reavalia as conquistas.
  const queryClient = useQueryClient();
  useFocusEffect(
    useCallback(() => {
      void queryClient.invalidateQueries({ queryKey: achievementKeys.all });
    }, [queryClient]),
  );
  const newAchievements = (achievements.data ? achievements.data.newlyUnlocked : []).filter((t) => !dismissed.includes(t));
  const activeGoals = goals.data?.filter((g) => g.status === 'active').slice(0, 2) ?? [];

  const firstName = session?.user.name.split(' ')[0] ?? '';
  const refreshing = budget.isRefetching || recent.isRefetching || goals.isRefetching;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            void budget.refetch();
            void recent.refetch();
            void goals.refetch();
            void suggestion.refetch();
            void achievements.refetch();
          }}
          tintColor={colors.surface}
        />
      }>
      {/* .header.hero */}
      <View style={[styles.hero, { paddingTop: insets.top + 8 }]}>
        <Text style={styles.greeting}>Olá, {firstName} 👋</Text>
        <Text style={styles.week}>
          {budget.data ? `Semana ${formatWeekRange(budget.data.weekStart, budget.data.weekEnd)}` : 'Sua semana'}
        </Text>
      </View>

      {newAchievements.length > 0 ? (
        <Pressable
          onPress={() => {
            setDismissed((d) => [...d, ...newAchievements]);
            router.push('/conquistas');
          }}
          style={styles.achievementBanner}
          accessibilityRole="button">
          <Text style={styles.achievementEmoji}>🏆</Text>
          <View style={styles.achievementInfo}>
            <Text style={styles.achievementTitle}>
              {newAchievements.length === 1 ? 'Nova conquista!' : `${newAchievements.length} novas conquistas!`}
            </Text>
            <Text style={styles.achievementText} numberOfLines={1}>
              {newAchievements.join(' · ')}
            </Text>
          </View>
          <Text style={styles.achievementArrow}>›</Text>
        </Pressable>
      ) : null}

      {budget.isPending ? (
        <ActivityIndicator style={styles.loading} color={colors.primary} />
      ) : budget.isError ? (
        <View style={[styles.card, styles.errorCard]}>
          <Text style={styles.errorText}>{getErrorMessage(budget.error)}</Text>
          <Button title="Tentar de novo" variant="secondary" onPress={() => void budget.refetch()} />
        </View>
      ) : (
        <BudgetCard budget={budget.data} />
      )}

      {/* .actions */}
      <View style={styles.actions}>
        <QuickAction emoji="💳" label="Adicionar" background={colors.greenBg} onPress={() => router.push('/transacao/nova')} />
        <QuickAction emoji="📄" label="Importar" background={colors.primaryLight} onPress={() => router.push('/importar')} />
        <QuickAction emoji="🤖" label="Dica IA" background={colors.purpleBg} onPress={() => router.push('/sugestao')} />
        <QuickAction emoji="🎯" label="Metas" background={colors.orangeBg} onPress={() => router.navigate('/metas')} />
      </View>

      {/* .suggestion do protótipo: abre a análise completa */}
      <Pressable
        onPress={() => router.push('/sugestao')}
        style={({ pressed }) => [pressed && styles.pressed]}
        accessibilityRole="button">
        <LinearGradient
          colors={[colors.purpleBg, colors.primaryLight]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.suggestion}>
          <View style={styles.suggestionTag}>
            <Text style={styles.suggestionTagText}>✨ Sugestão da IA</Text>
          </View>
          {suggestion.data ? (
            <>
              <Text style={styles.suggestionTitle}>{suggestion.data.headline.title}</Text>
              <Text style={styles.suggestionText}>{suggestion.data.headline.text} Toque para ver as dicas.</Text>
            </>
          ) : (
            <>
              <Text style={styles.suggestionTitle}>Peça a análise da sua semana</Text>
              <Text style={styles.suggestionText}>A IA olha seus gastos e sugere onde dá para economizar até domingo.</Text>
            </>
          )}
        </LinearGradient>
      </Pressable>

      <View style={styles.sectionTitle}>
        <Text style={styles.sectionHeading}>Transações recentes</Text>
        <Text style={styles.sectionLink} onPress={() => router.navigate('/transacoes')}>
          Ver todas →
        </Text>
      </View>
      <View style={styles.card}>
        {recent.isPending ? (
          <ActivityIndicator color={colors.primary} style={styles.cardLoading} />
        ) : recent.isError ? (
          <Text style={styles.errorText}>{getErrorMessage(recent.error)}</Text>
        ) : recent.data.length === 0 ? (
          <Text style={styles.empty}>Suas transações vão aparecer aqui.</Text>
        ) : (
          recent.data.map((t, i) => (
            <TransactionItem
              key={t.id}
              transaction={t}
              isLast={i === recent.data.length - 1}
              onPress={() => router.push({ pathname: '/transacao/nova', params: { id: t.id } })}
            />
          ))
        )}
      </View>

      <View style={[styles.sectionTitle, styles.sectionSpacing]}>
        <Text style={styles.sectionHeading}>Metas ativas</Text>
        <Text style={styles.sectionLink} onPress={() => router.navigate('/metas')}>
          Ver todas →
        </Text>
      </View>
      <View style={styles.card}>
        {goals.isPending ? (
          <ActivityIndicator color={colors.primary} style={styles.cardLoading} />
        ) : goals.isError ? (
          <Text style={styles.errorText}>{getErrorMessage(goals.error)}</Text>
        ) : activeGoals.length === 0 ? (
          <Text style={styles.empty} onPress={() => router.push('/meta/nova')}>
            Nenhuma meta ativa. <Text style={styles.sectionLink}>Criar meta →</Text>
          </Text>
        ) : (
          activeGoals.map((g, i) => (
            <GoalItem
              key={g.id}
              goal={g}
              index={i}
              isLast={i === activeGoals.length - 1}
              onPress={() => router.push({ pathname: '/meta/[id]', params: { id: g.id } })}
            />
          ))
        )}
      </View>
    </ScrollView>
  );
}

/** .budget-card do protótipo. */
function BudgetCard({ budget }: { budget: Budget }) {
  const over = budget.available < 0;
  const fill = Math.min(Math.max(budget.percentSpent, 0), 100);

  return (
    <LinearGradient
      colors={[colors.primary, colors.primaryDark]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.budgetCard}>
      <Text style={styles.budgetLabel}>{over ? 'Acima do orçamento' : 'Saldo disponível'}</Text>
      <Text style={styles.budgetAmount}>{formatMoney(budget.available)}</Text>
      <Text style={styles.budgetSub}>de {formatMoney(budget.totalBudget)} planejados</Text>
      <View style={styles.budgetBar}>
        <View style={[styles.budgetBarFill, { width: `${fill}%` }, over && styles.budgetBarOver]} />
      </View>
      <View style={styles.budgetRow}>
        <Text style={styles.budgetRowText}>Gasto: {formatMoney(budget.totalSpent)}</Text>
        <Text style={styles.budgetRowText}>{percent.format(budget.percentSpent)}%</Text>
      </View>
    </LinearGradient>
  );
}

function QuickAction({ emoji, label, background, onPress }: { emoji: string; label: string; background: string; onPress: () => void }) {
  return (
    <Pressable style={({ pressed }) => [styles.action, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button">
      <View style={[styles.actionIcon, { backgroundColor: background }]}>
        <Text style={styles.actionEmoji}>{emoji}</Text>
      </View>
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 24 },
  loading: { marginVertical: 40 },
  pressed: { opacity: 0.6 },

  hero: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  greeting: { fontSize: 13, fontFamily: fonts.regular, color: colors.surface, opacity: 0.7 },
  week: { fontSize: 24, fontFamily: fonts.extrabold, color: colors.surface, lineHeight: 29, marginTop: 2 },

  budgetCard: { borderRadius: 20, padding: 20, marginTop: 12, marginHorizontal: 20, marginBottom: 16 },
  budgetLabel: { fontSize: 12, fontFamily: fonts.medium, color: colors.surface, opacity: 0.7 },
  budgetAmount: { fontSize: 32, fontFamily: fonts.extrabold, color: colors.surface, marginTop: 2, marginBottom: 4 },
  budgetSub: { fontSize: 13, fontFamily: fonts.regular, color: colors.surface, opacity: 0.8 },
  budgetBar: { height: 8, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 4, marginTop: 12, overflow: 'hidden' },
  budgetBarFill: { height: '100%', backgroundColor: colors.surface, borderRadius: 4 },
  budgetBarOver: { backgroundColor: colors.yellow },
  budgetRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  budgetRowText: { fontSize: 12, fontFamily: fonts.regular, color: colors.surface, opacity: 0.8 },

  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginBottom: 16 },
  action: { flex: 1, alignItems: 'center', gap: 6 },
  actionIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  actionEmoji: { fontSize: 22 },
  actionLabel: { fontSize: 10, fontFamily: fonts.medium, color: colors.textSecondary, textAlign: 'center' },

  achievementBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
    marginHorizontal: 20,
    padding: 14,
    borderRadius: radius,
    backgroundColor: colors.orangeBg,
    borderWidth: 1,
    borderColor: colors.orange,
  },
  achievementEmoji: { fontSize: 28 },
  achievementInfo: { flex: 1, minWidth: 0 },
  achievementTitle: { fontSize: 14, fontFamily: fonts.bold, color: colors.text },
  achievementText: { fontSize: 12, fontFamily: fonts.regular, color: colors.textSecondary },
  achievementArrow: { fontSize: 20, color: colors.orange },
  suggestion: { borderRadius: radius, padding: 16, marginHorizontal: 20, marginBottom: 16 },
  suggestionTag: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(139,92,246,0.15)',
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderRadius: 20,
    marginBottom: 8,
  },
  suggestionTagText: { fontSize: 10, fontFamily: fonts.bold, color: colors.purple },
  suggestionTitle: { fontSize: 14, fontFamily: fonts.bold, color: colors.text, marginBottom: 4 },
  suggestionText: { fontSize: 12, fontFamily: fonts.regular, color: colors.textSecondary, lineHeight: 18 },

  sectionTitle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  sectionSpacing: { marginTop: 4 },
  cardLoading: { paddingVertical: 16 },
  sectionHeading: { fontSize: 15, fontFamily: fonts.bold, color: colors.text },
  sectionLink: { fontSize: 12, fontFamily: fonts.semibold, color: colors.primary },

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
  errorCard: { gap: 12, paddingVertical: 16 },
  empty: { fontSize: 13, fontFamily: fonts.regular, color: colors.textMuted, textAlign: 'center', paddingVertical: 16 },
  errorText: { fontSize: 13, fontFamily: fonts.medium, color: colors.red, textAlign: 'center', paddingVertical: 8 },
});
