import { router } from 'expo-router';
import { Tabs } from 'expo-router/tabs';

import { TabBar } from '@/components/tab-bar';
import { colors } from '@/constants/theme';

// Área logada: tab bar do protótipo com 5 itens (Início, Transações, +, Metas, Perfil).
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background } }}
      tabBar={(props) => <TabBar {...props} onAddPress={() => router.push('/transacao/nova')} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="transacoes" />
      <Tabs.Screen name="metas" />
      <Tabs.Screen name="perfil" />
    </Tabs>
  );
}
