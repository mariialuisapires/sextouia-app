// Sugestão da IA (tela 08): análise da semana, dicas e feedback útil / não útil.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles, useTheme } from '@/contexts/theme';
import { BackHeader } from '@/components/back-header';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Overline } from '@/components/overline';
import { display, fonts, pill, radius, radiusHero } from '@/constants/theme';
import { getErrorMessage } from '@/services/api';
import {
  generateSuggestion,
  getCurrentSuggestion,
  markSuggestionRead,
  sendSuggestionFeedback,
  suggestionKeys,
  type SuggestionBatch,
} from '@/services/suggestions';
import { useSession } from '@/contexts/session';
import { markAnalysisSeen, onboardingKeys, type OnboardingLocal } from '@/services/onboarding';
import { formatShortDate } from '@/utils/date';

export default function Sugestao() {
  const styles = useStyles();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const userId = session ? session.user.id : '';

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
  // Também marca "Ver a análise da semana" nos Primeiros passos, na hora (flag local, por usuário).
  const shownId = batch ? batch.headline.id : null;
  useEffect(() => {
    if (!shownId) return;
    markSuggestionRead(shownId).catch(() => {});
    if (!userId) return;
    markAnalysisSeen(userId).catch(() => {});
    queryClient.setQueryData<OnboardingLocal>(onboardingKeys.local(userId), (old) =>
      old ? { ...old, analysisSeen: true } : old,
    );
  }, [shownId, userId, queryClient]);
  const working = current.isPending || generate.isPending || (needsFirst && notStarted);

  return (
    <View style={styles.screen}>
      <BackHeader title="Sugestão da IA" fallbackHref="/" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
        {working ? (
          <Skeleton />
        ) : current.isError || (generate.isError && !batch) ? (
          <Card gap={14}>
            <Text style={styles.error}>{getErrorMessage(current.error ?? generate.error)}</Text>
            <Button title="Tentar de novo" variant="secondary" compact onPress={() => generate.mutate()} />
          </Card>
        ) : batch ? (
          <Analysis
            batch={batch}
            sendingFeedback={feedback.isPending}
            feedbackError={feedback.isError ? getErrorMessage(feedback.error) : null}
            onFeedback={(useful) => feedback.mutate({ id: batch.headline.id, useful })}
          />
        ) : null}

        {batch && !working ? (
          <Button title="↻ Gerar nova análise" variant="ai" onPress={() => generate.mutate()} />
        ) : null}
      </ScrollView>
    </View>
  );
}

type AnalysisProps = {
  batch: SuggestionBatch;
  sendingFeedback: boolean;
  feedbackError: string | null;
  onFeedback: (useful: boolean) => void;
};

function Analysis({ batch, sendingFeedback, feedbackError, onFeedback }: AnalysisProps) {
  const styles = useStyles();
  const { theme } = useTheme();
  const isAlert = batch.headline.type === 'alert';

  return (
    <>
      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <Text style={styles.heroOverline}>✦ Análise da sua semana</Text>
          <View style={styles.confidence}>
            <Text style={styles.confidenceText}>Confiança: {Math.round(batch.confidence * 100)}%</Text>
          </View>
        </View>
        <Text style={styles.heroPeriod}>
          Baseada nos seus gastos de {formatShortDate(batch.weekStart)} a {formatShortDate(batch.weekEnd)}
        </Text>
        <Text style={styles.heroTitle}>
          {isAlert ? '⚠ ' : ''}
          {batch.headline.title}
        </Text>
        <Text style={styles.heroText}>{batch.headline.text}</Text>
      </View>

      <Card gap={8}>
        <Overline color={theme.acTx}>Insight principal</Overline>
        <Text style={styles.insightText}>
          {batch.insight.title.trim() ? <Text style={styles.strong}>{batch.insight.title.trim()}. </Text> : null}
          {batch.insight.text}
        </Text>
      </Card>

      <Text style={styles.sectionTitle} accessibilityRole="header">
        Dicas para esta semana
      </Text>
      <View style={styles.tips}>
        {batch.tips.map((tip, i) => (
          <Card key={tip.id} padding={16} style={styles.tip}>
            <View style={styles.tipNum}>
              <Text style={styles.tipNumText}>{i + 1}</Text>
            </View>
            <Text style={styles.tipText}>
              {tip.title.trim() ? <Text style={styles.strong}>{tip.title.trim()}. </Text> : null}
              {tip.text}
            </Text>
          </Card>
        ))}
      </View>

      {batch.useful === null ? (
        <View style={styles.feedback}>
          <Button
            title="👍 Foi útil"
            variant="secondary"
            compact
            style={styles.flex}
            onPress={() => onFeedback(true)}
            disabled={sendingFeedback}
          />
          <Button
            title="👎 Não foi útil"
            variant="secondary"
            compact
            style={styles.flex}
            onPress={() => onFeedback(false)}
            disabled={sendingFeedback}
          />
        </View>
      ) : (
        <Text style={styles.thanks}>
          {batch.useful ? '👍 Você marcou esta análise como útil.' : '👎 Você marcou esta análise como não útil.'} Valeu pelo
          retorno!
        </Text>
      )}
      {feedbackError ? <Text style={styles.error}>{feedbackError}</Text> : null}
    </>
  );
}

