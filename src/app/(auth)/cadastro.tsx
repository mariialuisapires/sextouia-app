import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, type TextInputInstance } from 'react-native';

import { Button } from '@/components/button';
import { FormScreen } from '@/components/form-screen';
import { TextField } from '@/components/text-field';
import { colors } from '@/constants/theme';
import { useSession } from '@/contexts/session';
import { getErrorMessage } from '@/services/api';
import { parseMoney } from '@/utils/money';

type Field = 'name' | 'email' | 'password' | 'weeklyIncome';
type FieldErrors = Partial<Record<Field, string>>;

export default function Cadastro() {
  const { signUp } = useSession();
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
    const weeklyIncome = parseMoney(income);
    if (!(weeklyIncome > 0)) errors.weeklyIncome = 'Informe quanto você recebe por semana (maior que zero).';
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

  return (
    <FormScreen title="Criar conta" subtitle="Leva menos de um minuto.">
      <TextField
        label="Nome"
        value={name}
        onChangeText={setName}
        placeholder="Como quer ser chamada(o)?"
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
        placeholder="voce@exemplo.com"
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
        placeholder="Mínimo de 8 caracteres"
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
        placeholder="Ex.: 350,00"
        keyboardType="decimal-pad"
        error={fieldErrors.weeklyIncome}
      />
      <Text style={styles.hint}>É a base do seu orçamento de cada semana. Dá para mudar depois no Perfil.</Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button title="Criar conta" onPress={handleSubmit} loading={loading} />

      <Text style={styles.footer}>
        Já tem conta?{' '}
        <Text style={styles.link} onPress={() => (router.canGoBack() ? router.back() : router.replace('/login'))}>
          Entrar
        </Text>
      </Text>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  hint: { color: colors.textMuted, fontSize: 13, marginTop: -8 },
  error: { color: colors.red, fontSize: 14 },
  footer: { textAlign: 'center', color: colors.textSecondary, fontSize: 15, marginTop: 8 },
  link: { color: colors.primary, fontWeight: '600' },
});
