import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles, useTheme } from '@/contexts/theme';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { EmptyState } from '@/components/empty-state';
import { FirstStepsCard } from '@/components/first-steps-card';
import { GoalTile } from '@/components/goal-card';
import { Overline } from '@/components/overline';
import { ProgressBar } from '@/components/progress-bar';
import { OnboardingCelebration, type ScreenRect } from '@/components/onboarding-celebration';
import { useFabCenter, useTabBarSpace } from '@/components/tab-bar';
import { TransactionItem } from '@/components/transaction-item';
import { WeekDays } from '@/components/week-strip';
import { display, fonts, pill, radius } from '@/constants/theme';
import { useSession } from '@/contexts/session';
import { achievementKeys, getAchievements } from '@/services/achievements';
import { getErrorMessage } from '@/services/api';
import { budgetKeys, getCurrentBudget, type Budget } from '@/services/budgets';
import { getGoals, goalKeys } from '@/services/goals';
import { getCurrentSuggestion, suggestionKeys } from '@/services/suggestions';
import { getTransactions, transactionKeys } from '@/services/transactions';
import { formatWeekRange, todayIso } from '@/utils/date';
import { formatMoney } from '@/utils/money';

const RECENT_FILTER = { limit: 3 };
const percent = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const amount = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function Dashboard() {
  const styles = useStyles();
  const { theme } = useTheme();
  const { session } = useSession();
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();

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

  // Comemoração do fim dos primeiros passos: mede a faixa da semana (o círculo sai da sexta) e mostra a animação.
  const weekRef = useRef<ComponentRef<typeof View>>(null);
  const fab = useFabCenter();
  const [celebration, setCelebration] = useState<{ rect: ScreenRect | null } | null>(null);
  const celebrate = useCallback(() => {
    const node = weekRef.current;
    if (!node) {
      setCelebration({ rect: null });
      return;
    }
    node.measureInWindow((x, y, width, height) => setCelebration({ rect: { x, y, width, height } }));
  }, []);

  // As abas ficam montadas: ao voltar para o Início (ex.: depois de concluir uma meta), reavalia as conquistas.
  const queryClient = useQueryClient();
  useFocusEffect(
    useCallback(() => {
      void queryClient.invalidateQueries({ queryKey: achievementKeys.all });
    }, [queryClient]),
  );
  const newAchievements = (achievements.data ? achievements.data.newlyUnlocked : []).filter((t) => !dismissed.includes(t));
  const activeGoals = goals.data?.filter((g) => g.status === 'active').slice(0, 2) ?? [];

  const fullName = session?.user.name ?? '';
  const firstName = fullName.split(' ')[0];
  const refreshing = budget.isRefetching || recent.isRefetching || goals.isRefetching;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 12, paddingBottom: tabBarSpace }]}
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
          tintColor={theme.ink}
        />
      }>
      <View style={styles.header}>
        <View style={styles.headerTexts}>
          <Text style={styles.greeting}>Olá, {firstName}</Text>
          <Text style={styles.week} numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header">
            {budget.data ? `Semana ${formatWeekRange(budget.data.weekStart, budget.data.weekEnd)}` : 'Sua semana'}
          </Text>
        </View>
        <Pressable
          onPress={() => router.navigate('/perfil')}
          style={({ pressed }) => [styles.avatar, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Abrir perfil">
          <Text style={styles.avatarText}>{initials(fullName)}</Text>
        </Pressable>
      </View>

      {budget.data ? (
        <View ref={weekRef} collapsable={false}>
          <WeekDays weekStart={budget.data.weekStart} today={todayIso()} />
        </View>
      ) : null}

      <FirstStepsCard onComplete={celebrate} />

      {celebration ? (
        <OnboardingCelebration
          firstName={firstName}
          week={
            budget.data && celebration.rect
              ? { weekStart: budget.data.weekStart, today: todayIso(), rect: celebration.rect }
              : null
          }
          fab={fab}
          onDone={() => setCelebration(null)}
        />
      ) : null}

      {newAchievements.length > 0 ? (
        <Card
          variant="warn"
          padding={14}
          style={styles.achievement}
          accessibilityLabel="Ver conquistas"
          onPress={() => {
            setDismissed((d) => [...d, ...newAchievements]);
            router.push('/conquistas');
          }}>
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
        </Card>
      ) : null}

      {budget.isPending ? (
        <ActivityIndicator style={styles.loading} color={theme.ink} />
      ) : budget.isError ? (
        <Card gap={12}>
          <Text style={styles.errorText}>{getErrorMessage(budget.error)}</Text>
          <Button title="Tentar de novo" variant="secondary" compact onPress={() => void budget.refetch()} />
        </Card>
      ) : (
        <BalanceHero budget={budget.data} />
      )}

      <View style={styles.actions}>
        <QuickAction glyph="+" label="Adicionar" tone="accent" onPress={() => router.push('/transacao/nova')} />
        <QuickAction glyph="↓" label="Importar" onPress={() => router.push('/importar')} />
        <QuickAction glyph="✦" label="Dica IA" tone="ai" onPress={() => router.push('/sugestao')} />
        <QuickAction glyph="◎" label="Metas" onPress={() => router.navigate('/metas')} />
      </View>

      <Card variant="ai" gap={6} onPress={() => router.push('/sugestao')} accessibilityLabel="Abrir sugestão da IA">
        <Overline color={theme.ai}>✦ Sugestão da IA</Overline>
        {suggestion.data ? (
          <>
            <Text style={styles.aiTitle}>{suggestion.data.headline.title}</Text>
            <Text style={styles.aiText}>{suggestion.data.headline.text} Toque para ver as dicas.</Text>
          </>
        ) : (
          <>
            <Text style={styles.aiTitle}>Peça a análise da sua semana</Text>
            <Text style={styles.aiText}>A IA olha seus gastos e sugere onde dá para economizar até domingo.</Text>
          </>
        )}
      </Card>

      <Section title="Transações recentes" onSeeAll={() => router.navigate('/transacoes')}>
        {recent.data && recent.data.length === 0 ? (
          <EmptyState
            emoji="🧾"
            title="Nenhuma transação ainda"
            text="Anote um gasto ou traga o extrato do banco para ver para onde vai o dinheiro."
            primary={{ title: 'Registrar gasto', onPress: () => router.push('/transacao/nova') }}
            secondary={{ title: 'Importar extrato', onPress: () => router.push('/importar') }}
          />
        ) : (
          <View style={styles.listCard}>
            {recent.isPending ? (
              <ActivityIndicator color={theme.ink} style={styles.cardLoading} />
            ) : recent.isError ? (
              <Text style={styles.errorText}>{getErrorMessage(recent.error)}</Text>
            ) : (
              recent.data.map((t) => (
                <TransactionItem
                  key={t.id}
                  transaction={t}
                  onPress={() => router.push({ pathname: '/transacao/nova', params: { id: t.id } })}
                />
              ))
            )}
          </View>
        )}
      </Section>

      <Section title="Metas ativas" onSeeAll={() => router.navigate('/metas')}>
        {goals.isPending ? (
          <ActivityIndicator color={theme.ink} style={styles.cardLoading} />
        ) : goals.isError ? (
          <Text style={styles.errorText}>{getErrorMessage(goals.error)}</Text>
        ) : activeGoals.length === 0 ? (
          <EmptyState
            emoji="🎯"
            title="Nenhuma meta ativa"
            text="Escolha um objetivo e guarde um pouco por semana."
            primary={{ title: 'Criar meta', onPress: () => router.push('/meta/nova') }}
          />
        ) : (
          <View style={styles.goalGrid}>
            {activeGoals.map((g) => (
              <GoalTile key={g.id} goal={g} onPress={() => router.push({ pathname: '/meta/[id]', params: { id: g.id } })} />
            ))}
            {/* Uma meta só: ocupa meia largura, como na grade do redesign. */}
            {activeGoals.length === 1 ? <View style={styles.flex} /> : null}
          </View>
        )}
      </Section>
    </ScrollView>
  );
}

