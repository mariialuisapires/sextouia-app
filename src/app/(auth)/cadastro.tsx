import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { KeyboardScreen } from '@/components/keyboard-screen';
import { TextField } from '@/components/text-field';
import { colors, fonts } from '@/constants/theme';
import { useSession } from '@/contexts/session';
import { getErrorMessage } from '@/services/api';
import { parseMoney } from '@/utils/money';

type Field = 'name' | 'email' | 'password' | 'weeklyIncome';
type FieldErrors = Partial<Record<Field, string>>;

export default function Cadastro() {
  const { signUp } = useSession();
  const insets = useSafeAreaInsets();
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const incomeRef = useRef<TextInputInstance>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [income, setIncome] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    if (!name.trim()) errors.name = 'Informe seu nome.';
    if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(email.trim())) errors.email = 'E-mail inválido.';
    if (password.length < 8) errors.password = 'A senha precisa ter pelo menos 8 caracteres.';
    if (!(parseMoney(income) > 0)) errors.weeklyIncome = 'Informe quanto você recebe por semana (maior que zero).';
    return errors;
  }

  async function handleSubmit() {
    const errors = validate();
    setFieldErrors(errors);
    setError(null);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    try {
      await signUp({ name: name.trim(), email: email.trim(), password, weeklyIncome: parseMoney(income) });
      // Sucesso: a conta já entra logada e o RootNavigator troca para o Início.
    } catch (e) {
      setError(getErrorMessage(e));
      setLoading(false);
    }
  }

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/login');
  }

  return (
    <KeyboardScreen contentStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }}>
      <View style={styles.backRow}>
        <Pressable onPress={goBack} style={styles.backButton} accessibilityRole="button" accessibilityLabel="Voltar">
          <Text style={styles.backArrow}>←</Text>
        </Pressable>
        <Text style={styles.backTitle}>Criar Conta</Text>
      </View>

      <Text style={styles.flowLabel}>Passo 1 de 1</Text>

      <View style={styles.form}>
        <TextField
          label="Nome completo"
          value={name}
          onChangeText={setName}
          placeholder="Maria Silva"
          autoComplete="name"
          textContentType="name"
          returnKeyType="next"
          onSubmitEditing={() => emailRef.current?.focus()}
          error={fieldErrors.name}
        />
        <TextField
          ref={emailRef}
          label="E-mail"
          value={email}
          onChangeText={setEmail}
          placeholder="maria@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          error={fieldErrors.email}
        />
        <TextField
          ref={passwordRef}
          label="Senha"
          value={password}
          onChangeText={setPassword}
          placeholder="Mínimo 8 caracteres"
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="next"
          onSubmitEditing={() => incomeRef.current?.focus()}
          error={fieldErrors.password}
        />
        <TextField
          ref={incomeRef}
          label="Renda semanal (R$)"
          value={income}
          onChangeText={setIncome}
          placeholder="500,00"
          keyboardType="decimal-pad"
          error={fieldErrors.weeklyIncome}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Button title="Criar minha conta" onPress={handleSubmit} loading={loading} />
      </View>
    </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingHorizontal: 20 },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: { fontSize: 18, color: colors.text },
  backTitle: { fontSize: 17, fontFamily: fonts.bold, color: colors.text },
  flowLabel: {
    textAlign: 'center',
    fontSize: 11,
    fontFamily: fonts.semibold,
    color: colors.textMuted,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginTop: 16,
    marginBottom: 6,
  },
  form: { paddingHorizontal: 20, paddingVertical: 8, gap: 16 },
  error: { fontSize: 13, fontFamily: fonts.medium, color: colors.red, textAlign: 'center' },
});
