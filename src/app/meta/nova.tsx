// Nova Meta (tela 10). Com ?id=..., a mesma tela edita a meta.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles, useTheme } from '@/contexts/theme';
import { BackHeader } from '@/components/back-header';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { DateField } from '@/components/date-field';
import { KeyboardScreen } from '@/components/keyboard-screen';
import { MoneyField } from '@/components/money-field';
import { TextField } from '@/components/text-field';
import { fonts, pill } from '@/constants/theme';
import { useToast } from '@/contexts/toast';
import { getErrorMessage } from '@/services/api';
import { createGoal, getGoal, GOAL_EMOJIS, goalKeys, updateGoal, type Goal, type GoalInput } from '@/services/goals';
import { fromIsoDate, todayIso } from '@/utils/date';
import { parseMoney, toMoneyInput } from '@/utils/money';

export default function NovaMeta() {
  const styles = useStyles();
  const { theme } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useQuery({ queryKey: goalKeys.detail(id ?? ''), queryFn: () => getGoal(id!), enabled: !!id });

  if (!id) return <GoalForm defaults={toFormValues()} />;

  return existing.data ? (
    <GoalForm goalId={existing.data.id} defaults={toFormValues(existing.data)} />
  ) : (
    <View style={styles.screen}>
      <BackHeader title="Editar meta" fallbackHref="/metas" />
      {existing.isError ? (
        <Text style={styles.error}>{getErrorMessage(existing.error)}</Text>
      ) : (
        <ActivityIndicator style={styles.loading} color={theme.ink} />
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
  const styles = useStyles();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const { show } = useToast();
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
      show(editing ? 'Meta atualizada' : 'Meta criada');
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
      <BackHeader title={editing ? 'Editar meta' : 'Nova meta'} fallbackHref="/metas" />
      <KeyboardScreen contentStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
        <Card gap={16} style={styles.emojiCard}>
          <View style={styles.preview} accessible accessibilityLabel={`Emoji escolhido: ${emoji}`}>
            <Text style={styles.previewEmoji}>{emoji}</Text>
          </View>
          <View style={styles.emojiGrid}>
            {emojiOptions.map((e) => {
              const selected = e === emoji;
              return (
                <View key={e} style={styles.emojiCell}>
                  <Pressable
                    onPress={() => setEmoji(e)}
                    style={[styles.emojiOption, selected && styles.emojiSelected]}
                    accessibilityRole="button"
                    accessibilityLabel={`Emoji ${e}`}
                    accessibilityState={{ selected }}>
                    <Text style={styles.emoji}>{e}</Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </Card>

        <TextField
          label="Qual é a meta?"
          value={title}
          onChangeText={setTitle}
          placeholder="Ex: Viagem para Gramado"
          error={errors.title}
        />
        <Card>
          <MoneyField
            label="Valor alvo (R$)"
            size={40}
            value={target}
            onChangeText={setTarget}
            placeholder="1.500,00"
            error={errors.target}
          />
        </Card>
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

        {save.isError ? <Text style={styles.error}>{getErrorMessage(save.error)}</Text> : null}

        <Button title={editing ? 'Salvar alterações' : 'Criar meta'} onPress={handleSave} loading={save.isPending} />
      </KeyboardScreen>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  loading: { marginTop: 40 },
  content: { paddingHorizontal: 20, paddingTop: 4, gap: 18 },
  emojiCard: { alignItems: 'center' },
  preview: {
    width: 84,
    height: 84,
    borderRadius: 26,
    backgroundColor: t.ac,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewEmoji: { fontSize: 44 },
  emojiGrid: { flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'stretch' },
  emojiCell: { width: '12.5%', aspectRatio: 1, padding: 2 },
  emojiOption: {
    flex: 1,
    borderRadius: pill,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiSelected: { backgroundColor: t.sf2, borderColor: t.ink },
  emoji: { fontSize: 22 },
  error: { fontSize: 13, fontFamily: fonts.semibold, color: t.neg, textAlign: 'center', margin: 8 },
}));
