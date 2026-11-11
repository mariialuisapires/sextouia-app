import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { KeyboardScreen } from '@/components/keyboard-screen';
import { TextField } from '@/components/text-field';
import { colors, fonts } from '@/constants/theme';
import { useSession } from '@/contexts/session';
import { useLightStatusBar } from '@/hooks/use-light-status-bar';
import { getErrorMessage } from '@/services/api';
import { showComingSoon } from '@/utils/coming-soon';

export default function Login() {
  const { signIn } = useSession();
  const insets = useSafeAreaInsets();
  const passwordRef = useRef<TextInputInstance>(null);
  useLightStatusBar();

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
    <KeyboardScreen>
      <LinearGradient
        colors={[colors.primary, colors.primaryDark]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.hero, { paddingTop: insets.top + 60 }]}>
        <Text style={styles.logo}>
          Sextou<Text style={styles.logoAccent}>IA</Text>
        </Text>
        <Text style={styles.tagline}>Seu planner financeiro semanal com IA</Text>
      </LinearGradient>

      <View style={styles.form}>
        <TextField
          label="E-mail"
          value={email}
          onChangeText={setEmail}
          placeholder="seu@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
        <View style={styles.gap14} />
        <TextField
          ref={passwordRef}
          label="Senha"
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••"
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={handleSubmit}
        />
        <View style={styles.gap20} />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Button title="Entrar" onPress={handleSubmit} loading={loading} />

        <Link href="/cadastro" style={styles.linkText}>
          Não tem conta? <Text style={styles.linkBold}>Criar conta</Text>
        </Link>
        <Text style={styles.forgot} onPress={() => showComingSoon('A recuperação de senha')}>
          Esqueceu sua senha?
        </Text>
      </View>
    </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  hero: {
    paddingHorizontal: 30,
    paddingBottom: 40,
    alignItems: 'center',
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  logo: { fontSize: 40, fontFamily: fonts.extrabold, letterSpacing: -1, color: colors.surface },
  logoAccent: { color: colors.yellow },
  tagline: { fontSize: 14, fontFamily: fonts.regular, color: colors.surface, opacity: 0.8, marginTop: 6 },
  form: { paddingVertical: 28, paddingHorizontal: 24 },
  gap14: { height: 14 },
  gap20: { height: 20 },
  error: { fontSize: 13, fontFamily: fonts.medium, color: colors.red, marginBottom: 12, textAlign: 'center' },
  linkText: {
    textAlign: 'center',
    fontSize: 13,
    fontFamily: fonts.regular,
    color: colors.textSecondary,
    marginTop: 16,
  },
  linkBold: { fontFamily: fonts.bold, color: colors.primary },
  forgot: {
    textAlign: 'center',
    fontSize: 12,
    fontFamily: fonts.regular,
    color: colors.textMuted,
    marginTop: 10,
  },
});
