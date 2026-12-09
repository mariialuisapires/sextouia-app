// Categorização (tela 07): revisar o que a IA/as regras categorizaram e o que ficou pendente.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles, useTheme } from '@/contexts/theme';
import { BackHeader } from '@/components/back-header';
import { Badge } from '@/components/badge';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { CategoryPicker } from '@/components/category-picker';
import { CategoryReason, SOURCE_BADGE, type RowSource } from '@/components/category-reason';
import { IncomeOriginPicker } from '@/components/income-origin-picker';
import { Overline } from '@/components/overline';
import { fonts, radius } from '@/constants/theme';
import { useToast } from '@/contexts/toast';
import { getErrorMessage } from '@/services/api';
import { categoryKeys, getCategories } from '@/services/categories';
import { categorizeKeys, categorizeTransactions, type CategorizeResult } from '@/services/imports';
import { getTransactions, transactionKeys, updateTransaction, type Transaction } from '@/services/transactions';
import { categoryEmoji } from '@/utils/category-icons';
import { formatMoney } from '@/utils/money';
import { summarizeDescription } from '@/utils/statement-text';

const PENDING_FILTER = { uncategorized: true };

export default function Categorizacao() {
  const styles = useStyles();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const { show } = useToast();
  const [openId, setOpenId] = useState<string | null>(null);

  // Preenchido pela tela Importar (ou pelo botão abaixo); vazio quando a tela é aberta direto.
  const last = useQuery<CategorizeResult | null>({
    queryKey: categorizeKeys.last,
    queryFn: () => null,
    staleTime: Infinity,
  });
  const pending = useQuery({
    queryKey: transactionKeys.list(PENDING_FILTER),
    queryFn: () => getTransactions(PENDING_FILTER),
  });
  const categories = useQuery({ queryKey: categoryKeys.all, queryFn: getCategories });

  const categorize = useMutation({
    mutationFn: categorizeTransactions,
    onSuccess: (result) => {
      queryClient.setQueryData(categorizeKeys.last, result);
      void queryClient.invalidateQueries({ queryKey: transactionKeys.all });
    },
  });

  // Escolher a categoria aqui mesmo: salva só a categoria e marca a linha como "VOCÊ".
  const assign = useMutation({
    mutationFn: ({ t, categoryId }: { t: Transaction; categoryId: string | null }) =>
      updateTransaction(t.id, {
        description: t.description,
        amount: t.amount,
        date: t.date,
        type: t.type,
        notes: t.notes,
        categoryId,
      }),
    onSuccess: (saved) => {
      queryClient.setQueryData<CategorizeResult | null>(categorizeKeys.last, (old) => {
        const list = old ? old.transactions : [];
        const exists = list.some((c) => c.transaction.id === saved.id);
        const transactions = exists
          ? list.map((c) => (c.transaction.id === saved.id ? { transaction: saved, source: 'manual' as const } : c))
          : [...list, { transaction: saved, source: 'manual' as const }];
        return { categorized: old ? old.categorized : 0, remaining: old ? old.remaining : 0, transactions };
      });
      void queryClient.invalidateQueries({ queryKey: transactionKeys.all });
      setOpenId(null);
    },
    onError: (e) => show(getErrorMessage(e)),
  });

  const pendingList = pending.data ?? [];
  // Se a pessoa tirou a categoria de alguma ao revisar, ela aparece só entre as pendentes.
  const pendingIds = new Set(pendingList.map((t) => t.id));
  const categorized = (last.data ? last.data.transactions : []).filter((c) => !pendingIds.has(c.transaction.id));
  const usedAi = categorized.some((c) => c.source === 'ai');
  const rows: { t: Transaction; source: RowSource }[] = [
    ...categorized.map((c) => ({ t: c.transaction, source: c.source })),
    ...pendingList.map((t) => ({ t, source: 'pending' as const })),
  ];

  function toggle(t: Transaction) {
    // Aporte em meta não muda de categoria: abre a tela própria (ver meta / desfazer aporte).
    if (t.goalId) {
      router.push({ pathname: '/transacao/nova', params: { id: t.id } });
      return;
    }
    setOpenId((id) => (id === t.id ? null : t.id));
  }

  function confirm() {
    router.navigate('/transacoes');
    show('Categorias confirmadas');
  }

  return (
    <View style={styles.screen}>
      <BackHeader title="Categorização" fallbackHref="/transacoes" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
        <Card variant="ai" gap={6}>
          <Overline color={theme.ai}>{usedAi ? '✦ Categorizado por IA' : '✦ Categorização automática'}</Overline>
          <Text style={styles.bannerText}>
            {categorized.length === 0
              ? 'Revise as transações que ainda estão sem categoria.'
              : categorized.length === 1
                ? '1 transação categorizada automaticamente. Revise e confirme.'
                : `${categorized.length} transações categorizadas automaticamente. Revise e confirme.`}
          </Text>
        </Card>

        {pending.isPending ? (
          <ActivityIndicator color={theme.ink} style={styles.loading} />
        ) : pending.isError ? (
          <Text style={styles.error}>{getErrorMessage(pending.error)}</Text>
        ) : rows.length === 0 ? (
          <Card>
            <Text style={styles.allDone}>Tudo categorizado! 🎉</Text>
          </Card>
        ) : (
          <View style={styles.list}>
            {rows.map(({ t, source }) => (
              <CatRow
                key={t.id}
                transaction={t}
                source={source}
                open={openId === t.id}
                saving={assign.isPending && assign.variables.t.id === t.id}
                onPress={() => toggle(t)}>
                {/* Receita tem origem (Salário, Freela, Rendimentos, Outra entrada), não categoria de gasto. */}
                {t.type === 'income' ? (
                  <IncomeOriginPicker
                    categories={categories.data}
                    value={t.category ? t.category.id : null}
                    onChange={(categoryId) => assign.mutate({ t, categoryId })}
                  />
                ) : (
                  <CategoryPicker
                    label="Escolha a categoria"
                    categories={categories.data}
                    value={t.category ? t.category.id : null}
                    onChange={(categoryId) => assign.mutate({ t, categoryId })}
                  />
                )}
              </CatRow>
            ))}
          </View>
        )}

        {categorize.isError ? <Text style={styles.error}>{getErrorMessage(categorize.error)}</Text> : null}

        <Button title="Confirmar categorias" onPress={confirm} />
        <Button
          title={`✦ Categorizar pendentes (${pendingList.length})`}
          variant="ai"
          onPress={() => categorize.mutate()}
          loading={categorize.isPending}
          disabled={pendingList.length === 0}
        />
        <Text style={styles.hint}>Toque numa transação para trocar a categoria.</Text>
      </ScrollView>
    </View>
  );
}

