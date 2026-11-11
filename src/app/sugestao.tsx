// Sugestão da IA (protótipo, tela 8): análise da semana, dicas e feedback útil / não útil.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/back-header';
import { Button } from '@/components/button';
import { colors, fonts, radius, radiusSm } from '@/constants/theme';
import { getErrorMessage } from '@/services/api';
import {
  generateSuggestion,
  getCurrentSuggestion,
  markSuggestionRead,
  sendSuggestionFeedback,
  suggestionKeys,
  type SuggestionBatch,
} from '@/services/suggestions';
import { formatShortDate } from '@/utils/date';

export default function Sugestao() {
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();

  const current = useQuery({ queryKey: suggestionKeys.current, queryFn: getCurrentSuggestion });

  const generate = useMutation({
    mutationFn: generateSuggestion,
    onSuccess: (batch) => queryClient.setQueryData(suggestionKeys.current, batch),
  });

  const feedback = useMutation({
    mutationFn: ({ id, useful }: { id: string; useful: boolean }) => sendSuggestionFeedback(id, useful),
    onSuccess: (_data, { useful }) =>
      queryClient.setQueryData<SuggestionBatch | null>(suggestionKeys.current, (old) => (old ? { ...old, useful } : old)),
  });

  // Primeira visita na semana: ainda não há análise, então gera uma.
  const needsFirst = current.isSuccess && current.data === null;
  const { mutate: generateNow, isIdle: notStarted } = generate;
  useEffect(() => {
    if (needsFirst && notStarted) generateNow();
  }, [needsFirst, notStarted, generateNow]);

  const batch = current.data ?? null;

  // A análise apareceu na tela: conta como lida (conquista "Conselheiro"). Uma vez por análise.
  const shownId = batch ? batch.headline.id : null;
  useEffect(() => {
    if (shownId) markSuggestionRead(shownId).catch(() => {});
  }, [shownId]);
  const working = current.isPending || generate.isPending || (needsFirst && notStarted);

  return (
    <View style={styles.screen}>
      <BackHeader title="Sugestão da IA" fallbackHref="/" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        {working && !batch ? (
          <View style={styles.center}>
            <Text style={styles.robot}>🤖</Text>
            <ActivityIndicator color={colors.purple} />
            <Text style={styles.muted}>Analisando sua semana…</Text>
          </View>
        ) : current.isError || (generate.isError && !batch) ? (
          <View style={styles.center}>
            <Text style={styles.error}>{getErrorMessage(current.error ?? generate.error)}</Text>
            <Button title="Tentar de novo" variant="secondary" onPress={() => generate.mutate()} />
          </View>
        ) : batch ? (
          <Analysis
            batch={batch}
            regenerating={generate.isPending}
            sendingFeedback={feedback.isPending}
            feedbackError={feedback.isError ? getErrorMessage(feedback.error) : null}
            onFeedback={(useful) => feedback.mutate({ id: batch.headline.id, useful })}
            onRegenerate={() => generate.mutate()}
          />
        ) : null}
      </ScrollView>
    </View>
  );
}

type AnalysisProps = {
  batch: SuggestionBatch;
  regenerating: boolean;
  sendingFeedback: boolean;
  feedbackError: string | null;
  onFeedback: (useful: boolean) => void;
  onRegenerate: () => void;
};

