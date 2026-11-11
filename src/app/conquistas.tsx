// Conquistas (protótipo, tela 11): desbloqueadas e bloqueadas, em grade de 3 colunas.
import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/back-header';
import { colors, fonts, radius } from '@/constants/theme';
import { achievementKeys, getAchievements, type Achievement } from '@/services/achievements';
import { getErrorMessage } from '@/services/api';

export default function Conquistas() {
  const insets = useSafeAreaInsets();
  const query = useQuery({ queryKey: achievementKeys.all, queryFn: getAchievements });

  const unlocked = query.data ? query.data.items.filter((a) => a.unlocked) : [];
  const locked = query.data ? query.data.items.filter((a) => !a.unlocked) : [];

  return (
    <View style={styles.screen}>
      <BackHeader title="Conquistas" fallbackHref="/perfil" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        refreshControl={
          <RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colors.primary} />
        }>
        {query.isPending ? (
          <ActivityIndicator color={colors.primary} style={styles.loading} />
        ) : query.isError ? (
          <Text style={styles.error}>{getErrorMessage(query.error)}</Text>
        ) : (
          <>
            <Text style={styles.subtitle}>
              {query.data.unlocked} de {query.data.total} desbloqueadas
            </Text>

            <Text style={styles.sectionTitle}>Desbloqueadas ✨</Text>
            {unlocked.length === 0 ? (
              <Text style={styles.empty}>Use o app durante a semana para ganhar sua primeira conquista.</Text>
            ) : (
              <Grid items={unlocked} />
            )}

            {locked.length > 0 ? (
              <>
                <Text style={[styles.sectionTitle, styles.spaced]}>Bloqueadas 🔒</Text>
                <Grid items={locked} />
              </>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function Grid({ items }: { items: Achievement[] }) {
  return (
    <View style={styles.grid}>
      {items.map((a) => (
        <View key={a.title} style={[styles.badge, !a.unlocked && styles.badgeLocked]}>
          <Text style={styles.emoji}>{a.icon}</Text>
          <Text style={styles.badgeTitle}>{a.title}</Text>
          <Text style={styles.badgeDesc}>{a.description}</Text>
          {a.progress ? <Text style={styles.progress}>{a.progress}</Text> : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingTop: 4 },
  loading: { marginTop: 40 },
  subtitle: { fontSize: 13, fontFamily: fonts.regular, color: colors.text, opacity: 0.7, marginBottom: 16 },
  sectionTitle: { fontSize: 15, fontFamily: fonts.bold, color: colors.text, marginBottom: 10 },
  spaced: { marginTop: 20 },
  empty: { fontSize: 13, fontFamily: fonts.regular, color: colors.textMuted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  // 3 colunas: (100% - 2 gaps de 12) / 3
  badge: {
    width: '30.8%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius,
    paddingVertical: 16,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  badgeLocked: { opacity: 0.45 },
  emoji: { fontSize: 32, marginBottom: 6 },
  badgeTitle: { fontSize: 11, fontFamily: fonts.semibold, color: colors.text, textAlign: 'center', lineHeight: 14 },
  badgeDesc: { fontSize: 10, fontFamily: fonts.regular, color: colors.textMuted, textAlign: 'center', marginTop: 2 },
  progress: { fontSize: 10, fontFamily: fonts.bold, color: colors.primary, textAlign: 'center', marginTop: 4 },
  error: { fontSize: 13, fontFamily: fonts.medium, color: colors.red, textAlign: 'center', margin: 20 },
});
