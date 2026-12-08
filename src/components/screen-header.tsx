import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { display, fonts, theme } from '@/constants/theme';

type Props = { title: string; subtitle?: string; right?: ReactNode };

/** Título das telas de aba (Space Grotesk 38) + subtítulo opcional, já descontando o notch. */
export function ScreenHeader({ title, subtitle, right }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
      <View style={styles.texts}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 20, paddingBottom: 16 },
  texts: { flex: 1, gap: 6 },
  title: display(38, 42),
  subtitle: { fontSize: 14, fontFamily: fonts.medium, color: theme.mut },
});
