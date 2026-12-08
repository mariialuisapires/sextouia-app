import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { Animated, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles } from '@/contexts/theme';
import { fonts, pill } from '@/constants/theme';

const DURATION_MS = 2200;

type ToastContextValue = { show: (message: string) => void };

const ToastContext = createContext<ToastContextValue | null>(null);

/**
 * Aviso curto no topo da tela (pílula clara sobre o fundo escuro), que some sozinho em 2,2 s.
 * Fica acima da navegação, então continua aparecendo depois de um router.back().
 */
export function ToastProvider({ children }: PropsWithChildren) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [message, setMessage] = useState<string | null>(null);
  const [opacity] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback(
    (text: string) => {
      if (timer.current) clearTimeout(timer.current);
      setMessage(text);
      Animated.timing(opacity, { toValue: 1, duration: 160, useNativeDriver: true }).start();
      timer.current = setTimeout(() => {
        Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }).start(({ finished }) => {
          if (finished) setMessage(null);
        });
      }, DURATION_MS);
    },
    [opacity],
  );

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext value={value}>
      {children}
      {message ? (
        <View pointerEvents="none" style={[styles.host, { top: insets.top + 8 }]}>
          <Animated.View style={[styles.toast, { opacity }]} accessibilityLiveRegion="polite" accessibilityRole="alert">
            <Text style={styles.text} numberOfLines={2}>
              {message}
            </Text>
          </Animated.View>
        </View>
      ) : null}
    </ToastContext>
  );
}

export function useToast(): ToastContextValue {
  const ctx = use(ToastContext);
  if (!ctx) throw new Error('useToast precisa estar dentro de <ToastProvider>.');
  return ctx;
}

const useStyles = makeStyles((t) => ({
  host: { position: 'absolute', left: 20, right: 20, alignItems: 'center' },
  toast: {
    maxWidth: 340,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: pill,
    backgroundColor: t.ink,
    shadowColor: t.shadow,
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  text: { fontSize: 13, fontFamily: fonts.bold, color: t.bg, textAlign: 'center' },
}));
