import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { makeStyles, useTheme } from '@/contexts/theme';
import { EmptyState } from '@/components/empty-state';
import { GoalCard } from '@/components/goal-card';
import { Overline } from '@/components/overline';
import { ScreenHeader } from '@/components/screen-header';
import { useTabBarSpace } from '@/components/tab-bar';
import { fonts, radius } from '@/constants/theme';
import { getErrorMessage } from '@/services/api';
import { getGoals, goalKeys, type Goal } from '@/services/goals';

export default function Metas() {
  const styles = useStyles();
  const { theme } = useTheme();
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
                <EmptyState
                  emoji="🎯"
                  title="Nenhuma meta ativa"
                  text="Crie uma meta e guarde um pouquinho toda semana."
                  primary={{ title: 'Criar meta', onPress: () => router.push('/meta/nova') }}
                />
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

        {/* Sem meta ativa, o botão já está no estado vazio. */}
        {active.length > 0 ? (
          <Pressable
            onPress={() => router.push('/meta/nova')}
            style={({ pressed }) => [styles.create, pressed && styles.pressed]}
            accessibilityRole="button">
            <Text style={styles.createText}>+ Criar nova meta</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
}

function GoalList({ goals }: { goals: Goal[] }) {
  const styles = useStyles();
  return (
    <View style={styles.list}>
      {goals.map((g) => (
        <GoalCard key={g.id} goal={g} onPress={() => router.push({ pathname: '/meta/[id]', params: { id: g.id } })} />
      ))}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  content: { paddingHorizontal: 20, gap: 22 },
  loading: { marginTop: 40 },
  section: { gap: 12 },
  list: { gap: 12 },
  create: {
    minHeight: 58,
    borderRadius: radius,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: t.mut,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  createText: { fontSize: 15, fontFamily: fonts.bold, color: t.ink },
  errorText: { fontSize: 13, fontFamily: fonts.semibold, color: t.neg, textAlign: 'center', margin: 20 },
}));