type RowProps = {
  transaction: Transaction;
  source: RowSource;
  open: boolean;
  saving: boolean;
  onPress: () => void;
  children: ReactNode;
};

/**
 * Linha da revisão: quem está do outro lado (resumo da descrição do banco), tipo + categoria + selo e valor.
 * Aberta, mostra em que a IA/regra se baseou e o texto inteiro do extrato antes das categorias.
 */
function CatRow({ transaction: t, source, open, saving, onPress, children }: RowProps) {
  const styles = useStyles();
  const { theme } = useTheme();
  const isIncome = t.type === 'income';
  const badge = SOURCE_BADGE[source];
  const { kind, who } = summarizeDescription(t.description);

  return (
    <View style={[styles.row, open && styles.rowOpen]}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.rowMain, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityHint={isIncome ? 'Abre as origens da entrada' : 'Abre as categorias'}>
        <View style={styles.info}>
          <Text style={styles.desc} numberOfLines={1}>
            {who.toUpperCase()}
          </Text>
          {t.category ? (
            <View style={styles.catLine}>
              <Text style={styles.cat} numberOfLines={1}>
                {kind ? `${kind} · ` : null}
                {categoryEmoji(t.category.icon)} {t.category.name}
              </Text>
              <Badge label={badge.label} color={theme[badge.color]} background={theme[badge.background]} />
            </View>
          ) : (
            <Text style={styles.catPending}>
              {kind ? <Text style={styles.cat}>{kind} · </Text> : null}
              {isIncome ? 'Origem não identificada — toque para escolher' : 'Não identificado — toque para categorizar'}
            </Text>
          )}
        </View>
        {saving ? (
          <ActivityIndicator color={theme.ink} />
        ) : (
          <Text style={[styles.value, isIncome && styles.income]}>
            {isIncome ? '+' : '-'} {formatMoney(t.amount)}
          </Text>
        )}
      </Pressable>
      {open ? (
        <View style={styles.picker}>
          <CategoryReason source={source} reason={t.categoryReason} statement={t.description} />
          {children}
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  content: { paddingHorizontal: 20, paddingTop: 4, gap: 14 },
  loading: { marginVertical: 20 },
  bannerText: { fontSize: 14, lineHeight: 20, fontFamily: fonts.medium, color: t.ink },

  list: { gap: 8 },
  row: { backgroundColor: t.sf, borderWidth: 1, borderColor: t.ln, borderRadius: radius },
  rowOpen: { borderColor: t.mut },
  rowMain: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 16 },
  pressed: { opacity: 0.7 },
  info: { flex: 1, minWidth: 0, gap: 6 },
  desc: { fontSize: 13, fontFamily: fonts.bold, letterSpacing: 0.3, color: t.ink },
  catLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cat: { flexShrink: 1, fontSize: 13, fontFamily: fonts.medium, color: t.mut },
  catPending: { fontSize: 13, fontFamily: fonts.semibold, color: t.warn },
  value: { fontSize: 15, fontFamily: fonts.bold, color: t.ink, fontVariant: ['tabular-nums'] },
  income: { color: t.pos },
  picker: { paddingHorizontal: 16, paddingBottom: 16, gap: 14 },

  allDone: { fontSize: 15, fontFamily: fonts.bold, color: t.pos, textAlign: 'center' },
  error: { fontSize: 13, fontFamily: fonts.semibold, color: t.neg, textAlign: 'center' },
  hint: { fontSize: 12, fontFamily: fonts.medium, color: t.mut, textAlign: 'center' },
}));
