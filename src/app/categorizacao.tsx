// Categorização (protótipo, tela 7): revisar o que a IA/as regras categorizaram e o que ficou pendente.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/back-header';
import { Button } from '@/components/button';
import { colors, fonts, radiusSm } from '@/constants/theme';
import { getErrorMessage } from '@/services/api';
import { categorizeKeys, categorizeTransactions, type CategorizeResult, type CategorySource } from '@/services/imports';
import { getTransactions, transactionKeys, type Transaction } from '@/services/transactions';
import { categoryEmoji } from '@/utils/category-icons';
import { formatMoney } from '@/utils/money';

const PENDING_FILTER = { uncategorized: true };

const SOURCE_LABEL: Record<CategorySource, string> = { ai: '🤖 IA', rules: '🏷️ regra', manual: '✋ você' };

export default function Categorizacao() {
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();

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

  const categorize = useMutation({
    mutationFn: categorizeTransactions,
    onSuccess: (result) => {
      queryClient.setQueryData(categorizeKeys.last, result);
      void queryClient.invalidateQueries({ queryKey: transactionKeys.all });
    },
  });

  const pendingList = pending.data ?? [];
  // Se a pessoa tirou a categoria de alguma ao revisar, ela aparece só entre as pendentes.
  const pendingIds = new Set(pendingList.map((t) => t.id));
  const categorized = (last.data ? last.data.transactions : []).filter((c) => !pendingIds.has(c.transaction.id));
  const usedAi = categorized.some((c) => c.source === 'ai');

  function edit(t: Transaction) {
    router.push({ pathname: '/transacao/nova', params: { id: t.id } });
  }

  return (
    <View style={styles.screen}>
      <BackHeader title="Categorização" fallbackHref="/transacoes" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.intro}>
          <View style={styles.aiBadge}>
            <Text style={styles.aiBadgeText}>{usedAi ? '🤖 Categorizado por IA' : '🏷️ Categorização automática'}</Text>
          </View>
          <Text style={styles.introText}>
            {categorized.length > 0
              ? `${categorized.length} transação(ões) categorizada(s) automaticamente. Revise e confirme.`
              : 'Revise as transações que ainda estão sem categoria.'}
          </Text>
        </View>

        {categorized.map((c) => (
          <CatItem
            key={c.transaction.id}
            transaction={c.transaction}
            source={c.source}
            onPress={() => edit(c.transaction)}
          />
        ))}

        {pending.isPending ? (
          <ActivityIndicator color={colors.primary} style={styles.loading} />
        ) : pending.isError ? (
          <Text style={styles.error}>{getErrorMessage(pending.error)}</Text>
        ) : (
          pendingList.map((t) => <CatItem key={t.id} transaction={t} onPress={() => edit(t)} />)
        )}

        {categorized.length === 0 && pendingList.length === 0 && !pending.isPending ? (
          <Text style={styles.allDone}>Tudo categorizado! 🎉</Text>
        ) : null}

        {categorize.isError ? <Text style={styles.error}>{getErrorMessage(categorize.error)}</Text> : null}

        <View style={styles.actions}>
          <Button title="✅ Confirmar Categorias" onPress={() => router.navigate('/transacoes')} />
          {pendingList.length > 0 ? (
            <Button
              title={`🤖 Categorizar pendentes (${pendingList.length})`}
              variant="secondary"
              onPress={() => categorize.mutate()}
              loading={categorize.isPending}
            />
          ) : null}
          <Text style={styles.hint}>Toque numa transação para corrigir a categoria.</Text>
        </View>
      </ScrollView>
    </View>
  );
}

/** .cat-item do protótipo. Sem categoria: destaque laranja "Não identificado". */
function CatItem({ transaction: t, source, onPress }: { transaction: Transaction; source?: CategorySource; onPress: () => void }) {
  const category = t.category;
  const isIncome = t.type === 'income';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.item, !category && styles.itemPending, pressed && styles.pressed]}
      accessibilityRole="button">
      <View style={[styles.dot, { backgroundColor: category ? category.color : colors.orange }]} />
      <View style={styles.info}>
        <Text style={styles.desc} numberOfLines={1}>
          {t.description}
        </Text>
        {category ? (
          <Text style={styles.cat}>
            {categoryEmoji(category.icon)} {category.name}
            {source ? <Text style={styles.source}>  ·  {SOURCE_LABEL[source]}</Text> : null}
          </Text>
        ) : (
          <Text style={[styles.cat, styles.catPending]}>⚠️ Não identificado — toque para categorizar</Text>
        )}
      </View>
      <Text style={[styles.value, { color: isIncome ? colors.green : colors.red }]}>
        {isIncome ? '+' : '-'} {formatMoney(t.amount)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 10 },
  loading: { marginVertical: 20 },
  intro: { alignItems: 'center', gap: 8, marginBottom: 6 },
  aiBadge: { backgroundColor: colors.purpleBg, paddingVertical: 6, paddingHorizontal: 14, borderRadius: 20 },
  aiBadgeText: { fontSize: 12, fontFamily: fonts.bold, color: colors.purple },
  introText: { fontSize: 13, fontFamily: fonts.regular, color: colors.textSecondary, textAlign: 'center' },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radiusSm,
  },
  itemPending: { borderWidth: 2, borderColor: colors.orange, backgroundColor: colors.orangeBg },
  pressed: { opacity: 0.6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  info: { flex: 1, minWidth: 0 },
  desc: { fontSize: 13, fontFamily: fonts.semibold, color: colors.text },
  cat: { fontSize: 11, fontFamily: fonts.medium, color: colors.primary, marginTop: 2 },
  catPending: { color: colors.orange },
  source: { fontSize: 10, fontFamily: fonts.regular, color: colors.textMuted },
  value: { fontSize: 13, fontFamily: fonts.bold },
  allDone: { fontSize: 14, fontFamily: fonts.semibold, color: colors.green, textAlign: 'center', marginVertical: 12 },
  error: { fontSize: 13, fontFamily: fonts.medium, color: colors.red, textAlign: 'center' },
  actions: { gap: 10, marginTop: 12 },
  hint: { fontSize: 11, fontFamily: fonts.regular, color: colors.textMuted, textAlign: 'center' },
});
