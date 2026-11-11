// Sprint 1: tela provisória que prova a conexão celular → API → banco.
// Na Sprint 2 ela dá lugar ao fluxo de login; na Sprint 3, ao Dashboard.
import { useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius } from '@/constants/theme';
import { getCategories } from '@/services/categories';

export default function Index() {
  const { data, isPending, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'SextouIA' }} />

      {isPending ? (
        <ActivityIndicator style={styles.center} color={colors.primary} size="large" />
      ) : isError ? (
        <View style={styles.center}>
          <Text style={styles.errorTitle}>Não consegui falar com a API</Text>
          <Text style={styles.errorText}>{error.message}</Text>
          <Text style={styles.errorText}>URL: {process.env.EXPO_PUBLIC_API_URL ?? '(não definida)'}</Text>
          <Pressable style={styles.button} onPress={() => refetch()}>
            <Text style={styles.buttonText}>Tentar de novo</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(c) => c.id}
          contentContainerStyle={styles.list}
          onRefresh={refetch}
          refreshing={isRefetching}
          ListHeaderComponent={<Text style={styles.header}>{data.length} categorias vindas da API</Text>}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={[styles.dot, { backgroundColor: item.color }]} />
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.icon}>{item.icon}</Text>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 8 },
  list: { padding: 16, gap: 8 },
  header: { color: colors.textSecondary, marginBottom: 8 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    backgroundColor: colors.surface,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dot: { width: 14, height: 14, borderRadius: 7 },
  name: { flex: 1, fontSize: 16, color: colors.text },
  icon: { fontSize: 12, color: colors.textMuted },
  errorTitle: { fontSize: 18, fontWeight: '600', color: colors.red },
  errorText: { color: colors.textSecondary, textAlign: 'center' },
  button: {
    marginTop: 12,
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: colors.primary,
    borderRadius: radius,
  },
  buttonText: { color: colors.surface, fontWeight: '600' },
});
