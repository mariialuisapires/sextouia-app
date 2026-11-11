import { Tabs } from 'expo-router/tabs';

import { TabBar } from '@/components/tab-bar';
import { colors } from '@/constants/theme';
import { showComingSoon } from '@/utils/coming-soon';

// Área logada: tab bar do protótipo com 5 itens (Início, Transações, +, Metas, Perfil).
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background } }}
      // Sprint 4: o + abre a tela Nova Transação.
      tabBar={(props) => <TabBar {...props} onAddPress={() => showComingSoon('O cadastro de transações pelo app')} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="transacoes" />
      <Tabs.Screen name="metas" />
      <Tabs.Screen name="perfil" />
    </Tabs>
  );
}
