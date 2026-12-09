// Nova Transação (botão + e atalho "Adicionar"). Com ?id=..., a mesma tela edita uma transação.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles, useTheme } from '@/contexts/theme';
import { BackHeader } from '@/components/back-header';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { CategoryPicker } from '@/components/category-picker';
import { CategoryReason } from '@/components/category-reason';
import { Chip } from '@/components/chip';
import { DateField } from '@/components/date-field';
import { IncomeOriginPicker, incomeOriginIds } from '@/components/income-origin-picker';
import { KeyboardScreen } from '@/components/keyboard-screen';
import { MoneyField } from '@/components/money-field';
import { Segmented } from '@/components/segmented';
import { TextField } from '@/components/text-field';
import { display, fonts, pill } from '@/constants/theme';
import { useSession } from '@/contexts/session';
import { useToast } from '@/contexts/toast';
import { getErrorMessage } from '@/services/api';
import { budgetKeys } from '@/services/budgets';
import { getCategories } from '@/services/categories';
import { goalKeys } from '@/services/goals';
import { categorizeKeys, type CategorizeResult } from '@/services/imports';
import {
  createTransaction,
  deleteTransaction,
  getTransaction,
  getTransactions,
  transactionKeys,
  updateTransaction,
  type Transaction,
  type TransactionFilter,
  type TransactionInput,
  type TransactionType,
} from '@/services/transactions';
import { addDays, formatFullDate, formatShortDate, formatWeekRange, fromIsoDate, todayIso, weekStartOf } from '@/utils/date';
import { formatMoney, parseMoney, toMoneyInput } from '@/utils/money';

export default function NovaTransacao() {
  const styles = useStyles();
  const { theme } = useTheme();
  // ?tipo=income: "Registrar receita" (tela vazia de Transações) já abre em Receita.
  const { id, tipo } = useLocalSearchParams<{ id?: string; tipo?: string }>();
  const existing = useQuery({
    queryKey: transactionKeys.detail(id ?? ''),
    queryFn: () => getTransaction(id!),
    enabled: !!id,
  });

  if (!id) return <TransactionForm defaults={toFormValues(undefined, tipo)} />;

  if (existing.data && existing.data.goalId !== null) {
    return <DepositTransaction transaction={existing.data} goalId={existing.data.goalId} />;
  }

  return existing.data ? (
    <TransactionForm transactionId={existing.data.id} defaults={toFormValues(existing.data)} origin={existing.data} />
  ) : (
    <View style={styles.screen}>
      <BackHeader title="Editar Transação" fallbackHref="/transacoes" />
      {existing.isError ? (
        <Text style={styles.loadError}>{getErrorMessage(existing.error)}</Text>
      ) : (
        <ActivityIndicator style={styles.loading} color={theme.ink} />
      )}
    </View>
  );
}

/**
 * Lançamento criado por um aporte em meta. Não é editável (a meta e a semana ficariam diferentes);
 * excluir desfaz o aporte: o valor sai da meta e volta para o saldo da semana.
 */