/** "Maria Luisa Pires" → "MP" */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

/** Hero verde-limão: saldo grande com "R$", inteiro e centavos em tamanhos diferentes. */
function BalanceHero({ budget }: { budget: Budget }) {
  const styles = useStyles();
  const { theme } = useTheme();
  const over = budget.available < 0;
  const [integer, cents] = amount.format(Math.abs(budget.available)).split(',');

  return (
    <Card variant="hero" gap={6}>
      <View style={styles.heroTop}>
        <Text style={styles.heroLabel}>{over ? 'Acima do orçamento' : 'Saldo disponível'}</Text>
        <Text style={styles.heroLabel}>{percent.format(budget.percentSpent)}% usado</Text>
      </View>
      <Text style={styles.heroValue} accessibilityLabel={formatMoney(budget.available)}>
        <Text style={styles.heroCurrency}>{over ? '−R$ ' : 'R$ '}</Text>
        {integer}
        <Text style={styles.heroCents}>,{cents}</Text>
      </Text>
      <Text style={styles.heroSub}>de {formatMoney(budget.totalBudget)} planejados</Text>
      <ProgressBar
        value={budget.percentSpent / 100}
        height={10}
        color={theme.heroBar}
        track={theme.heroTrack}
        style={styles.heroBar}
      />
      <View style={styles.heroTop}>
        <Text style={styles.heroFoot}>Gasto: {formatMoney(budget.totalSpent)}</Text>
        <Text style={styles.heroFoot}>Até domingo</Text>
      </View>
    </Card>
  );
}

