import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts } from '@/constants/theme';

type Props = {
  title: string;
  /** Para onde ir se não houver tela anterior (ex.: app aberto direto nesta tela). */
  fallbackHref?: Href;
  right?: ReactNode;
};

/** .back-row do protótipo: botão ← redondo + título. */
export function BackHeader({ title, fallbackHref = '/', right }: Props) {
  const insets = useSafeAreaInsets();

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace(fallbackHref);
  }

  return (
    <View style={[styles.row, { paddingTop: insets.top + 8 }]}>
      <Pressable onPress={goBack} style={styles.button} accessibilityRole="button" accessibilityLabel="Voltar" hitSlop={8}>
        <Text style={styles.arrow}>←</Text>
      </Pressable>
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingBottom: 8 },
  button: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrow: { fontSize: 18, color: colors.text },
  title: { flex: 1, fontSize: 17, fontFamily: fonts.bold, color: colors.text },
});
