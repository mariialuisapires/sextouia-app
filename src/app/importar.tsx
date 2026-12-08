// Importar Extrato (tela 06): OFX ou CSV → importa → categoriza automaticamente.
import { useQueryClient } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles, useTheme } from '@/contexts/theme';
import { BackHeader } from '@/components/back-header';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Toggle } from '@/components/toggle';
import { display, fonts, pill, radius } from '@/constants/theme';
import { useToast } from '@/contexts/toast';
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

const HOW_IT_WORKS = [
  'Exporte o extrato do seu banco (OFX ou CSV)',
  'Selecione o arquivo aqui',
  'O SextouIA categoriza automaticamente seus gastos',
  'Revise as categorias antes de confirmar',
];

const MONO = Platform.select({ ios: 'Menlo', default: 'monospace' });

/** 1 → "1 transação importada"; 3 → "3 transações importadas". */
function count(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

export default function Importar() {
  const styles = useStyles();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const { show } = useToast();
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
      show('Extrato processado');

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
      <BackHeader title="Importar extrato" fallbackHref="/" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
        <Pressable
          onPress={pickAndImport}
          disabled={busy}
          style={({ pressed }) => [styles.upload, pressed && styles.uploadPressed]}
          accessibilityRole="button"
          accessibilityLabel="Selecionar arquivo do extrato"
          accessibilityState={{ busy }}>
          <View style={styles.uploadCircle}>
            {busy ? <ActivityIndicator color={theme.acInk} /> : <Text style={styles.uploadArrow}>↑</Text>}
          </View>
          <Text style={styles.uploadTitle}>
            {step === 'importing'
              ? 'Processando extrato…'
              : step === 'categorizing'
                ? 'Categorizando seus gastos…'
                : 'Toque para selecionar arquivo'}
          </Text>
          <Text style={styles.uploadHint}>Formatos aceitos: OFX ou CSV</Text>
        </Pressable>

        <Card style={styles.toggleRow}>
          <View style={styles.flex}>
            <Text style={styles.toggleLabel}>É fatura de cartão de crédito (CSV)</Text>
            <Text style={styles.toggleHint}>Ligue se, no seu CSV, as compras aparecem com valor positivo.</Text>
          </View>
          <Toggle
            value={creditCard}
            onValueChange={setCreditCard}
            disabled={busy}
            accessibilityLabel="É fatura de cartão de crédito"
          />
        </Card>

        {error ? (
          <Card>
            <Text style={styles.errorText}>{error}</Text>
          </Card>
        ) : null}

        {outcome ? <ImportSummary outcome={outcome} /> : null}

        <View style={styles.how}>
          <Text style={styles.howTitle} accessibilityRole="header">
            Como funciona?
          </Text>
          {HOW_IT_WORKS.map((text, i) => (
            <View key={text} style={styles.howRow}>
              <View style={styles.howNumber}>
                <Text style={styles.howNumberText}>{i + 1}</Text>
              </View>
              <Text style={styles.howText}>{text}</Text>
            </View>
          ))}
          <Text style={styles.howNote}>Pode importar o mesmo extrato de novo: o que já foi importado é ignorado.</Text>
        </View>
      </ScrollView>
    </View>
  );
}

