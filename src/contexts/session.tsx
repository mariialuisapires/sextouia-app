import { useQueryClient } from '@tanstack/react-query';
import * as SecureStore from 'expo-secure-store';
import { createContext, use, useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react';

import { setAuthToken, setUnauthorizedHandler } from '@/services/api';
import { getMe, login, register, type AuthResponse, type RegisterData, type User } from '@/services/auth';
import { finishWelcomeFlag, getWelcomeFlag, startOnboarding } from '@/services/onboarding';

const TOKEN_KEY = 'sextouia.token';
const USER_KEY = 'sextouia.user';

type Session = { token: string; user: User };

type SessionContextValue = {
  session: Session | null;
  /** true enquanto lê o token salvo, na abertura do app. */
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (data: RegisterData) => Promise<void>;
  signOut: () => Promise<void>;
  /** Atualiza os dados do usuário na sessão (e no SecureStore) depois de editar o perfil. */
  updateUser: (user: User) => Promise<void>;
  /** Conta recém-cadastrada que ainda não passou pelas boas-vindas (neste celular). */
  welcomePending: boolean;
  /** "Pular" ou "Começar" nas boas-vindas: não mostra mais para este usuário. */
  finishWelcome: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function useSession() {
  const value = use(SessionContext);
  if (!value) {
    throw new Error('useSession precisa estar dentro de <SessionProvider>.');
  }
  return value;
}

export function SessionProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [welcomePending, setWelcomePending] = useState(false);

  const signOut = useCallback(async () => {
    setAuthToken(null);
    setSession(null);
    setWelcomePending(false); // as flags ficam gravadas no celular, por usuário
    queryClient.clear(); // não deixa dados de um usuário aparecerem para o próximo
    await Promise.all([SecureStore.deleteItemAsync(TOKEN_KEY), SecureStore.deleteItemAsync(USER_KEY)]);
  }, [queryClient]);

  // Token expirado ou inválido: a API responde 401 e a pessoa volta para o login.
  useEffect(() => {
    setUnauthorizedHandler(() => void signOut());
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  // Abertura do app: recupera a sessão salva no SecureStore.
  useEffect(() => {
    let cancelled = false;

    async function restore() {
      try {
        const [token, userJson] = await Promise.all([
          SecureStore.getItemAsync(TOKEN_KEY),
          SecureStore.getItemAsync(USER_KEY),
        ]);
        if (!token || !userJson || cancelled) return;

        const savedUser = JSON.parse(userJson) as User;
        // Lê a flag antes de liberar a splash, para não piscar o Início antes das boas-vindas.
        const welcome = await getWelcomeFlag(savedUser.id).catch(() => null);
        if (cancelled) return;

        setAuthToken(token);
        setWelcomePending(welcome === 'pending');
        setSession({ token, user: savedUser });

        // Confere em segundo plano se o token ainda vale e atualiza os dados do usuário.
        // Se der 401, o interceptor desloga; se a API estiver fora do ar, mantém a sessão salva.
        getMe()
          .then((user) => {
            if (cancelled) return;
            setSession({ token, user });
            void SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
          })
          .catch(() => {});
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void restore();
    return () => {
      cancelled = true;
    };
  }, []);

  // isNew: veio do cadastro. Só nesse caso ligamos as boas-vindas e o card de primeiros passos;
  // no login apenas lemos a flag (ex.: cadastrou, saiu no meio das boas-vindas e entrou de novo).
  const startSession = useCallback(async ({ token, user }: AuthResponse, isNew: boolean) => {
    await Promise.all([
      SecureStore.setItemAsync(TOKEN_KEY, token),
      SecureStore.setItemAsync(USER_KEY, JSON.stringify(user)),
      isNew ? startOnboarding(user.id) : Promise.resolve(),
    ]);
    const welcome = isNew ? 'pending' : await getWelcomeFlag(user.id).catch(() => null);
    setAuthToken(token);
    setWelcomePending(welcome === 'pending');
    setSession({ token, user });
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => startSession(await login(email, password), false),
    [startSession],
  );

  const signUp = useCallback(
    async (data: RegisterData) => startSession(await register(data), true),
    [startSession],
  );

  const userId = session ? session.user.id : null;
  const finishWelcome = useCallback(async () => {
    setWelcomePending(false);
    if (userId) await finishWelcomeFlag(userId).catch(() => {});
  }, [userId]);

  const updateUser = useCallback(async (user: User) => {
    setSession((current) => (current ? { ...current, user } : current));
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
  }, []);

  const value = useMemo(
    () => ({ session, isLoading, signIn, signUp, signOut, updateUser, welcomePending, finishWelcome }),
    [session, isLoading, signIn, signUp, signOut, updateUser, welcomePending, finishWelcome],
  );

  return <SessionContext value={value}>{children}</SessionContext>;
}
