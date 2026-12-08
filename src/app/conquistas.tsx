// Conquistas (tela 15): resumo, desbloqueadas em grade e bloqueadas com progresso.
import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/back-header';
import { Card } from '@/components/card';
import { Overline } from '@/components/overline';
import { ProgressBar } from '@/components/progress-bar';
import { display, fonts, pill, radius, theme } from '@/constants/theme';
import { achievementKeys, getAchievements, type Achievement } from '@/services/achievements';
import { getErrorMessage } from '@/services/api';

/**
 * Fração do texto de progresso da API: "2 de 4 semanas" → 0,5; "R$ 310 de R$ 500" → 0,62.
 * Textos sem "X de Y" (ex.: "3 sem categoria") não têm barra.
 */
function progressFraction(progress: string | null): number | null {
  if (!progress) return null;
  const match = /^(?:R\$\s*)?([\d.,]+)\s+de\s+(?:R\$\s*)?([\d.,]+)/.exec(progress.trim());
  if (!match) return null;
  const toNumber = (s: string) => Number(s.replace(/\./g, '').replace(',', '.'));
  const done = toNumber(match[1]);
  const total = toNumber(match[2]);
  if (!(total > 0) || Number.isNaN(done)) return null;
  return Math.min(Math.max(done / total, 0), 1);
}

export default function Conquistas() {
  const insets = useSafeAreaInsets();
  const query = useQuery({ queryKey: achievementKeys.all, queryFn: getAchievements });

  const unlocked = query.data ? query.data.items.filter((a) => a.unlocked) : [];
  const locked = query.data ? query.data.items.filter((a) => !a.unlocked) : [];

  return (
    <View style={styles.screen}>
      <BackHeader title="Conquistas" fallbackHref="/perfil" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        refreshControl={
          <RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={theme.ink} />
        }>
        {query.isPending ? (
          <ActivityIndicator color={theme.ink} style={styles.loading} />
        ) : query.isError ? (
          <Text style={styles.error}>{getErrorMessage(query.error)}</Text>
        ) : (
          <>
            <Card variant="hero" gap={6} accessibilityLabel={`${query.data.unlocked} de ${query.data.total} conquistas desbloqueadas`}>
              <View style={styles.heroCount}>
                <Text style={styles.heroNumber}>{query.data.unlocked}</Text>
                <Text style={styles.heroOf}>de {query.data.total}</Text>
              </View>
              <Text style={styles.heroLabel}>desbloqueadas</Text>
              <View style={styles.segments}>
                {Array.from({ length: query.data.total }, (_, i) => (
                  <View key={i} style={[styles.segment, i < query.data.unlocked && styles.segmentOn]} />
                ))}
              </View>
            </Card>

            <View style={styles.section}>
              <Overline>Desbloqueadas</Overline>
              {unlocked.length === 0 ? (
                <Text style={styles.empty}>Use o app durante a semana para ganhar sua primeira conquista.</Text>
              ) : (
                <View style={styles.grid}>
                  {unlocked.map((a) => (
                    <UnlockedCard key={a.title} achievement={a} />
                  ))}
                  {unlocked.length % 2 === 1 ? <View style={styles.gridFiller} /> : null}
                </View>
              )}
            </View>

            {locked.length > 0 ? (
              <View style={styles.section}>
                <Overline>Bloqueadas</Overline>
                <View style={styles.lockedList}>
                  {locked.map((a) => (
                    <LockedRow key={a.title} achievement={a} />
                  ))}
                </View>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function UnlockedCard({ achievement: a }: { achievement: Achievement }) {
  return (
    <Card gap={8} padding={16} style={styles.gridItem}>
      <View style={styles.medal}>
        <Text style={styles.medalEmoji}>{a.icon}</Text>
      </View>
      <Text style={styles.name} numberOfLines={2}>
        {a.title}
      </Text>
      <Text style={styles.desc} numberOfLines={3}>
        {a.description}
      </Text>
    </Card>
  );
}

function LockedRow({ achievement: a }: { achievement: Achievement }) {
  const fraction = progressFraction(a.progress);

  return (
    <View style={styles.lockedRow}>
      <View style={styles.lockedTile}>
        <Text style={styles.lockedEmoji}>{a.icon}</Text>
      </View>
      <View style={styles.lockedInfo}>
        <View style={styles.lockedHead}>
          <Text style={[styles.name, styles.flex]} numberOfLines={1}>
            {a.title}
          </Text>
          {a.progress ? <Text style={styles.progress}>{a.progress}</Text> : null}
        </View>
        <Text style={styles.desc}>{a.description}</Text>
        {fraction !== null ? <ProgressBar value={fraction} height={5} color={theme.ink} style={styles.lockedBar} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg },
  content: { paddingHorizontal: 20, paddingTop: 4, gap: 22 },
  loading: { marginTop: 40 },
  flex: { flex: 1, minWidth: 0 },
  section: { gap: 12 },

  heroCount: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  heroNumber: { ...display(64, 68), color: theme.heroInk },
  heroOf: { ...display(24), color: theme.heroInk },
  heroLabel: { fontSize: 14, fontFamily: fonts.semibold, color: theme.heroMut },
  segments: { flexDirection: 'row', gap: 4, marginTop: 12 },
  segment: { flex: 1, height: 8, borderRadius: pill, backgroundColor: theme.heroTrack },
  segmentOn: { backgroundColor: theme.heroBar },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  gridItem: { width: '47%', flexGrow: 1 },
  gridFiller: { width: '47%', flexGrow: 1 },
  medal: { width: 48, height: 48, borderRadius: pill, backgroundColor: theme.ac, alignItems: 'center', justifyContent: 'center' },
  medalEmoji: { fontSize: 24 },
  name: { fontSize: 15, fontFamily: fonts.bold, color: theme.ink },
  desc: { fontSize: 12, lineHeight: 17, fontFamily: fonts.medium, color: theme.mut },

  lockedList: {
    backgroundColor: theme.sf,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: theme.ln,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  lockedRow: { flexDirection: 'row', gap: 12, paddingVertical: 12 },
  lockedTile: { width: 44, height: 44, borderRadius: 14, backgroundColor: theme.sf2, alignItems: 'center', justifyContent: 'center' },
  lockedEmoji: { fontSize: 20, opacity: 0.6 },
  lockedInfo: { flex: 1, minWidth: 0, gap: 3 },
  lockedHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  progress: { fontSize: 12, fontFamily: fonts.bold, color: theme.mut, fontVariant: ['tabular-nums'] },
  lockedBar: { marginTop: 6 },

  empty: { fontSize: 13, lineHeight: 19, fontFamily: fonts.medium, color: theme.mut },
  error: { fontSize: 13, fontFamily: fonts.semibold, color: theme.neg, textAlign: 'center', margin: 20 },
});
