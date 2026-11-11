import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { GoalItem } from '@/components/goal-item';
import { ScreenHeader } from '@/components/screen-header';
import { colors, fonts, radius } from '@/constants/theme';
import { getErrorMessage } from '@/services/api';
import { getGoals, goalKeys, type Goal } from '@/services/goals';

export default function Metas() {
  const goals = useQuery({ queryKey: goalKeys.list, queryFn: getGoals });

  const active = goals.data?.filter((g) => g.status === 'active') ?? [];
  const completed = goals.data?.filter((g) => g.status === 'completed') ?? [];

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Metas" subtitle="Acompanhe seus objetivos" />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={goals.isRefetching} onRefresh={() => void goals.refetch()} tintColor={colors.primary} />
        }>
        {goals.isPending ? (
          <ActivityIndicator style={styles.loading} color={colors.primary} />
        ) : goals.isError ? (
          <Text style={styles.errorText}>{getErrorMessage(goals.error)}</Text>
        ) : (
          <>
            <Text style={styles.sectionHeading}>Ativas</Text>
            {active.length === 0 ? (
              <View style={[styles.card, styles.emptyCard]}>
                <Text style={styles.emptyEmoji}>🎯</Text>
                <Text style={styles.emptyTitle}>Nenhuma meta ativa</Text>
                <Text style={styles.emptyText}>Crie uma meta e guarde um pouquinho toda semana.</Text>
              </View>
            ) : (
              <GoalList goals={active} />
            )}

            {completed.length > 0 ? (
              <>
                <Text style={styles.sectionHeading}>Concluídas 🎉</Text>
                <GoalList goals={completed} />
              </>
            ) : null}
          </>
        )}

        <Button title="+ Criar nova meta" onPress={() => router.push('/meta/nova')} style={styles.create} />
      </ScrollView>
    </View>
  );
}

function GoalList({ goals }: { goals: Goal[] }) {
  return (
    <View style={styles.card}>
      {goals.map((g, i) => (
        <GoalItem
          key={g.id}
          goal={g}
          index={i}
          isLast={i === goals.length - 1}
          onPress={() => router.push({ pathname: '/meta/[id]', params: { id: g.id } })}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 24 },
  loading: { marginTop: 40 },
  sectionHeading: { fontSize: 15, fontFamily: fonts.bold, color: colors.text, paddingHorizontal: 20, marginBottom: 10 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    marginHorizontal: 20,
    marginBottom: 16,
  },
  emptyCard: { alignItems: 'center', paddingVertical: 24, gap: 6 },
  emptyEmoji: { fontSize: 36 },
  emptyTitle: { fontSize: 15, fontFamily: fonts.bold, color: colors.text },
  emptyText: { fontSize: 13, fontFamily: fonts.regular, color: colors.textSecondary, textAlign: 'center' },
  create: { marginHorizontal: 20, marginTop: 8 },
  errorText: { fontSize: 13, fontFamily: fonts.medium, color: colors.red, textAlign: 'center', margin: 20 },
});
