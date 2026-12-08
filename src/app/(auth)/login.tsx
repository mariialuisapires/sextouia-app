import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, Text, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles } from '@/contexts/theme';
import { Button } from '@/components/button';
import { KeyboardScreen } from '@/components/keyboard-screen';
import { TextField } from '@/components/text-field';
import { WeekBars } from '@/components/week-strip';
import { display, fonts } from '@/constants/theme';
import { useSession } from '@/contexts/session';
import { useToast } from '@/contexts/toast';
import { getErrorMessage } from '@/services/api';

export default function Login() {
  const styles = useStyles();
  const { signIn } = useSession();
  const { show } = useToast();
  const insets = useSafeAreaInsets();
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
    <KeyboardScreen contentStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 36 }]}>
      <WeekBars />

      <View style={styles.brand}>
        <View style={styles.wordmark} accessible accessibilityRole="header" accessibilityLabel="SextouIA">
          <Text style={styles.sextou}>Sextou</Text>
          <View style={styles.iaBadge}>
            <Text style={styles.iaText}>IA</Text>
          </View>
        </View>
        <Text style={styles.tagline}>Seu planner financeiro semanal com IA</Text>
      </View>

      <View style={styles.form}>
        <TextField
          label="E-mail"
          value={email}
          onChangeText={setEmail}
          placeholder="voce@email.com"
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
          placeholder="••••••••"
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={handleSubmit}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Button title="Entrar" onPress={handleSubmit} loading={loading} style={styles.submit} />

        <View style={styles.signup}>
          <Text style={styles.muted}>Não tem conta?</Text>
          <Link href="/cadastro" asChild>
            <Pressable hitSlop={12} accessibilityRole="link">
              <Text style={styles.signupLink}>Criar conta</Text>
            </Pressable>
          </Link>
        </View>

        {/* Só um aviso: o SextouIA ainda não envia e-mail de recuperação (trabalho futuro). */}
        <Pressable onPress={() => show('Enviamos um link para seu e-mail')} hitSlop={12} accessibilityRole="button" style={styles.forgot}>
          <Text style={styles.forgotText}>Esqueceu sua senha?</Text>
        </Pressable>
      </View>
    </KeyboardScreen>
  );
}

const useStyles = makeStyles((t) => ({
  content: { paddingHorizontal: 28 },
  brand: { marginTop: 'auto', paddingTop: 40 },
  wordmark: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  sextou: { ...display(78, 80), color: t.ink },
  iaBadge: { backgroundColor: t.ac, borderRadius: 10, paddingVertical: 6, paddingHorizontal: 10, marginTop: 10 },
  iaText: { fontSize: 18, fontFamily: fonts.extrabold, color: t.acInk },
  tagline: { marginTop: 16, maxWidth: 250, fontSize: 17, lineHeight: 25, fontFamily: fonts.medium, color: t.mut },
  form: { marginTop: 36, gap: 14 },
  error: { fontSize: 13, fontFamily: fonts.semibold, color: t.neg, textAlign: 'center' },
  submit: { marginTop: 6 },
  signup: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  muted: { fontSize: 14, fontFamily: fonts.medium, color: t.mut },
  signupLink: { fontSize: 14, fontFamily: fonts.bold, color: t.ink, textDecorationLine: 'underline' },
  forgot: { alignSelf: 'center' },
  forgotText: { fontSize: 13, fontFamily: fonts.medium, color: t.mut },
}));
