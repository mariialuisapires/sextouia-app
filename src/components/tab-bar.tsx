import type { BottomTabBarProps } from 'expo-router/tabs';
import type { ComponentType } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DollarIcon, HomeIcon, PlusIcon, TargetIcon, UserIcon } from '@/components/icons';
import { colors, fonts } from '@/constants/theme';

const TABS: Record<string, { label: string; Icon: ComponentType<{ color: string }> }> = {
  index: { label: 'Início', Icon: HomeIcon },
  transacoes: { label: 'Transações', Icon: DollarIcon },
  metas: { label: 'Metas', Icon: TargetIcon },
  perfil: { label: 'Perfil', Icon: UserIcon },
};

type Props = BottomTabBarProps & { onAddPress: () => void };

/** Tab bar do protótipo: Início, Transações, botão + no meio, Metas, Perfil. */
export function TabBar({ state, emitter, navigateToTab, onAddPress }: Props) {
  const insets = useSafeAreaInsets();

  const items = state.routes.map((route, index) => {
    const tab = TABS[route.name];
    if (!tab) return null;
    const focused = state.index === index;
    const color = focused ? colors.primary : colors.textMuted;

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
        accessibilityLabel={tab.label}>
        <tab.Icon color={color} />
        <Text style={[styles.label, focused && styles.labelActive]}>{tab.label}</Text>
      </Pressable>
    );
  });

  // O + fica entre a 2ª e a 3ª aba.
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {items.slice(0, 2)}
      <View style={styles.tab}>
        <Pressable onPress={onAddPress} style={styles.fab} accessibilityRole="button" accessibilityLabel="Nova transação">
          <PlusIcon color={colors.surface} />
        </Pressable>
      </View>
      {items.slice(2)}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingTop: 8,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  tab: { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 4 },
  label: { fontSize: 10, fontFamily: fonts.medium, color: colors.textMuted },
  labelActive: { fontFamily: fonts.bold, color: colors.primary },
  fab: {
    width: 52,
    height: 52,
    borderRadius: 26,
    marginTop: -20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
});
