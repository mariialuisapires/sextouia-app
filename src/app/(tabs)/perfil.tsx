// Perfil do protótipo (tela 12).
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { ScreenHeader } from '@/components/screen-header';
import { colors, fonts, radius } from '@/constants/theme';
import { useSession } from '@/contexts/session';
import { achievementKeys, getAchievements } from '@/services/achievements';
import { showComingSoon } from '@/utils/coming-soon';
import { formatMoney } from '@/utils/money';

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

export default function Perfil() {
  const { session, signOut } = useSession();
  const achievements = useQuery({ queryKey: achievementKeys.all, queryFn: getAchievements });
  if (!session) return null;
  const { user } = session;
  const achievementsValue = achievements.data ? `${achievements.data.unlocked}/${achievements.data.total}` : undefined;

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Perfil" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.identity}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials(user.name)}</Text>
          </View>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.email}>{user.email}</Text>
        </View>

        <View style={styles.card}>
          <MenuItem
            emoji="💳"
            background={colors.greenBg}
            label="Renda semanal"
            value={formatMoney(user.weeklyIncome)}
            onPress={() => router.push('/renda')}
          />
          <MenuItem emoji="🏷️" background={colors.primaryLight} label="Categorias personalizadas" onPress={() => router.push('/categorias')} />
          <MenuItem
            emoji="🏆"
            background={colors.orangeBg}
            label="Conquistas"
            hint={achievementsValue}
            onPress={() => router.push('/conquistas')}
          />
          <MenuItem emoji="📊" background={colors.purpleBg} label="Histórico de semanas" onPress={() => router.push('/historico')} isLast />
        </View>

        <View style={styles.card}>
          <MenuItem emoji="🔔" background={colors.background} label="Notificações" onPress={() => showComingSoon('As notificações')} />
          <MenuItem emoji="🌙" background={colors.background} label="Tema escuro" onPress={() => showComingSoon('O tema escuro')} />
          <MenuItem emoji="🔒" background={colors.background} label="Alterar senha" onPress={() => showComingSoon('A troca de senha')} isLast />
        </View>

        <Button title="Sair da conta" variant="danger" onPress={() => void signOut()} style={styles.logout} />
        <Text style={styles.footer}>SextouIA v1.0 — TCC ADS ULBRA Torres</Text>
      </ScrollView>
    </View>
  );
}

type MenuItemProps = {
  emoji: string;
  background: string;
  label: string;
  value?: string;
  /** Texto pequeno à direita, como o "4/12" das Conquistas no protótipo. */
  hint?: string;
  onPress: () => void;
  isLast?: boolean;
};

/** .menu-item do protótipo. */
function MenuItem({ emoji, background, label, value, hint, onPress, isLast = false }: MenuItemProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.menuItem, !isLast && styles.menuDivider, pressed && styles.menuPressed]}
      accessibilityRole="button">
      <View style={[styles.menuIcon, { backgroundColor: background }]}>
        <Text style={styles.menuEmoji}>{emoji}</Text>
      </View>
      <Text style={styles.menuLabel}>{label}</Text>
      {value ? <Text style={styles.menuValue}>{value}</Text> : null}
      {hint ? <Text style={styles.menuHint}>{hint}</Text> : null}
      <Text style={styles.menuArrow}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 24 },
  identity: { alignItems: 'center', paddingHorizontal: 20, paddingBottom: 20 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: { fontSize: 32, fontFamily: fonts.extrabold, color: colors.surface },
  name: { fontSize: 18, fontFamily: fonts.bold, color: colors.text },
  email: { fontSize: 13, fontFamily: fonts.regular, color: colors.textMuted },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    marginHorizontal: 20,
    marginBottom: 12,
    overflow: 'hidden',
  },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 20 },
  menuDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  menuPressed: { backgroundColor: colors.background },
  menuIcon: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  menuEmoji: { fontSize: 18 },
  menuLabel: { flex: 1, fontSize: 14, fontFamily: fonts.medium, color: colors.text },
  menuValue: { fontSize: 14, fontFamily: fonts.semibold, color: colors.text, marginRight: 4 },
  menuHint: { fontSize: 12, fontFamily: fonts.regular, color: colors.textMuted, marginRight: 4 },
  menuArrow: { fontSize: 16, color: colors.textMuted },
  logout: { marginHorizontal: 20, marginTop: 4 },
  footer: { textAlign: 'center', fontSize: 11, fontFamily: fonts.regular, color: colors.textMuted, marginTop: 8 },
});
