import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { GoalCard } from '@/components/goal-card';
import { Overline } from '@/components/overline';
import { ScreenHeader } from '@/components/screen-header';
import { useTabBarSpace } from '@/components/tab-bar';
import { fonts, radius, theme } from '@/constants/theme';
import { getErrorMessage } from '@/services/api';
import { getGoals, goalKeys, type Goal } from '@/services/goals';

export default function Metas() {
  const goals = useQuery({ queryKey: goalKeys.list, queryFn: getGoals });
  const tabBarSpace = useTabBarSpace();

  const active = goals.data?.filter((g) => g.status === 'active') ?? [];
  const completed = goals.data?.filter((g) => g.status === 'completed') ?? [];

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Metas" subtitle="Acompanhe seus objetivos" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: tabBarSpace }]}
        refreshControl={
          <RefreshControl refreshing={goals.isRefetching} onRefresh={() => void goals.refetch()} tintColor={theme.ink} />
        }>
        {goals.isPending ? (
          <ActivityIndicator style={styles.loading} color={theme.ink} />
        ) : goals.isError ? (
          <Text style={styles.errorText}>{getErrorMessage(goals.error)}</Text>
        ) : (
          <>
            <View style={styles.section}>
              <Overline>Ativas</Overline>
              {active.length === 0 ? (
                <Card gap={6} style={styles.empty}>
                  <Text style={styles.emptyEmoji}>🎯</Text>
                  <Text style={styles.emptyTitle}>Nenhuma meta ativa</Text>
                  <Text style={styles.emptyText}>Crie uma meta e guarde um pouquinho toda semana.</Text>
                </Card>
              ) : (
                <GoalList goals={active} />
              )}
            </View>

            {completed.length > 0 ? (
              <View style={styles.section}>
                <Overline>Concluídas</Overline>
                <GoalList goals={completed} />
              </View>
            ) : null}
          </>
        )}

        <Pressable
          onPress={() => router.push('/meta/nova')}
          style={({ pressed }) => [styles.create, pressed && styles.pressed]}
          accessibilityRole="button">
          <Text style={styles.createText}>+ Criar nova meta</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function GoalList({ goals }: { goals: Goal[] }) {
  return (
    <View style={styles.list}>
      {goals.map((g) => (
        <GoalCard key={g.id} goal={g} onPress={() => router.push({ pathname: '/meta/[id]', params: { id: g.id } })} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg },
  content: { paddingHorizontal: 20, gap: 22 },
  loading: { marginTop: 40 },
  section: { gap: 12 },
  list: { gap: 12 },
  empty: { alignItems: 'center', paddingVertical: 24 },
  emptyEmoji: { fontSize: 34 },
  emptyTitle: { fontSize: 16, fontFamily: fonts.bold, color: theme.ink },
  emptyText: { fontSize: 13, lineHeight: 19, fontFamily: fonts.medium, color: theme.mut, textAlign: 'center' },
  create: {
    minHeight: 58,
    borderRadius: radius,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: theme.mut,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  createText: { fontSize: 15, fontFamily: fonts.bold, color: theme.ink },
  errorText: { fontSize: 13, fontFamily: fonts.semibold, color: theme.neg, textAlign: 'center', margin: 20 },
});
