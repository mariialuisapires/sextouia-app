// Nova Transação (botão + e atalho "Adicionar"). Com ?id=..., a mesma tela edita uma transação.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/back-header';
import { Button } from '@/components/button';
import { CategoryPicker } from '@/components/category-picker';
import { DateField } from '@/components/date-field';
import { KeyboardScreen } from '@/components/keyboard-screen';
import { TextField } from '@/components/text-field';
import { colors, fonts, radiusSm } from '@/constants/theme';
import { getErrorMessage } from '@/services/api';
import { budgetKeys } from '@/services/budgets';
import { getCategories } from '@/services/categories';
import {
  createTransaction,
  deleteTransaction,
  getTransaction,
  transactionKeys,
  updateTransaction,
  type Transaction,
  type TransactionInput,
  type TransactionType,
} from '@/services/transactions';
import { fromIsoDate, todayIso } from '@/utils/date';
import { parseMoney, toMoneyInput } from '@/utils/money';

export default function NovaTransacao() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useQuery({
    queryKey: transactionKeys.detail(id ?? ''),
    queryFn: () => getTransaction(id!),
    enabled: !!id,
  });

  if (!id) return <TransactionForm defaults={toFormValues()} />;

  return existing.data ? (
    <TransactionForm transactionId={existing.data.id} defaults={toFormValues(existing.data)} />
  ) : (
    <View style={styles.screen}>
      <BackHeader title="Editar Transação" fallbackHref="/transacoes" />
      {existing.isError ? (
        <Text style={styles.loadError}>{getErrorMessage(existing.error)}</Text>
      ) : (
        <ActivityIndicator style={styles.loading} color={colors.primary} />
      )}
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
function toFormValues(t?: Transaction): FormValues {
  if (!t) {
    return { type: 'expense', description: '', amount: '', date: todayIso(), categoryId: null, notes: '' };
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

function TransactionForm({ transactionId, defaults }: { transactionId?: string; defaults: FormValues }) {
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const amountRef = useRef<TextInputInstance>(null);
  const editing = transactionId !== undefined;

  const categories = useQuery({ queryKey: ['categories'], queryFn: getCategories });

  const [type, setType] = useState<TransactionType>(defaults.type);
  const [description, setDescription] = useState(defaults.description);
  const [amount, setAmount] = useState(defaults.amount);
  const [date, setDate] = useState(defaults.date);
  const [categoryId, setCategoryId] = useState<string | null>(defaults.categoryId);
  const [notes, setNotes] = useState(defaults.notes);
  const [errors, setErrors] = useState<Errors>({});

  // O trigger do banco recalcula o gasto da semana; aqui só relemos orçamento e listas.
  function refreshAndClose() {
    void queryClient.invalidateQueries({ queryKey: transactionKeys.all });
    void queryClient.invalidateQueries({ queryKey: budgetKeys.all });
    if (router.canGoBack()) router.back();
    else router.replace('/transacoes');
  }

  const save = useMutation({
    mutationFn: (input: TransactionInput) =>
      transactionId !== undefined ? updateTransaction(transactionId, input) : createTransaction(input),
    onSuccess: refreshAndClose,
  });

  const remove = useMutation({
    mutationFn: () => deleteTransaction(transactionId!),
    onSuccess: refreshAndClose,
    onError: (e) => Alert.alert('Não foi possível excluir', getErrorMessage(e)),
  });

  function handleSave() {
    const value = parseMoney(amount);
    const next: Errors = {};
    if (!description.trim()) next.description = 'Informe uma descrição.';
    if (!(value > 0)) next.amount = 'Informe um valor maior que zero (ex.: 32,90).';
    setErrors(next);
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
        <View style={styles.typeRow}>
          <TypeButton label="💸 Despesa" active={type === 'expense'} onPress={() => setType('expense')} />
          <TypeButton label="💰 Receita" active={type === 'income'} onPress={() => setType('income')} />
        </View>

        <TextField
          label="Descrição"
          value={description}
          onChangeText={setDescription}
          placeholder="Ex: Supermercado Big"
          returnKeyType="next"
          onSubmitEditing={() => amountRef.current?.focus()}
          error={errors.description}
        />
        <TextField
          ref={amountRef}
          label="Valor (R$)"
          value={amount}
          onChangeText={setAmount}
          placeholder="0,00"
          keyboardType="decimal-pad"
          style={styles.amountInput}
          error={errors.amount}
        />
        <DateField label="Data" value={date} onChange={(d) => d && setDate(d)} maximumDate={fromIsoDate(todayIso())} />
        <CategoryPicker categories={categories.data} value={categoryId} onChange={setCategoryId} />
        <TextField label="Observações (opcional)" value={notes} onChangeText={setNotes} placeholder="Notas..." multiline />

        {save.isError ? <Text style={styles.error}>{getErrorMessage(save.error)}</Text> : null}

        <Button title={editing ? 'Salvar Alterações' : 'Salvar Transação'} onPress={handleSave} loading={save.isPending} />
        {editing ? <Button title="Excluir transação" variant="danger" onPress={confirmDelete} loading={remove.isPending} /> : null}
      </KeyboardScreen>
    </View>
  );
}

function TypeButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.typeButton, active ? styles.typeActive : styles.typeInactive]}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}>
      <Text style={[styles.typeText, active && styles.typeTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  loading: { marginTop: 40 },
  loadError: { fontSize: 13, fontFamily: fonts.medium, color: colors.red, textAlign: 'center', margin: 20 },
  content: { paddingHorizontal: 20, paddingTop: 12, gap: 16 },
  typeRow: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  typeButton: { flex: 1, paddingVertical: 12, borderRadius: radiusSm, alignItems: 'center' },
  typeActive: { backgroundColor: colors.primary },
  typeInactive: { borderWidth: 2, borderColor: colors.primary },
  typeText: { fontSize: 13, fontFamily: fonts.bold, color: colors.primary },
  typeTextActive: { color: colors.surface },
  amountInput: { fontSize: 24, fontFamily: fonts.bold },
  error: { fontSize: 13, fontFamily: fonts.medium, color: colors.red, textAlign: 'center' },
});
