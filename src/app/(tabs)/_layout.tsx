import { Stack } from 'expo-router';

import { colors } from '@/constants/theme';

// Área logada. Na Sprint 3 este layout vira a tab bar (Início, Transações, +, Metas, Perfil).
export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  );
}