function ImportSummary({ outcome }: { outcome: Outcome }) {
  const styles = useStyles();
  const { theme } = useTheme();
  const { fileName, imported: r, categorized } = outcome;
  const period = r.from !== null && r.to !== null ? `${formatShortDate(r.from)} a ${formatShortDate(r.to)}` : null;
  const skipped = r.skipped ?? 0;
  const ok = r.imported > 0;

  const dots: { color: string; text: string }[] = [];
  if (categorized !== null) {
    dots.push({ color: theme.pos, text: count(categorized.categorized, 'categorizada', 'categorizadas') });
    if (categorized.remaining > 0) {
      dots.push({ color: theme.warn, text: count(categorized.remaining, 'sem categoria', 'sem categoria') });
    }
  }
  if (r.duplicates > 0) dots.push({ color: theme.mut, text: count(r.duplicates, 'já existia (ignorada)', 'já existiam (ignoradas)') });
  if (r.skippedFuture > 0) dots.push({ color: theme.mut, text: count(r.skippedFuture, 'com data futura (ignorada)', 'com data futura (ignoradas)') });

  return (
    <>
      <Card gap={14}>
        <View style={styles.resultHeader}>
          <View style={[styles.resultIcon, { backgroundColor: ok ? theme.pos : theme.sf2 }]}>
            <Text style={[styles.resultIconText, { color: ok ? theme.bg : theme.mut }]}>{ok ? '✓' : 'i'}</Text>
          </View>
          <View style={styles.flex}>
            <Text style={styles.resultName} numberOfLines={1}>
              {fileName}
            </Text>
            <Text style={styles.resultSub}>
              {count(r.imported, 'transação importada', 'transações importadas')}
              {period ? ` · ${period}` : ''}
            </Text>
          </View>
        </View>

        {dots.length > 0 ? (
          <View style={styles.dots}>
            {dots.map((d) => (
              <View key={d.text} style={styles.dotRow}>
                <View style={[styles.dot, { backgroundColor: d.color }]} />
                <Text style={styles.dotText}>{d.text}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.resultActions}>
          {r.to !== null ? (
            <Button
              title="Ver transações"
              compact
              style={styles.flex}
              onPress={() => router.navigate({ pathname: '/transacoes', params: { semana: weekStartOf(r.to!) } })}
            />
          ) : null}
          {categorized !== null ? (
            <Button
              title="Revisar categorias"
              variant="secondary"
              compact
              style={styles.flex}
              onPress={() => router.push('/categorizacao')}
            />
          ) : null}
        </View>
      </Card>

      {skipped > 0 ? <SkippedWarning total={skipped} items={r.skippedLines ?? []} format={r.format} /> : null}
    </>
  );
}

/** Linhas que ficaram de fora: podem ser gastos de verdade, então o saldo pode estar diferente do banco. */
function SkippedWarning({ total, items, format }: { total: number; items: SkippedLine[]; format: ImportResult['format'] }) {
  const styles = useStyles();
  const shown = items.slice(0, 5);
  const label = format === 'csv' ? 'Linha' : 'Lançamento';
  return (
    <Card variant="warn" gap={8}>
      <Text style={styles.warningTitle}>
        {total === 1 ? '1 linha do arquivo não foi importada' : `${total} linhas do arquivo não foram importadas`}
      </Text>
      <Text style={styles.warningText}>Confira no extrato do banco e lance à mão se forem gastos de verdade.</Text>
      <View style={styles.warningList}>
        {shown.map((l) => (
          <Text key={`${l.position}-${l.reason}`} style={styles.warningItem} numberOfLines={2}>
            {label} {l.position} · {l.reason}
            {l.preview ? ` · ${l.preview}` : ''}
          </Text>
        ))}
      </View>
      {total > shown.length ? <Text style={styles.warningText}>+ {total - shown.length} outra(s)</Text> : null}
    </Card>
  );
}

const useStyles = makeStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  content: { paddingHorizontal: 20, paddingTop: 4, gap: 16 },
  flex: { flex: 1, minWidth: 0 },

  upload: {
    backgroundColor: t.sf,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: t.mut,
    borderRadius: radius,
    paddingVertical: 36,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 6,
  },
  uploadPressed: { borderColor: t.ac },
  uploadCircle: {
    width: 56,
    height: 56,
    borderRadius: pill,
    backgroundColor: t.ac,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  uploadArrow: { ...display(26), color: t.acInk },
  uploadTitle: { fontSize: 16, fontFamily: fonts.bold, color: t.ink },
  uploadHint: { fontSize: 13, fontFamily: fonts.medium, color: t.mut },

  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  toggleLabel: { fontSize: 14, fontFamily: fonts.bold, color: t.ink },
  toggleHint: { fontSize: 12, lineHeight: 17, fontFamily: fonts.medium, color: t.mut, marginTop: 3 },

  errorText: { fontSize: 13, fontFamily: fonts.semibold, color: t.neg },

  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  resultIcon: { width: 40, height: 40, borderRadius: pill, alignItems: 'center', justifyContent: 'center' },
  resultIconText: { fontSize: 18, fontFamily: fonts.extrabold },
  resultName: { fontSize: 15, fontFamily: fonts.bold, color: t.ink },
  resultSub: { fontSize: 12, fontFamily: fonts.medium, color: t.mut, marginTop: 2 },
  dots: { gap: 8 },
  dotRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 8, height: 8, borderRadius: pill },
  dotText: { fontSize: 13, fontFamily: fonts.medium, color: t.ink },
  resultActions: { flexDirection: 'row', gap: 10 },

  warningTitle: { fontSize: 14, fontFamily: fonts.bold, color: t.warn },
  warningText: { fontSize: 12, lineHeight: 17, fontFamily: fonts.medium, color: t.mut },
  warningList: { gap: 4 },
  warningItem: { fontSize: 10.5, lineHeight: 15, fontFamily: MONO, color: t.ink },

  how: { gap: 12, marginTop: 4 },
  howTitle: { ...display(20), color: t.ink },
  howRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  howNumber: { width: 28, height: 28, borderRadius: pill, backgroundColor: t.sf2, alignItems: 'center', justifyContent: 'center' },
  howNumberText: { fontSize: 12, fontFamily: fonts.extrabold, color: t.ink },
  howText: { flex: 1, fontSize: 14, lineHeight: 20, fontFamily: fonts.medium, color: t.ink },
  howNote: { fontSize: 12, lineHeight: 17, fontFamily: fonts.medium, color: t.mut },
}));