function Analysis({ batch, regenerating, sendingFeedback, feedbackError, onFeedback, onRegenerate }: AnalysisProps) {
  const isAlert = batch.headline.type === 'alert';

  return (
    <>
      <View style={styles.header}>
        <Text style={styles.robot}>🤖</Text>
        <Text style={styles.title}>Análise da sua semana</Text>
        <Text style={styles.muted}>
          Baseada nos seus gastos de {formatShortDate(batch.weekStart)} a {formatShortDate(batch.weekEnd)}
        </Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Confiança: {Math.round(batch.confidence * 100)}%</Text>
        </View>
      </View>

      <View style={[styles.headlineCard, isAlert && styles.headlineAlert]}>
        <Text style={styles.headlineTitle}>
          {isAlert ? '⚠️ ' : '✨ '}
          {batch.headline.title}
        </Text>
        <Text style={styles.headlineText}>{batch.headline.text}</Text>
      </View>

      {/* .card.card-accent com o degradê do protótipo */}
      <LinearGradient colors={[colors.purpleBg, colors.primaryLight]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.insight}>
        <Text style={styles.insightTitle}>💡 Insight principal</Text>
        <Text style={styles.insightText}>{batch.insight.text}</Text>
      </LinearGradient>

      <Text style={styles.sectionTitle}>Dicas para esta semana</Text>
      {batch.tips.map((tip, i) => (
        <View key={tip.id} style={styles.tip}>
          <View style={styles.tipNum}>
            <Text style={styles.tipNumText}>{i + 1}</Text>
          </View>
          <Text style={styles.tipText}>
            <Text style={styles.tipTitle}>{tip.title}. </Text>
            {tip.text}
          </Text>
        </View>
      ))}

      <View style={styles.actions}>
        {batch.useful === null ? (
          <>
            <Button title="👍 Foi útil" onPress={() => onFeedback(true)} loading={sendingFeedback} />
            <Button title="👎 Não foi útil" variant="outline" onPress={() => onFeedback(false)} disabled={sendingFeedback} />
          </>
        ) : (
          <Text style={styles.thanks}>
            {batch.useful ? '👍 Você marcou esta análise como útil.' : '👎 Você marcou esta análise como não útil.'} Valeu pelo retorno!
          </Text>
        )}
        {feedbackError ? <Text style={styles.error}>{feedbackError}</Text> : null}
        <Button title="🔄 Gerar nova análise" variant="secondary" onPress={onRegenerate} loading={regenerating} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 12 },
  center: { alignItems: 'center', gap: 12, marginTop: 60 },
  header: { alignItems: 'center', gap: 4, marginBottom: 4 },
  robot: { fontSize: 48 },
  title: { fontSize: 18, fontFamily: fonts.extrabold, color: colors.text },
  muted: { fontSize: 12, fontFamily: fonts.regular, color: colors.textMuted, textAlign: 'center' },
  badge: { backgroundColor: colors.purpleBg, paddingVertical: 3, paddingHorizontal: 10, borderRadius: 20, marginTop: 8 },
  badgeText: { fontSize: 10, fontFamily: fonts.bold, color: colors.purple },
  headlineCard: {
    backgroundColor: colors.surface,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 4,
  },
  headlineAlert: { borderColor: colors.orange, backgroundColor: colors.orangeBg },
  headlineTitle: { fontSize: 14, fontFamily: fonts.bold, color: colors.text },
  headlineText: { fontSize: 13, fontFamily: fonts.regular, color: colors.textSecondary, lineHeight: 19 },
  insight: { borderRadius: radius, padding: 16, borderLeftWidth: 4, borderLeftColor: colors.primary, gap: 6 },
  insightTitle: { fontSize: 14, fontFamily: fonts.bold, color: colors.text },
  insightText: { fontSize: 13, fontFamily: fonts.regular, color: colors.textSecondary, lineHeight: 20 },
  sectionTitle: { fontSize: 15, fontFamily: fonts.bold, color: colors.text, marginTop: 4 },
  tip: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radiusSm,
    padding: 14,
  },
  tipNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipNumText: { fontSize: 12, fontFamily: fonts.extrabold, color: colors.primary },
  tipText: { flex: 1, fontSize: 13, fontFamily: fonts.regular, color: colors.textSecondary, lineHeight: 19 },
  tipTitle: { fontFamily: fonts.bold, color: colors.text },
  actions: { gap: 10, marginTop: 8 },
  thanks: { fontSize: 13, fontFamily: fonts.medium, color: colors.textSecondary, textAlign: 'center' },
  error: { fontSize: 13, fontFamily: fonts.medium, color: colors.red, textAlign: 'center' },
});