function DepositTransaction({ transaction, goalId }: { transaction: Transaction; goalId: string }) {
  const styles = useStyles();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const { show } = useToast();

  const remove = useMutation({
    mutationFn: () => deleteTransaction(transaction.id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: transactionKeys.all });
      void queryClient.invalidateQueries({ queryKey: budgetKeys.all });
      void queryClient.invalidateQueries({ queryKey: goalKeys.all });
      if (router.canGoBack()) router.back();
      else router.replace('/transacoes');
      show('Aporte desfeito');
    },
    onError: (e) => Alert.alert('Não foi possível excluir', getErrorMessage(e)),
  });

  function confirmUndo() {
    Alert.alert(
      'Desfazer aporte',
      `${formatMoney(transaction.amount)} vão sair da meta e voltar para o saldo da semana.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Desfazer aporte', style: 'destructive', onPress: () => remove.mutate() },
      ],
    );
  }

  return (
    <View style={styles.screen}>
      <BackHeader title="Aporte em meta" fallbackHref="/transacoes" />
      <View style={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <Card gap={6} style={styles.depositCard}>
          <View style={styles.depositTile}>
            <Text style={styles.depositEmoji}>💰</Text>
          </View>
          <Text style={styles.depositTitle}>{transaction.description}</Text>
          <Text style={styles.depositAmount}>−{formatMoney(transaction.amount)}</Text>
          <Text style={styles.depositDate}>{formatFullDate(transaction.date)}</Text>
        </Card>
        <Text style={styles.depositInfo}>
          Este lançamento foi criado quando você guardou dinheiro na meta, por isso ele desconta do saldo da semana.
          Ele não pode ser editado; para corrigir, desfaça o aporte e guarde de novo.
        </Text>
        <Button
          title="Ver meta"
          variant="secondary"
          onPress={() => router.push({ pathname: '/meta/[id]', params: { id: goalId } })}
        />
        <Button title="Desfazer aporte" variant="danger" onPress={confirmUndo} loading={remove.isPending} />
      </View>
    </View>
  );
}

type Errors = Partial<Record<'description' | 'amount', string>>;

type FormValues = {
  type: TransactionType;
  description: string;
  amount: string;
  date: string;
  categoryId: string | null;
  notes: string;
};

// Valores iniciais montados fora do componente: o React Compiler (app.json → reactCompiler)
// gerava `initial.date` sem o "?." quando o componente lia campos opcionais de `initial`,
// e a tela quebrava ao criar uma transação nova ("Cannot read property 'date' of undefined").
function toFormValues(t?: Transaction, tipo?: string): FormValues {
  if (!t) {
    const type: TransactionType = tipo === 'income' ? 'income' : 'expense';
    return { type, description: '', amount: '', date: todayIso(), categoryId: null, notes: '' };
  }
  return {
    type: t.type,
    description: t.description,
    amount: toMoneyInput(t.amount),
    date: t.date,
    categoryId: t.category ? t.category.id : null,
    notes: t.notes ?? '',
  };
}

/** "Quando caiu?": Hoje, Ontem ou outra data (abre o seletor). */
type DateChoice = 'today' | 'yesterday' | 'other';

function dateChoiceOf(date: string): DateChoice {
  const today = todayIso();
  if (date === today) return 'today';
  if (date === addDays(today, -1)) return 'yesterday';
  return 'other';
}

const TYPE_OPTIONS: { value: TransactionType; label: string }[] = [
  { value: 'expense', label: 'Despesa' },
  { value: 'income', label: 'Receita' },
];

type FormProps = {
  transactionId?: string;
  defaults: FormValues;
  /** Transação sendo editada: se veio do extrato (ou foi categorizada sozinha), mostra o texto original e o motivo. */
  origin?: Transaction;
};

function TransactionForm({ transactionId, defaults, origin }: FormProps) {
  const styles = useStyles();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const { show } = useToast();
  const descriptionRef = useRef<TextInputInstance>(null);
  const editing = transactionId !== undefined;

  const categories = useQuery({ queryKey: ['categories'], queryFn: getCategories });

  const [type, setType] = useState<TransactionType>(defaults.type);
  const [description, setDescription] = useState(defaults.description);
  const [amount, setAmount] = useState(defaults.amount);
  const [date, setDate] = useState(defaults.date);
  const [categoryId, setCategoryId] = useState<string | null>(defaults.categoryId);
  const [notes, setNotes] = useState(defaults.notes);
  const [errors, setErrors] = useState<Errors>({});
  const [dateChoice, setDateChoice] = useState<DateChoice>(dateChoiceOf(defaults.date));
  const [showNotes, setShowNotes] = useState(defaults.notes !== '');
  const isIncome = type === 'income';
  // Trocar a categoria aqui faz o motivo da IA/regra deixar de valer (o servidor apaga ao salvar).
  const categoryChanged = categoryId !== defaults.categoryId;
  const showOrigin = origin !== undefined && (origin.source !== 'manual' || origin.categoryReason !== null);

  // Ao trocar para Receita, uma categoria de despesa não faz sentido: limpa (a pessoa escolhe a origem).
  function changeType(next: TransactionType) {
    if (next === 'income' && categoryId && !incomeOriginIds(categories.data).includes(categoryId)) setCategoryId(null);
    setType(next);
  }

  function chooseDate(choice: DateChoice) {
    setDateChoice(choice);
    if (choice === 'today') setDate(todayIso());
    if (choice === 'yesterday') setDate(addDays(todayIso(), -1));
  }

  // O trigger do banco recalcula o gasto da semana; aqui só relemos orçamento e listas.
  function refreshAndClose(message: string) {
    void queryClient.invalidateQueries({ queryKey: transactionKeys.all });
    void queryClient.invalidateQueries({ queryKey: budgetKeys.all });
    if (router.canGoBack()) router.back();
    else router.replace('/transacoes');
    show(message);
  }

  const save = useMutation({
    mutationFn: (input: TransactionInput) =>
      transactionId !== undefined ? updateTransaction(transactionId, input) : createTransaction(input),
    onSuccess: (saved) => {
      // Se veio da tela Categorização, a correção aparece lá na hora (marcada como "você").
      queryClient.setQueryData<CategorizeResult | null>(categorizeKeys.last, (old) =>
        old
          ? {
              ...old,
              transactions: old.transactions.map((c) =>
                c.transaction.id === saved.id ? { transaction: saved, source: 'manual' } : c,
              ),
            }
          : old,
      );
      refreshAndClose(editing ? 'Alterações salvas' : saved.type === 'income' ? 'Entrada registrada' : 'Transação salva');
    },
  });

  const remove = useMutation({
    mutationFn: () => deleteTransaction(transactionId!),
    onSuccess: () => refreshAndClose('Transação excluída'),
    onError: (e) => Alert.alert('Não foi possível excluir', getErrorMessage(e)),
  });

  function handleSave() {
    const value = parseMoney(amount);
    const next: Errors = {};
    if (!description.trim()) next.description = isIncome ? 'Diga de quem ou de quê veio.' : 'Informe uma descrição.';
    if (!(value > 0)) next.amount = 'Informe um valor maior que zero (ex.: 32,90).';
    setErrors(next);
    if (!amount.trim()) show('Informe o valor da transação');
    if (Object.keys(next).length > 0) return;

    save.mutate({
      description: description.trim(),
      amount: value,
      date,
      type,
      categoryId,
      notes: notes.trim() || null,
    });
  }

  function confirmDelete() {
    Alert.alert('Excluir transação', `Excluir "${defaults.description}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => remove.mutate() },
    ]);
  }

  return (
    <View style={styles.screen}>
      <BackHeader title={editing ? 'Editar Transação' : 'Nova Transação'} fallbackHref="/" />
      <KeyboardScreen contentStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <Segmented options={TYPE_OPTIONS} value={type} onChange={changeType} />

        <View style={styles.amount}>
          <MoneyField
            label={isIncome ? 'Quanto entrou?' : 'Valor (R$)'}
            prefix={isIncome ? '+ R$' : 'R$'}
            color={isIncome && parseMoney(amount) > 0 ? theme.pos : undefined}
            size={56}
            align="center"
            value={amount}
            onChangeText={setAmount}
            autoFocus={!editing}
            returnKeyType="next"
            onSubmitEditing={() => descriptionRef.current?.focus()}
            error={errors.amount}
          />
        </View>

        {showOrigin ? (
          <CategoryReason
            source={categoryChanged ? (categoryId ? 'manual' : null) : origin.categorySource}
            reason={categoryChanged ? null : origin.categoryReason}
            statement={origin.description}
          />
        ) : null}

        {isIncome ? (
          <>
            <IncomeOriginPicker categories={categories.data} value={categoryId} onChange={setCategoryId} />
            <TextField
              ref={descriptionRef}
              label="De quem ou de quê?"
              value={description}
              onChangeText={setDescription}
              placeholder="Ex: Salário da loja, PIX da Ana"
              error={errors.description}
            />
            <View style={styles.group}>
              <Text style={styles.label}>Quando caiu?</Text>
              <View style={styles.chips}>
                <Chip label={`Hoje · ${formatShortDate(todayIso())}`} selected={dateChoice === 'today'} onPress={() => chooseDate('today')} />
                <Chip label="Ontem" selected={dateChoice === 'yesterday'} onPress={() => chooseDate('yesterday')} />
                <Chip label="Outra data" selected={dateChoice === 'other'} onPress={() => chooseDate('other')} />
              </View>
              {dateChoice === 'other' ? (
                <DateField label="Data" value={date} onChange={(d) => d && setDate(d)} maximumDate={fromIsoDate(todayIso())} />
              ) : null}
            </View>
            <IncomeWeekCard date={date} amount={parseMoney(amount)} transactionId={transactionId} />
            {showNotes ? (
              <TextField label="Observações (opcional)" value={notes} onChangeText={setNotes} placeholder="Notas..." multiline />
            ) : (
              <Pressable onPress={() => setShowNotes(true)} hitSlop={8} style={styles.addNotes} accessibilityRole="button">
                <Text style={styles.addNotesText}>+ Adicionar observação</Text>
              </Pressable>
            )}
          </>
        ) : (
          <>
            <TextField
              ref={descriptionRef}
              label="Descrição"
              value={description}
              onChangeText={setDescription}
              placeholder="Ex: Supermercado Big"
              error={errors.description}
            />
            <DateField label="Data" value={date} onChange={(d) => d && setDate(d)} maximumDate={fromIsoDate(todayIso())} />
            <CategoryPicker categories={categories.data} value={categoryId} onChange={setCategoryId} />
            <TextField label="Observações (opcional)" value={notes} onChangeText={setNotes} placeholder="Notas..." multiline />
          </>
        )}

        {save.isError ? <Text style={styles.error}>{getErrorMessage(save.error)}</Text> : null}

        <Button
          title={editing ? 'Salvar Alterações' : isIncome ? 'Registrar entrada' : 'Salvar Transação'}
          onPress={handleSave}
          loading={save.isPending}
        />
        {editing ? <Button title="Excluir transação" variant="danger" onPress={confirmDelete} loading={remove.isPending} /> : null}
      </KeyboardScreen>
    </View>
  );
}

