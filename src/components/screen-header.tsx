import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts } from '@/constants/theme';

type Props = { title: string; subtitle?: string };

/** .header do protótipo (título grande + subtítulo), já descontando o notch. */
export function ScreenHeader({ title, subtitle }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  title: { fontSize: 24, fontFamily: fonts.extrabold, color: colors.text, lineHeight: 29 },
  subtitle: { fontSize: 13, fontFamily: fonts.regular, color: colors.text, opacity: 0.7, marginTop: 2 },
});