/** Enquanto a IA analisa: blocos cinza pulsando no lugar do hero, do insight e das dicas. */
function Skeleton() {
  const styles = useStyles();
  const opacity = useSharedValue(0.5);
  useEffect(() => {
    opacity.set(withRepeat(withTiming(1, { duration: 700 }), -1, true));
  }, [opacity]);
  const pulse = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return (
    <View style={styles.skeleton} accessibilityLabel="Analisando seus gastos" accessibilityRole="progressbar">
      <Text style={styles.skeletonText}>✦ Analisando seus gastos…</Text>
      <Animated.View style={[styles.skeletonHero, pulse]} />
      <Animated.View style={[styles.skeletonCard, pulse]} />
      <Animated.View style={[styles.skeletonLine, pulse]} />
      <Animated.View style={[styles.skeletonLine, pulse]} />
      <Animated.View style={[styles.skeletonLine, pulse]} />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  content: { paddingHorizontal: 20, paddingTop: 4, gap: 16 },
  flex: { flex: 1 },

  hero: { backgroundColor: t.ai, borderRadius: radiusHero, padding: 22, gap: 8 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  heroOverline: {
    flexShrink: 1,
    fontSize: 11,
    fontFamily: fonts.extrabold,
    letterSpacing: 1.3,
    textTransform: 'uppercase',
    color: t.aiInk,
  },
  confidence: { borderWidth: 1.5, borderColor: t.aiInk, borderRadius: pill, paddingVertical: 3, paddingHorizontal: 10 },
  confidenceText: { fontSize: 11, fontFamily: fonts.extrabold, color: t.aiInk },
  heroPeriod: { fontSize: 12, fontFamily: fonts.semibold, color: t.aiInk, opacity: 0.7 },
  heroTitle: { ...display(34, 38), color: t.aiInk, marginTop: 6 },
  heroText: { fontSize: 14, lineHeight: 20, fontFamily: fonts.medium, color: t.aiInk, opacity: 0.8 },

  insightText: { fontSize: 14, lineHeight: 21, fontFamily: fonts.medium, color: t.mut },
  strong: { fontFamily: fonts.bold, color: t.ink },

  sectionTitle: { ...display(22), marginTop: 4, color: t.ink },
  tips: { gap: 10 },
  tip: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  tipNum: { width: 32, height: 32, borderRadius: pill, backgroundColor: t.ac, alignItems: 'center', justifyContent: 'center' },
  tipNumText: { fontSize: 14, fontFamily: fonts.extrabold, color: t.acInk },
  tipText: { flex: 1, fontSize: 14, lineHeight: 20, fontFamily: fonts.medium, color: t.mut },

  feedback: { flexDirection: 'row', gap: 10 },
  thanks: { fontSize: 13, lineHeight: 19, fontFamily: fonts.medium, color: t.mut, textAlign: 'center' },
  error: { fontSize: 13, fontFamily: fonts.semibold, color: t.neg, textAlign: 'center' },

  skeleton: { gap: 14 },
  skeletonText: { fontSize: 13, fontFamily: fonts.bold, color: t.ai, textAlign: 'center' },
  skeletonHero: { height: 200, borderRadius: radiusHero, backgroundColor: t.aiBg },
  skeletonCard: { height: 96, borderRadius: radius, backgroundColor: t.sf2 },
  skeletonLine: { height: 64, borderRadius: radius, backgroundColor: t.sf },
}));