/**
 * Entradas da semana da data escolhida: total antes → depois desta entrada, e o aviso de que receitas
 * não mudam o saldo (o orçamento da semana vem da renda semanal).
 */
function IncomeWeekCard({ date, amount, transactionId }: { date: string; amount: number; transactionId?: string }) {
  const styles = useStyles();
  const { theme } = useTheme();
  const { session } = useSession();
  const weekStart = weekStartOf(date);
  const weekEnd = addDays(weekStart, 6);
  const filter: TransactionFilter = { from: weekStart, to: weekEnd, type: 'income' };
  const incomes = useQuery({ queryKey: transactionKeys.list(filter), queryFn: () => getTransactions(filter) });

  // Editando: a própria entrada não entra no "antes".
  const before = (incomes.data ?? []).filter((t) => t.id !== transactionId).reduce((sum, t) => sum + t.amount, 0);
  const weeklyIncome = session ? session.user.weeklyIncome : 0;
  const isCurrentWeek = weekStart === weekStartOf(todayIso());

  return (
    <Card gap={12} padding={16}>
      <View style={styles.weekHead}>
        <Text style={styles.label}>
          {isCurrentWeek ? 'Entradas desta semana' : `Entradas da semana ${formatWeekRange(weekStart, weekEnd)}`}
        </Text>
        <Text style={styles.weekTotal}>
          {incomes.data ? (amount > 0 ? `${formatMoney(before)} → ${formatMoney(before + amount)}` : formatMoney(before)) : '—'}
        </Text>
      </View>
      <View style={[styles.divider, { backgroundColor: theme.ln }]} />
      <Text style={styles.weekInfo}>
        ⓘ Entradas não mudam o saldo: ele vem da sua renda semanal ({formatMoney(weeklyIncome)}). Aqui você acompanha o
        que entrou de verdade.
      </Text>
    </Card>
  );
}

