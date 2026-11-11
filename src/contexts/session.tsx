import { useQueryClient } from '@tanstack/react-query';
import * as SecureStore from 'expo-secure-store';
import { createContext, use, useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react';

import { setAuthToken, setUnauthorizedHandler } from '@/services/api';
import { getMe, login, register, type AuthResponse, type RegisterData, type User } from '@/services/auth';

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

  const signOut = useCallback(async () => {
    setAuthToken(null);
    setSession(null);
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

        setAuthToken(token);
        setSession({ token, user: JSON.parse(userJson) as User });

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

  const startSession = useCallback(async ({ token, user }: AuthResponse) => {
    await Promise.all([
      SecureStore.setItemAsync(TOKEN_KEY, token),
      SecureStore.setItemAsync(USER_KEY, JSON.stringify(user)),
    ]);
    setAuthToken(token);
    setSession({ token, user });
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => startSession(await login(email, password)),
    [startSession],
  );

  const signUp = useCallback(
    async (data: RegisterData) => startSession(await register(data)),
    [startSession],
  );

  const updateUser = useCallback(async (user: User) => {
    setSession((current) => (current ? { ...current, user } : current));
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
  }, []);

  const value = useMemo(
    () => ({ session, isLoading, signIn, signUp, signOut, updateUser }),
    [session, isLoading, signIn, signUp, signOut, updateUser],
  );

  return <SessionContext value={value}>{children}</SessionContext>;
}
