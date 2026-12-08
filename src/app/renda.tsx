// Perfil → Renda semanal: editar nome e renda (PUT /api/users/me).
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles } from '@/contexts/theme';
import { BackHeader } from '@/components/back-header';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { KeyboardScreen } from '@/components/keyboard-screen';
import { MoneyField } from '@/components/money-field';
import { TextField } from '@/components/text-field';
import { fonts } from '@/constants/theme';
import { useSession } from '@/contexts/session';
import { useToast } from '@/contexts/toast';
import { getErrorMessage } from '@/services/api';
import { updateMe, type User } from '@/services/auth';
import { budgetKeys } from '@/services/budgets';
import { suggestionKeys } from '@/services/suggestions';
import { parseMoney, toMoneyInput } from '@/utils/money';

export default function Renda() {
  const { session } = useSession();
  if (!session) return null;
  return <RendaForm user={session.user} />;
}

function RendaForm({ user }: { user: User }) {
  const styles = useStyles();
  const { updateUser } = useSession();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const { show } = useToast();

  const [name, setName] = useState(user.name);
  const [income, setIncome] = useState(toMoneyInput(user.weeklyIncome));
  const [errors, setErrors] = useState<{ name?: string; income?: string }>({});

  const save = useMutation({
    mutationFn: updateMe,
    onSuccess: async (updated) => {
      await updateUser(updated);
      // O orçamento da semana atual passa a usar a nova renda.
      void queryClient.invalidateQueries({ queryKey: budgetKeys.all });
      void queryClient.invalidateQueries({ queryKey: suggestionKeys.all });
      if (router.canGoBack()) router.back();
      else router.replace('/perfil');
      show('Renda semanal atualizada');
    },
  });

  function handleSave() {
    const value = parseMoney(income);
    const next: { name?: string; income?: string } = {};
    if (!name.trim()) next.name = 'Informe seu nome.';
    if (!(value > 0)) next.income = 'Informe quanto você recebe por semana (maior que zero).';
    setErrors(next);
    if (next.name || next.income) return;
    save.mutate({ name: name.trim(), weeklyIncome: value });
  }

  return (
    <View style={styles.screen}>
      <BackHeader title="Renda semanal" fallbackHref="/perfil" />
      <KeyboardScreen contentStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
        <TextField label="Nome" value={name} onChangeText={setName} autoComplete="name" error={errors.name} />
        <Card gap={12}>
          <MoneyField
            label="Renda semanal (R$)"
            size={48}
            value={income}
            onChangeText={setIncome}
            placeholder="500,00"
            error={errors.income}
          />
          <Text style={styles.hint}>
            A renda semanal é o orçamento de cada semana. A mudança vale a partir desta semana; as semanas encerradas não
            mudam.
          </Text>
        </Card>
        {save.isError ? <Text style={styles.error}>{getErrorMessage(save.error)}</Text> : null}
        <Button title="Salvar" onPress={handleSave} loading={save.isPending} />
      </KeyboardScreen>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  content: { paddingHorizontal: 20, paddingTop: 4, gap: 18 },
  hint: { fontSize: 13, lineHeight: 19, fontFamily: fonts.medium, color: t.mut },
  error: { fontSize: 13, fontFamily: fonts.semibold, color: t.neg, textAlign: 'center' },
}));
