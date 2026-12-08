// Perfil → Histórico de semanas (tela 16, GET /api/budgets). Tocar numa semana abre as transações dela.
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles, useTheme } from '@/contexts/theme';
import { BackHeader } from '@/components/back-header';
import { Badge } from '@/components/badge';
import { Card } from '@/components/card';
import { display, fonts } from '@/constants/theme';
import { getErrorMessage } from '@/services/api';
import { budgetKeys, getBudgets, type Budget } from '@/services/budgets';
import { formatWeekRange } from '@/utils/date';
import { formatMoney, formatMoneyCompact } from '@/utils/money';

const CHART_WEEKS = 6;
const CHART_HEIGHT = 140;
const DASHES = 28;

export default function Historico() {
  const styles = useStyles();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const weeks = useQuery({ queryKey: [...budgetKeys.all, 'list'], queryFn: getBudgets });

  const closed = weeks.data ? weeks.data.filter((w) => w.status === 'closed') : [];
  const inControl = closed.filter((w) => w.totalSpent <= w.totalBudget).length;

  return (
    <View style={styles.screen}>
      <BackHeader title="Histórico" fallbackHref="/perfil" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        refreshControl={
          <RefreshControl refreshing={weeks.isRefetching} onRefresh={() => void weeks.refetch()} tintColor={theme.ink} />
        }>
        {weeks.isPending ? (
          <ActivityIndicator color={theme.ink} style={styles.loading} />
        ) : weeks.isError ? (
          <Text style={styles.error}>{getErrorMessage(weeks.error)}</Text>
        ) : (
          <>
            <Card gap={4}>
              {closed.length > 0 ? (
                <>
                  <View style={styles.summaryCount}>
                    <Text style={styles.summaryNumber}>{inControl}</Text>
                    <Text style={styles.summaryOf}>de {closed.length}</Text>
                  </View>
                  <Text style={styles.summaryText}>
                    {closed.length === 1 ? 'semana encerrada dentro do orçamento' : 'semanas encerradas dentro do orçamento'}
                  </Text>
                </>
              ) : (
                <Text style={styles.summaryText}>Sua primeira semana fecha no domingo. O resumo aparece aqui.</Text>
              )}
            </Card>

            {weeks.data.length > 0 ? <WeeksChart weeks={weeks.data} /> : null}

            <View style={styles.list}>
              {weeks.data.map((w) => (
                <WeekRow key={w.id} week={w} />
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

/** Barras das últimas 6 semanas (mais antiga → atual) com a linha tracejada do orçamento atual. */
function WeeksChart({ weeks }: { weeks: Budget[] }) {
  const styles = useStyles();
  const { theme } = useTheme();
  const recent = [...weeks].sort((a, b) => a.weekStart.localeCompare(b.weekStart)).slice(-CHART_WEEKS);
  const latest = recent[recent.length - 1];
  const budget = latest.totalBudget;
  const max = Math.max(budget * 1.2, ...recent.map((w) => w.totalSpent), 1);
  const budgetY = (budget / max) * CHART_HEIGHT;

  return (
    <Card gap={12}>
      <View style={styles.chartHead}>
        <Text style={styles.chartTitle}>Gasto por semana</Text>
        <Text style={styles.chartLegend}>- - orçamento {formatMoneyCompact(budget)}</Text>
      </View>
      <View style={styles.chart}>
        <View style={[styles.budgetLine, { bottom: budgetY }]} pointerEvents="none">
          {Array.from({ length: DASHES }, (_, i) => (
            <View key={i} style={styles.dash} />
          ))}
        </View>
        {recent.map((w) => {
          const over = w.totalSpent > w.totalBudget;
          const current = w.status === 'active';
          const color = current ? theme.ac : over ? theme.neg : theme.ink;
          const height = Math.max((w.totalSpent / max) * CHART_HEIGHT, w.totalSpent > 0 ? 4 : 2);
          return (
            <View
              key={w.id}
              style={styles.column}
              accessible
              accessibilityLabel={`${formatWeekRange(w.weekStart, w.weekEnd)}: ${formatMoney(w.totalSpent)} de ${formatMoney(w.totalBudget)}`}>
              <View style={[styles.bar, { height, backgroundColor: color }]} />
            </View>
          );
        })}
      </View>
      <View style={styles.labels}>
        {recent.map((w) => (
          <Text key={w.id} style={[styles.label, w.status === 'active' && styles.labelCurrent]} numberOfLines={1}>
            {formatWeekRange(w.weekStart, w.weekEnd).split(' — ')[0]}
          </Text>
        ))}
      </View>
    </Card>
  );
}

function WeekRow({ week: w }: { week: Budget }) {
  const styles = useStyles();
  const { theme } = useTheme();
  const over = w.totalSpent > w.totalBudget;
  const active = w.status === 'active';
  const badge = active
    ? { label: 'ESTA SEMANA', color: theme.acTx }
    : over
      ? { label: 'ESTOUROU', color: theme.neg }
      : { label: 'NO CONTROLE', color: theme.pos };

  let line = `${formatMoney(w.totalSpent)} de ${formatMoney(w.totalBudget)}`;
  if (!active) line += over ? ` · passou ${formatMoney(-w.available)}` : ` · sobrou ${formatMoney(w.available)}`;

  return (
    <Card
      gap={6}
      padding={16}
      onPress={() => router.navigate({ pathname: '/transacoes', params: { semana: w.weekStart } })}
      accessibilityLabel={`${formatWeekRange(w.weekStart, w.weekEnd)}, ${badge.label.toLowerCase()}, ${line}`}>
      <View style={styles.rowHead}>
        <Text style={styles.week}>{formatWeekRange(w.weekStart, w.weekEnd)}</Text>
        <Badge label={badge.label} color={badge.color} />
      </View>
      <Text style={styles.amounts}>{line}</Text>
    </Card>
  );
}

const useStyles = makeStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  content: { paddingHorizontal: 20, paddingTop: 4, gap: 16 },
  loading: { marginTop: 40 },

  summaryCount: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  summaryNumber: { ...display(52, 56), color: t.ink },
  summaryOf: { ...display(22), color: t.mut },
  summaryText: { fontSize: 14, lineHeight: 20, fontFamily: fonts.medium, color: t.mut },

  chartHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  chartTitle: { fontSize: 15, fontFamily: fonts.bold, color: t.ink },
  chartLegend: { fontSize: 11, fontFamily: fonts.semibold, color: t.mut },
  chart: { height: CHART_HEIGHT, flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  budgetLine: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', gap: 4, zIndex: 1 },
  dash: { flex: 1, height: 1.5, backgroundColor: t.mut, opacity: 0.7 },
  column: { flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  bar: { width: '70%', borderRadius: 8 },
  labels: { flexDirection: 'row', gap: 10 },
  label: { flex: 1, textAlign: 'center', fontSize: 10, fontFamily: fonts.bold, color: t.mut },
  labelCurrent: { color: t.acTx },

  list: { gap: 10 },
  rowHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  week: { flex: 1, fontSize: 15, fontFamily: fonts.bold, color: t.ink },
  amounts: { fontSize: 13, fontFamily: fonts.medium, color: t.mut, fontVariant: ['tabular-nums'] },
  error: { fontSize: 13, fontFamily: fonts.semibold, color: t.neg, textAlign: 'center', margin: 20 },
}));
