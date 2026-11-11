// Sprint 4: lista de metas, aportes e Nova Meta.
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { ScreenHeader } from '@/components/screen-header';
import { colors, fonts, radius } from '@/constants/theme';
import { showComingSoon } from '@/utils/coming-soon';

export default function Metas() {
  return (
    <View style={styles.screen}>
      <ScreenHeader title="Metas" subtitle="Acompanhe seus objetivos" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.emoji}>🎯</Text>
          <Text style={styles.title}>Suas metas vão aparecer aqui</Text>
          <Text style={styles.text}>Em breve você poderá criar metas e registrar aportes toda semana.</Text>
        </View>
        <Button title="+ Criar nova meta" onPress={() => showComingSoon('A criação de metas')} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, gap: 12 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 24,
    alignItems: 'center',
    gap: 6,
  },
  emoji: { fontSize: 36 },
  title: { fontSize: 15, fontFamily: fonts.bold, color: colors.text },
  text: { fontSize: 13, fontFamily: fonts.regular, color: colors.textSecondary, textAlign: 'center' },
});
