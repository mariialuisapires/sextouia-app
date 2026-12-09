import type { BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles, useTheme } from '@/contexts/theme';
import { PlusIcon } from '@/components/icons';
import { fonts, pill } from '@/constants/theme';

const LABELS: Record<string, string> = {
  index: 'Início',
  transacoes: 'Transações',
  metas: 'Metas',
  perfil: 'Perfil',
};

const BAR_HEIGHT = 68;

/** Distância da barra até a borda de baixo da tela (acima do indicador de gestos do sistema). */
function barBottom(insetBottom: number) {
  return Math.max(insetBottom, 10) + 12;
}

/** Espaço que o conteúdo das abas precisa deixar no fim da rolagem para não ficar atrás da barra. */
export function useTabBarSpace(): number {
  const insets = useSafeAreaInsets();
  return barBottom(insets.bottom) + BAR_HEIGHT + 30;
}

/** Centro do botão + na tela (a barra é simétrica: o + fica no meio). Usado pela comemoração do onboarding. */
export function useFabCenter(): { x: number; y: number } {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  return { x: width / 2, y: height - barBottom(insets.bottom) - BAR_HEIGHT / 2 };
}

type Props = BottomTabBarProps & { onAddPress: () => void };

/** Tab bar flutuante em pílula: Início, Transações, botão + (verde-limão), Metas, Perfil. */
export function TabBar({ state, emitter, navigateToTab, onAddPress }: Props) {
  const styles = useStyles();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  const items = state.routes.map((route, index) => {
    const label = LABELS[route.name];
    if (!label) return null;
    const focused = state.index === index;

    // Mesmo fluxo da tab bar padrão do Expo Router 58.
    const onPress = () => {
      const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (!focused && !event.defaultPrevented) navigateToTab(route.key);
    };

    return (
      <Pressable
        key={route.key}
        onPress={onPress}
        style={styles.tab}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={label}>
        <View style={[styles.dot, focused && styles.dotOn]} />
        <Text style={[styles.label, focused && styles.labelActive]} numberOfLines={1}>
          {label}
        </Text>
      </Pressable>
    );
  });

  // O + fica entre a 2ª e a 3ª aba.
  return (
    <View style={[styles.bar, { bottom: barBottom(insets.bottom) }]}>
      {items.slice(0, 2)}
      <View style={styles.fabSlot}>
        <Pressable
          onPress={onAddPress}
          style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
          accessibilityRole="button"
          accessibilityLabel="Nova transação">
          <PlusIcon color={theme.acInk} size={26} />
        </Pressable>
      </View>
      {items.slice(2)}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  bar: {
    position: 'absolute',
    left: 16,
    right: 16,
    height: BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    borderRadius: pill,
    backgroundColor: t.sf,
    borderWidth: 1,
    borderColor: t.ln,
    shadowColor: t.shadow,
    shadowOpacity: 0.22,
    shadowRadius: 17,
    shadowOffset: { width: 0, height: 14 },
    elevation: 12,
  },
  tab: { flex: 1, height: 56, alignItems: 'center', justifyContent: 'center', gap: 5 },
  dot: { width: 5, height: 5, borderRadius: pill, backgroundColor: t.acTx, opacity: 0 },
  dotOn: { opacity: 1 },
  label: { fontSize: 12, fontFamily: fonts.semibold, color: t.mut },
  labelActive: { fontFamily: fonts.extrabold, color: t.ink },
  fabSlot: { width: 70, alignItems: 'center' },
  fab: {
    width: 54,
    height: 54,
    borderRadius: pill,
    backgroundColor: t.ac,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabPressed: { transform: [{ scale: 0.95 }] },
}));
