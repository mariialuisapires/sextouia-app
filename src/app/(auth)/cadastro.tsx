import { useRef, useState } from 'react';
import { Text, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles, useTheme } from '@/contexts/theme';
import { BackHeader } from '@/components/back-header';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { KeyboardScreen } from '@/components/keyboard-screen';
import { MoneyField } from '@/components/money-field';
import { Overline } from '@/components/overline';
import { TextField } from '@/components/text-field';
import { display, fonts } from '@/constants/theme';
import { useSession } from '@/contexts/session';
import { getErrorMessage } from '@/services/api';
import { parseMoney } from '@/utils/money';

type Field = 'name' | 'email' | 'password' | 'weeklyIncome';
type FieldErrors = Partial<Record<Field, string>>;

export default function Cadastro() {
  const styles = useStyles();
  const { theme } = useTheme();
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

  return (
    <View style={styles.screen}>
      <BackHeader fallbackHref="/login" />
      <KeyboardScreen contentStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}>
        <View style={styles.heading}>
          <Overline color={theme.acTx}>Passo 1 de 1</Overline>
          <Text style={styles.title} accessibilityRole="header">
            Criar Conta
          </Text>
        </View>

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
          placeholder="voce@email.com"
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

        <Card gap={10}>
          <MoneyField
            ref={incomeRef}
            label="Renda semanal (R$)"
            size={40}
            value={income}
            onChangeText={setIncome}
            placeholder="500,00"
            error={fieldErrors.weeklyIncome}
          />
          <Text style={styles.note}>A renda semanal vira o orçamento de cada semana, de segunda a domingo.</Text>
        </Card>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Button title="Criar minha conta" onPress={handleSubmit} loading={loading} style={styles.submit} />
      </KeyboardScreen>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  content: { paddingHorizontal: 20, paddingTop: 4, gap: 18 },
  heading: { gap: 8 },
  title: { ...display(40, 44), color: t.ink },
  note: { fontSize: 13, lineHeight: 19, fontFamily: fonts.medium, color: t.mut },
  error: { fontSize: 13, fontFamily: fonts.semibold, color: t.neg, textAlign: 'center' },
  submit: { marginTop: 4 },
}));
