// Nova Meta. Com ?id=..., a mesma tela edita a meta.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/back-header';
import { Button } from '@/components/button';
import { DateField } from '@/components/date-field';
import { KeyboardScreen } from '@/components/keyboard-screen';
import { TextField } from '@/components/text-field';
import { colors, fonts, radiusSm } from '@/constants/theme';
import { getErrorMessage } from '@/services/api';
import { createGoal, getGoal, GOAL_EMOJIS, goalKeys, updateGoal, type Goal, type GoalInput } from '@/services/goals';
import { fromIsoDate, todayIso } from '@/utils/date';
import { parseMoney, toMoneyInput } from '@/utils/money';

export default function NovaMeta() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useQuery({ queryKey: goalKeys.detail(id ?? ''), queryFn: () => getGoal(id!), enabled: !!id });

  if (!id) return <GoalForm defaults={toFormValues()} />;

  return existing.data ? (
    <GoalForm goalId={existing.data.id} defaults={toFormValues(existing.data)} />
  ) : (
    <View style={styles.screen}>
      <BackHeader title="Editar Meta" fallbackHref="/metas" />
      {existing.isError ? (
        <Text style={styles.error}>{getErrorMessage(existing.error)}</Text>
      ) : (
        <ActivityIndicator style={styles.loading} color={colors.primary} />
      )}
    </View>
  );
}

type Errors = Partial<Record<'title' | 'target', string>>;

type FormValues = { title: string; target: string; deadline: string | null; description: string; emoji: string };

// Montado fora do componente pelo mesmo motivo de transacao/nova.tsx (bug do React Compiler
// com campos opcionais de uma prop que pode não existir).
function toFormValues(g?: Goal): FormValues {
  if (!g) return { title: '', target: '', deadline: null, description: '', emoji: GOAL_EMOJIS[0] };
  return {
    title: g.title,
    target: toMoneyInput(g.targetAmount),
    deadline: g.deadline,
    description: g.description ?? '',
    emoji: g.emoji,
  };
}

function GoalForm({ goalId, defaults }: { goalId?: string; defaults: FormValues }) {
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const editing = goalId !== undefined;

  const [title, setTitle] = useState(defaults.title);
  const [target, setTarget] = useState(defaults.target);
  const [deadline, setDeadline] = useState<string | null>(defaults.deadline);
  const [description, setDescription] = useState(defaults.description);
  const [emoji, setEmoji] = useState(defaults.emoji);
  const [errors, setErrors] = useState<Errors>({});

  const save = useMutation({
    mutationFn: (input: GoalInput) => (goalId !== undefined ? updateGoal(goalId, input) : createGoal(input)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: goalKeys.all });
      if (router.canGoBack()) router.back();
      else router.replace('/metas');
    },
  });

  function handleSave() {
    const value = parseMoney(target);
    const next: Errors = {};
    if (!title.trim()) next.title = 'Dê um nome para a meta.';
    if (!(value > 0)) next.target = 'Informe o valor que você quer juntar (ex.: 1.500,00).';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    save.mutate({
      title: title.trim(),
      targetAmount: value,
      deadline,
      description: description.trim() || null,
      emoji,
    });
  }

  // Emojis do protótipo + o da meta, caso tenha sido criado com outro.
  const emojiOptions = GOAL_EMOJIS.includes(emoji) ? GOAL_EMOJIS : [emoji, ...GOAL_EMOJIS];

  return (
    <View style={styles.screen}>
      <BackHeader title={editing ? 'Editar Meta' : 'Nova Meta'} fallbackHref="/metas" />
      <KeyboardScreen contentStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <TextField
          label="Qual é a meta?"
          value={title}
          onChangeText={setTitle}
          placeholder="Ex: Viagem para Gramado"
          error={errors.title}
        />
        <TextField
          label="Valor alvo (R$)"
          value={target}
          onChangeText={setTarget}
          placeholder="1.500,00"
          keyboardType="decimal-pad"
          style={styles.targetInput}
          error={errors.target}
        />
        <DateField
          label="Até quando você quer juntar? (opcional)"
          hint="Com uma data, o SextouIA mostra quanto guardar por semana."
          value={deadline}
          onChange={setDeadline}
          minimumDate={fromIsoDate(todayIso())}
          optional
        />
        <TextField
          label="Descrição (opcional)"
          value={description}
          onChangeText={setDescription}
          placeholder="Por que essa meta é importante?"
          multiline
        />

        <View>
          <Text style={styles.label}>Escolha um emoji</Text>
          <View style={styles.emojis}>
            {emojiOptions.map((e) => {
              const selected = e === emoji;
              return (
                <Pressable
                  key={e}
                  onPress={() => setEmoji(e)}
                  style={[styles.emojiOption, selected && styles.emojiSelected]}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}>
                  <Text style={styles.emoji}>{e}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {save.isError ? <Text style={styles.error}>{getErrorMessage(save.error)}</Text> : null}

        <Button title={editing ? 'Salvar Alterações' : 'Criar Meta 🎯'} onPress={handleSave} loading={save.isPending} />
      </KeyboardScreen>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  loading: { marginTop: 40 },
  content: { paddingHorizontal: 20, paddingTop: 12, gap: 16 },
  targetInput: { fontSize: 20, fontFamily: fonts.bold },
  label: { fontSize: 12, fontFamily: fonts.semibold, color: colors.textSecondary, marginBottom: 6 },
  emojis: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
  emojiOption: { padding: 6, borderRadius: radiusSm },
  emojiSelected: { backgroundColor: colors.primaryLight },
  emoji: { fontSize: 28 },
  error: { fontSize: 13, fontFamily: fonts.medium, color: colors.red, textAlign: 'center', margin: 8 },
});
