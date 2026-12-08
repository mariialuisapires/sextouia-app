import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from '@expo-google-fonts/manrope';
import { SpaceGrotesk_500Medium, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SplashScreen, Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { SessionProvider, useSession } from '@/contexts/session';
import { ThemeProvider, useTheme } from '@/contexts/theme';
import { ToastProvider } from '@/contexts/toast';
import { warmUpApi } from '@/services/api';

// Mantém a splash até carregar as fontes e saber se há sessão salva (evita piscar a tela de login).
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
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });

  // Se a fonte falhar, seguimos com a fonte do sistema em vez de travar na splash.
  if (!fontsLoaded && !fontError) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <SessionProvider>
          <ToastProvider>
            <ThemedStatusBar />
            <SplashScreenController />
            <RootNavigator />
          </ToastProvider>
        </SessionProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

// Barra de status: texto claro no tema escuro e escuro no tema claro.
function ThemedStatusBar() {
  const { theme } = useTheme();
  return <StatusBar style={theme.statusBar} />;
}

// A splash só sai depois de saber a sessão e o tema salvos (evita piscar o login ou o tema errado).
function SplashScreenController() {
  const { isLoading } = useSession();
  const { isReady } = useTheme();

  useEffect(() => {
    if (!isLoading && isReady) SplashScreen.hide();
  }, [isLoading, isReady]);

  return null;
}

// Rotas protegidas: quem está logado só vê (tabs); quem não está só vê (auth).
// Conta recém-cadastrada vê antes as boas-vindas (só elas), até tocar em "Pular" ou "Começar".
// Ao logar, cadastrar, sair ou terminar as boas-vindas, o Expo Router redireciona sozinho para o redirectTo.
// Sem o redirectTo, ao sair ele tentaria abrir "/" dentro de (auth), que não existe (Unmatched Route).
function RootNavigator() {
  const { session, welcomePending } = useSession();
  const { theme } = useTheme();
  const signedIn = !!session;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }}>
      <Stack.Protected guard={signedIn && !welcomePending} redirectTo={signedIn ? '/boas-vindas' : '/login'}>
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

      <Stack.Protected guard={signedIn && welcomePending} redirectTo={signedIn ? '/' : '/login'}>
        <Stack.Screen name="boas-vindas" options={{ gestureEnabled: false, animation: 'fade' }} />
      </Stack.Protected>

      <Stack.Protected guard={!signedIn} redirectTo={welcomePending ? '/boas-vindas' : '/'}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}
