// Tema do app: "Sistema" (segue o celular), "Claro" ou "Escuro". A escolha fica no aparelho, não na conta.
import * as SystemUI from 'expo-system-ui';
import { createContext, use, useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';

import { darkTheme, lightTheme, type Theme } from '@/constants/theme';
import { getItem, setItem } from '@/services/storage';

export type ThemePreference = 'system' | 'light' | 'dark';
export type ColorScheme = 'light' | 'dark';

const PREFERENCE_KEY = 'sextouia.theme';
const THEMES: Record<ColorScheme, Theme> = { dark: darkTheme, light: lightTheme };

type ThemeContextValue = {
  theme: Theme;
  scheme: ColorScheme;
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
  /** false enquanto lê a preferência salva (a splash espera, para não piscar o tema errado). */
  isReady: boolean;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function isPreference(value: string | null): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

export function ThemeProvider({ children }: PropsWithChildren) {
  const system = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('system');
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getItem(PREFERENCE_KEY)
      .then((saved) => {
        if (!cancelled && isPreference(saved)) setPreferenceState(saved);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setIsReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    void setItem(PREFERENCE_KEY, next).catch(() => {});
  }, []);

  // Sem informação do sistema, fica no escuro (o visual original do SextouIA).
  const scheme: ColorScheme = preference === 'system' ? (system === 'light' ? 'light' : 'dark') : preference;
  const theme = THEMES[scheme];

  // Cor de fundo da janela nativa (aparece atrás das telas durante transições e do teclado).
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(theme.bg).catch(() => {});
  }, [theme.bg]);

  const value = useMemo(
    () => ({ theme, scheme, preference, setPreference, isReady }),
    [theme, scheme, preference, setPreference, isReady],
  );

  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useTheme(): ThemeContextValue {
  const value = use(ThemeContext);
  if (!value) throw new Error('useTheme precisa estar dentro de <ThemeProvider>.');
  return value;
}

/**
 * Estilos que dependem do tema. Monta as duas folhas (clara e escura) uma vez, ao carregar o arquivo,
 * e o hook devolve a do tema atual: trocar o tema não recria estilos.
 *
 *   const useStyles = makeStyles((t) => ({ title: { color: t.ink } }));
 *   function Tela() { const styles = useStyles(); ... }
 */
type Styles = Parameters<typeof StyleSheet.create>[0];

export function makeStyles<S extends Styles>(factory: (t: Theme) => S & Styles) {
  const sheets: Record<ColorScheme, Readonly<S>> = {
    dark: StyleSheet.create(factory(darkTheme)),
    light: StyleSheet.create(factory(lightTheme)),
  };
  return function useStyles(): Readonly<S> {
    const { scheme } = useTheme();
    return sheets[scheme];
  };
}
