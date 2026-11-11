import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, type TextInputInstance } from 'react-native';

import { Button } from '@/components/button';
import { FormScreen } from '@/components/form-screen';
import { TextField } from '@/components/text-field';
import { colors } from '@/constants/theme';
import { useSession } from '@/contexts/session';
import { getErrorMessage } from '@/services/api';

export default function Login() {
  const { signIn } = useSession();
  const passwordRef = useRef<TextInputInstance>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    if (!email.trim() || !password) {
      setError('Preencha e-mail e senha.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await signIn(email, password);
      // Sucesso: o RootNavigator troca para o Início sozinho.
    } catch (e) {
      setError(getErrorMessage(e));
      setLoading(false);
    }
  }

  return (
    <FormScreen title="Entrar" subtitle="Seu planejamento financeiro, semana a semana.">
      <TextField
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
      />
      <TextField
        ref={passwordRef}
        label="Senha"
        value={password}
        onChangeText={setPassword}
        placeholder="Sua senha"
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={handleSubmit}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button title="Entrar" onPress={handleSubmit} loading={loading} />

      <Text style={styles.footer}>
        Ainda não tem conta?{' '}
        <Link href="/cadastro" style={styles.link}>
          Cadastre-se
        </Link>
      </Text>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.red, fontSize: 14 },
  footer: { textAlign: 'center', color: colors.textSecondary, fontSize: 15, marginTop: 8 },
  link: { color: colors.primary, fontWeight: '600' },
});
