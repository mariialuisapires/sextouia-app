// Importar Extrato (protótipo, tela 6): OFX ou CSV → importa → categoriza automaticamente.
import { useQueryClient } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/back-header';
import { Button } from '@/components/button';
import { colors, fonts, radius } from '@/constants/theme';
import { getErrorMessage } from '@/services/api';
import { budgetKeys } from '@/services/budgets';
import {
  categorizeKeys,
  categorizeTransactions,
  importStatement,
  type CategorizeResult,
  type ImportResult,
  type SkippedLine,
} from '@/services/imports';
import { transactionKeys } from '@/services/transactions';
import { formatShortDate, weekStartOf } from '@/utils/date';

type Step = 'idle' | 'importing' | 'categorizing';
type Outcome = { fileName: string; imported: ImportResult; categorized: CategorizeResult | null };

export default function Importar() {
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const [creditCard, setCreditCard] = useState(false);
  const [step, setStep] = useState<Step>('idle');
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function pickAndImport() {
    setError(null);
    // "*/*": no iOS, arquivos .ofx não têm tipo registrado e ficariam desabilitados com um filtro.
    const picked = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: false });
    if (picked.canceled) return;
    const file = picked.assets[0];

    if (!/\.(ofx|qfx|csv)$/i.test(file.name)) {
      setError('Escolha um arquivo .ofx ou .csv exportado pelo seu banco.');
      return;
    }

    try {
      setStep('importing');
      const imported = await importStatement({ uri: file.uri, name: file.name, mimeType: file.mimeType }, creditCard);

      // Categorizar é um passo separado: se falhar, as transações já estão salvas (ficam pendentes).
      setStep('categorizing');
      let categorized: CategorizeResult | null = null;
      try {
        categorized = imported.imported > 0 ? await categorizeTransactions() : null;
      } catch {
        categorized = null;
      }

      setOutcome({ fileName: file.name, imported, categorized });
      void queryClient.invalidateQueries({ queryKey: transactionKeys.all });
      void queryClient.invalidateQueries({ queryKey: budgetKeys.all });

      // Como no protótipo: depois de importar, abre a revisão das categorias.
      if (imported.imported > 0) {
        queryClient.setQueryData(categorizeKeys.last, categorized);
        router.push('/categorizacao');
      }
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setStep('idle');
    }
  }

  const busy = step !== 'idle';

  return (
    <View style={styles.screen}>
      <BackHeader title="Importar Extrato" fallbackHref="/" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        {/* .upload-zone */}
        <Pressable
          onPress={pickAndImport}
          disabled={busy}
          style={({ pressed }) => [styles.uploadZone, pressed && styles.uploadPressed]}
          accessibilityRole="button"
          accessibilityLabel="Selecionar arquivo do extrato">
          {busy ? (
            <>
              <ActivityIndicator color={colors.primary} size="large" />
              <Text style={styles.uploadTitle}>
                {step === 'importing' ? 'Importando extrato…' : 'Categorizando seus gastos…'}
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.uploadIcon}>📂</Text>
              <Text style={styles.uploadTitle}>Toque para selecionar arquivo</Text>
              <Text style={styles.uploadHint}>Formatos aceitos: OFX ou CSV</Text>
            </>
          )}
        </Pressable>

        <View style={styles.switchRow}>
          <View style={styles.switchText}>
            <Text style={styles.switchLabel}>É fatura de cartão de crédito (CSV)</Text>
            <Text style={styles.switchHint}>Marque se, no seu CSV, as compras aparecem com valor positivo.</Text>
          </View>
          <Switch
            value={creditCard}
            onValueChange={setCreditCard}
            trackColor={{ true: colors.primary, false: colors.border }}
            disabled={busy}
          />
        </View>

        {error ? (
          <View style={[styles.card, styles.errorCard]}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {outcome ? <ImportSummary outcome={outcome} /> : null}

        {/* .card.card-accent */}
        <View style={[styles.card, styles.cardAccent]}>
          <Text style={styles.howTitle}>Como funciona?</Text>
          <Text style={styles.howText}>
            1. Exporte o extrato do seu banco (OFX ou CSV){'\n'}
            2. Selecione o arquivo aqui{'\n'}
            3. O SextouIA categoriza automaticamente seus gastos{'\n'}
            4. Revise as categorias na lista de transações
          </Text>
          <Text style={styles.howNote}>Pode importar o mesmo extrato de novo: o que já foi importado é ignorado.</Text>
        </View>
      </ScrollView>
    </View>
  );
}