type Tone = 'accent' | 'ai' | 'plain';

function QuickAction({ glyph, label, tone = 'plain', onPress }: { glyph: string; label: string; tone?: Tone; onPress: () => void }) {
  const styles = useStyles();
  const { theme } = useTheme();
  const tile = tone === 'accent' ? styles.tileAccent : tone === 'ai' ? styles.tileAi : styles.tilePlain;
  const color = tone === 'accent' ? theme.acInk : tone === 'ai' ? theme.ai : theme.ink;

  return (
    <Pressable
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}>
      <View style={[styles.tile, tile]}>
        <Text style={[styles.glyph, { color }]}>{glyph}</Text>
      </View>
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  );
}

function Section({ title, onSeeAll, children }: { title: string; onSeeAll: () => void; children: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {title}
        </Text>
        <Pressable onPress={onSeeAll} hitSlop={12} accessibilityRole="link">
          <Text style={styles.link}>Ver todas →</Text>
        </Pressable>
      </View>
      {children}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  content: { paddingHorizontal: 20, gap: 18 },
  loading: { marginVertical: 40 },
  pressed: { opacity: 0.7 },
  flex: { flex: 1 },

  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerTexts: { flex: 1, minWidth: 0, gap: 2 },
  greeting: { fontSize: 14, fontFamily: fonts.medium, color: t.mut },
  week: { ...display(30, 34), color: t.ink },
  avatar: { width: 44, height: 44, borderRadius: pill, backgroundColor: t.sf2, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 13, fontFamily: fonts.extrabold, color: t.ink },

  achievement: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  achievementEmoji: { fontSize: 26 },
  achievementInfo: { flex: 1, minWidth: 0 },
  achievementTitle: { fontSize: 14, fontFamily: fonts.bold, color: t.warn },
  achievementText: { fontSize: 12, fontFamily: fonts.medium, color: t.mut },
  achievementArrow: { fontSize: 22, color: t.warn },

  heroTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  heroLabel: { fontSize: 13, fontFamily: fonts.semibold, color: t.heroMut },
  heroValue: { ...display(60, 66), color: t.heroInk },
  heroCurrency: { ...display(22), color: t.heroInk },
  heroCents: { ...display(26), color: t.heroInk },
  heroSub: { fontSize: 13, fontFamily: fonts.medium, color: t.heroMut },
  heroBar: { marginTop: 10, marginBottom: 4 },
  heroFoot: { fontSize: 12, fontFamily: fonts.semibold, color: t.heroMut },

  actions: { flexDirection: 'row', gap: 10 },
  action: { flex: 1, alignItems: 'center', gap: 8 },
  tile: { width: 60, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  tileAccent: { backgroundColor: t.ac },
  tileAi: { backgroundColor: t.aiBg },
  tilePlain: { backgroundColor: t.sf, borderWidth: 1, borderColor: t.ln },
  glyph: { fontSize: 24, fontFamily: fonts.display },
  actionLabel: { fontSize: 12, fontFamily: fonts.semibold, color: t.ink },

  aiTitle: { fontSize: 17, lineHeight: 23, fontFamily: fonts.bold, color: t.ink },
  aiText: { fontSize: 13, lineHeight: 19, fontFamily: fonts.medium, color: t.mut },

  section: { gap: 12 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { ...display(22), color: t.ink },
  link: { fontSize: 13, fontFamily: fonts.bold, color: t.acTx },

  listCard: {
    backgroundColor: t.sf,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: t.ln,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  cardLoading: { paddingVertical: 16 },
  goalGrid: { flexDirection: 'row', gap: 12 },
  errorText: { fontSize: 13, fontFamily: fonts.semibold, color: t.neg, textAlign: 'center', paddingVertical: 8 },
}));
