import { router } from 'expo-router';
import { Tabs } from 'expo-router/tabs';

import { TabBar } from '@/components/tab-bar';
import { useTheme } from '@/contexts/theme';

// Área logada: tab bar flutuante com 5 itens (Início, Transações, +, Metas, Perfil).
// A barra fica por cima do conteúdo; cada aba reserva o espaço com useTabBarSpace().
export default function TabsLayout() {
  const { theme } = useTheme();
  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: theme.bg } }}
      tabBar={(props) => <TabBar {...props} onAddPress={() => router.push('/transacao/nova')} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="transacoes" />
      <Tabs.Screen name="metas" />
      <Tabs.Screen name="perfil" />
    </Tabs>
  );
}