function ImportSummary({ outcome }: { outcome: Outcome }) {
  const { fileName, imported: r, categorized } = outcome;
  const period = r.from !== null && r.to !== null ? `${formatShortDate(r.from)} a ${formatShortDate(r.to)}` : null;

  const lines: string[] = [];
  if (categorized !== null) {
    lines.push(`🏷️ ${categorized.categorized} categorizada(s) automaticamente`);
    if (categorized.remaining > 0) lines.push(`⚠️ ${categorized.remaining} ainda sem categoria`);
  }
  if (r.duplicates > 0) lines.push(`↩️ ${r.duplicates} já existia(m) e foi(ram) ignorada(s)`);
  if (r.skippedFuture > 0) lines.push(`📅 ${r.skippedFuture} com data futura ignorada(s)`);
  const skipped = r.skipped ?? 0;

  return (
    <View style={styles.card}>
      <View style={styles.resultHeader}>
        <View style={styles.resultIcon}>
          <Text style={styles.resultEmoji}>{r.imported > 0 ? '✅' : skipped > 0 ? '⚠️' : 'ℹ️'}</Text>
        </View>
        <View style={styles.resultInfo}>
          <Text style={styles.resultName} numberOfLines={1}>
            {fileName}
          </Text>
          <Text style={styles.resultSub}>
            {r.imported} transação(ões) importada(s){period ? ` · ${period}` : ''}
          </Text>
        </View>
      </View>

      {lines.map((l) => (
        <Text key={l} style={styles.resultLine}>
          {l}
        </Text>
      ))}

      {skipped > 0 ? <SkippedWarning total={skipped} items={r.skippedLines ?? []} format={r.format} /> : null}

      <View style={styles.resultActions}>
        {r.to !== null ? (
          <Button
            title="Ver transações"
            variant="secondary"
            onPress={() => router.navigate({ pathname: '/transacoes', params: { semana: weekStartOf(r.to!) } })}
          />
        ) : null}
        {categorized !== null ? (
          <Button title="Revisar categorias" variant="outline" onPress={() => router.push('/categorizacao')} />
        ) : null}
      </View>
    </View>
  );
}

/** Linhas que ficaram de fora: podem ser gastos de verdade, então o saldo pode estar diferente do banco. */
function SkippedWarning({ total, items, format }: { total: number; items: SkippedLine[]; format: ImportResult['format'] }) {
  const shown = items.slice(0, 5);
  const label = format === 'csv' ? 'Linha' : 'Lançamento';
  return (
    <View style={styles.warning}>
      <Text style={styles.warningTitle}>
        ⚠️ {total} linha(s) do arquivo não foi(ram) importada(s)
      </Text>
      <Text style={styles.warningText}>Confira no extrato do banco e lance à mão se forem gastos de verdade.</Text>
      {shown.map((l) => (
        <Text key={`${l.position}-${l.reason}`} style={styles.warningItem} numberOfLines={2}>
          {label} {l.position} · {l.reason}
          {l.preview ? ` · ${l.preview}` : ''}
        </Text>
      ))}
      {total > shown.length ? <Text style={styles.warningText}>+ {total - shown.length} outra(s)</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 16 },
  uploadZone: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.border,
    borderRadius: radius,
    paddingVertical: 40,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 4,
  },
  uploadPressed: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  uploadIcon: { fontSize: 40, marginBottom: 8 },
  uploadTitle: { fontSize: 15, fontFamily: fonts.bold, color: colors.text, marginTop: 4 },
  uploadHint: { fontSize: 12, fontFamily: fonts.regular, color: colors.textMuted },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  switchText: { flex: 1 },
  switchLabel: { fontSize: 13, fontFamily: fonts.semibold, color: colors.text },
  switchHint: { fontSize: 11, fontFamily: fonts.regular, color: colors.textMuted, marginTop: 2 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 6,
  },
  cardAccent: { borderLeftWidth: 4, borderLeftColor: colors.primary },
  howTitle: { fontSize: 13, fontFamily: fonts.semibold, color: colors.text },
  howText: { fontSize: 12, fontFamily: fonts.regular, color: colors.textSecondary, lineHeight: 19 },
  howNote: { fontSize: 11, fontFamily: fonts.regular, color: colors.textMuted, marginTop: 4 },
  errorCard: { borderColor: colors.red, backgroundColor: colors.redBg },
  errorText: { fontSize: 13, fontFamily: fonts.medium, color: colors.red },
  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  resultIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.greenBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultEmoji: { fontSize: 18 },
  resultInfo: { flex: 1, minWidth: 0 },
  resultName: { fontSize: 14, fontFamily: fonts.semibold, color: colors.text },
  resultSub: { fontSize: 11, fontFamily: fonts.regular, color: colors.textMuted },
  resultLine: { fontSize: 13, fontFamily: fonts.regular, color: colors.textSecondary },
  resultActions: { gap: 8, marginTop: 8 },
  warning: {
    backgroundColor: colors.orangeBg,
    borderLeftWidth: 4,
    borderLeftColor: colors.orange,
    borderRadius: 10,
    padding: 12,
    gap: 4,
    marginTop: 6,
  },
  warningTitle: { fontSize: 13, fontFamily: fonts.semibold, color: colors.text },
  warningText: { fontSize: 12, fontFamily: fonts.regular, color: colors.textSecondary },
  warningItem: { fontSize: 12, fontFamily: fonts.medium, color: colors.text },
});