const useStyles = makeStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  loading: { marginTop: 40 },
  loadError: { fontSize: 13, fontFamily: fonts.semibold, color: t.neg, textAlign: 'center', margin: 20 },
  content: { paddingHorizontal: 20, paddingTop: 4, gap: 18 },
  amount: { paddingVertical: 10 },
  group: { gap: 10 },
  label: { fontSize: 13, fontFamily: fonts.semibold, color: t.mut },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  addNotes: { alignSelf: 'flex-start', paddingVertical: 4 },
  addNotesText: { fontSize: 14, fontFamily: fonts.bold, color: t.acTx },
  weekHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' },
  weekTotal: { ...display(17), color: t.pos, fontVariant: ['tabular-nums'] },
  divider: { height: 1 },
  weekInfo: { fontSize: 12.5, lineHeight: 19, fontFamily: fonts.medium, color: t.mut },
  error: { fontSize: 13, fontFamily: fonts.semibold, color: t.neg, textAlign: 'center' },
  depositCard: { alignItems: 'center', paddingVertical: 24 },
  depositTile: { width: 64, height: 64, borderRadius: pill, backgroundColor: t.sf2, alignItems: 'center', justifyContent: 'center' },
  depositEmoji: { fontSize: 30 },
  depositTitle: { fontSize: 16, fontFamily: fonts.bold, color: t.ink, textAlign: 'center', marginTop: 6 },
  depositAmount: { ...display(34), color: t.ink },
  depositDate: { fontSize: 12, fontFamily: fonts.medium, color: t.mut },
  depositInfo: { fontSize: 13, lineHeight: 20, fontFamily: fonts.medium, color: t.mut },
}));
