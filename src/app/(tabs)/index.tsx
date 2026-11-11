// Sprint 2: Início provisório que mostra a sessão funcionando. Na Sprint 3 vira o Dashboard.
import { useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { colors, radius } from '@/constants/theme';
import { useSession } from '@/contexts/session';
import { getErrorMessage } from '@/services/api';
import { getCategories } from '@/services/categories';
import { formatMoney } from '@/utils/money';

export default function Home() {
  const { session, signOut } = useSession();
  const categories = useQuery({ queryKey: ['categories'], queryFn: getCategories });

  if (!session) return null;
  const { user } = session;
  const firstName = user.name.split(' ')[0];

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Início' }} />

      <Text style={styles.greeting}>Olá, {firstName}!</Text>
      <Text style={styles.subtitle}>Você está logada(o) como {user.email}.</Text>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Renda semanal</Text>
        <Text style={styles.cardValue}>{formatMoney(user.weeklyIncome)}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Categorias disponíveis (rota protegida por JWT)</Text>
        <Text style={styles.cardValue}>
          {categories.isPending
            ? '…'
            : categories.isError
              ? getErrorMessage(categories.error)
              : categories.data.length}
        </Text>
      </View>

      <Button title="Sair" variant="outline" onPress={() => void signOut()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 24, gap: 16 },
  greeting: { fontSize: 28, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 15, color: colors.textSecondary, marginTop: -8 },
  card: {
    padding: 20,
    gap: 6,
    backgroundColor: colors.surface,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardLabel: { fontSize: 14, color: colors.textSecondary },
  cardValue: { fontSize: 24, fontWeight: '700', color: colors.primaryDark },
});
