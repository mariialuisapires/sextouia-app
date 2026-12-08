import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { display, pill, theme } from '@/constants/theme';

type Props = {
  /** Sem título: só o botão (ex.: Cadastro, que tem um título grande logo abaixo). */
  title?: string;
  /** Para onde ir se não houver tela anterior (ex.: app aberto direto nesta tela). */
  fallbackHref?: Href;
  right?: ReactNode;
};

/** Cabeçalho de subtela: botão redondo ← (44) + título em Space Grotesk 26 (opcional). */
export function BackHeader({ title, fallbackHref = '/', right }: Props) {
  const insets = useSafeAreaInsets();

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace(fallbackHref);
  }

  return (
    <View style={[styles.row, { paddingTop: insets.top + 8 }]}>
      <Pressable
        onPress={goBack}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel="Voltar"
        hitSlop={6}>
        <Text style={styles.arrow}>←</Text>
      </Pressable>
      {title ? (
        <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
      ) : (
        <View style={styles.flex} />
      )}
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingBottom: 12 },
  button: {
    width: 44,
    height: 44,
    borderRadius: pill,
    backgroundColor: theme.sf,
    borderWidth: 1,
    borderColor: theme.ln,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  arrow: { fontSize: 18, color: theme.ink },
  title: { flex: 1, ...display(26) },
  flex: { flex: 1 },
});
