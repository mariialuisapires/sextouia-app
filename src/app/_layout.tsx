import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/inter';
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { SessionProvider, useSession } from '@/contexts/session';
import { warmUpApi } from '@/services/api';

// Mantém a splash até carregar a fonte e saber se há sessão salva (evita piscar a tela de login).
void SplashScreen.preventAutoHideAsync();

// Acorda o servidor gratuito do Render enquanto a splash aparece.
warmUpApi();

// No celular não existe "foco da janela": avisamos o React Query quando o app volta para a frente,
// para ele recarregar os dados (ex.: depois de lançar algo pelo Scalar).
focusManager.setEventListener((setFocused) => {
  const subscription = AppState.addEventListener('change', (state) => setFocused(state === 'active'));
  return () => subscription.remove();
});

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  // Se a fonte falhar, seguimos com a fonte do sistema em vez de travar na splash.
  if (!fontsLoaded && !fontError) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <StatusBar style="dark" />
        <SplashScreenController />
        <RootNavigator />
      </SessionProvider>
    </QueryClientProvider>
  );
}

function SplashScreenController() {
  const { isLoading } = useSession();

  useEffect(() => {
    if (!isLoading) SplashScreen.hide();
  }, [isLoading]);

  return null;
}

// Rotas protegidas: quem está logado só vê (tabs); quem não está só vê (auth).
// Ao logar ou sair, o Expo Router redireciona sozinho para o redirectTo.
// Sem o redirectTo, ao sair ele tentaria abrir "/" dentro de (auth), que não existe (Unmatched Route).
function RootNavigator() {
  const { session } = useSession();

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!!session} redirectTo="/login">
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="transacao/nova" />
        <Stack.Screen name="meta/nova" />
        <Stack.Screen name="meta/[id]" />
        <Stack.Screen name="importar" />
        <Stack.Screen name="categorizacao" />
        <Stack.Screen name="sugestao" />
        <Stack.Screen name="conquistas" />
        <Stack.Screen name="renda" />
        <Stack.Screen name="categorias" />
        <Stack.Screen name="historico" />
      </Stack.Protected>

      <Stack.Protected guard={!session} redirectTo="/">
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}
