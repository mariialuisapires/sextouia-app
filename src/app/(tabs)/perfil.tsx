// Perfil (tela 12).
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { ScreenHeader } from '@/components/screen-header';
import { useTabBarSpace } from '@/components/tab-bar';
import { display, fonts, pill, radius, theme } from '@/constants/theme';
import { useSession } from '@/contexts/session';
import { achievementKeys, getAchievements } from '@/services/achievements';
import { useComingSoon } from '@/utils/coming-soon';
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
  const comingSoon = useComingSoon();
  const tabBarSpace = useTabBarSpace();
  if (!session) return null;
  const { user } = session;
  const achievementsValue = achievements.data ? `${achievements.data.unlocked}/${achievements.data.total}` : undefined;

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Perfil" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: tabBarSpace }]}>
        <View style={styles.identity}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials(user.name)}</Text>
          </View>
          <View style={styles.identityTexts}>
            <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit>
              {user.name}
            </Text>
            <Text style={styles.email} numberOfLines={1}>
              {user.email}
            </Text>
          </View>
        </View>

        <View style={styles.menu}>
          <MenuItem emoji="💳" label="Renda semanal" value={formatMoney(user.weeklyIncome)} onPress={() => router.push('/renda')} />
          <MenuItem emoji="🏷️" label="Categorias personalizadas" onPress={() => router.push('/categorias')} />
          <MenuItem emoji="🏆" label="Conquistas" value={achievementsValue} onPress={() => router.push('/conquistas')} />
          <MenuItem emoji="📊" label="Histórico de semanas" onPress={() => router.push('/historico')} />
        </View>

        <View style={styles.menu}>
          <MenuItem emoji="🔔" label="Notificações" value="Em breve" soon onPress={comingSoon} />
          <MenuItem emoji="☀️" label="Tema claro" value="Em breve" soon onPress={comingSoon} />
          <MenuItem emoji="🔒" label="Alterar senha" value="Em breve" soon onPress={comingSoon} />
        </View>

        <Button title="Sair da conta" variant="danger" onPress={() => void signOut()} />
        <Text style={styles.footer}>SextouIA v1.0 — TCC ADS ULBRA Torres</Text>
      </ScrollView>
    </View>
  );
}

type MenuItemProps = {
  emoji: string;
  label: string;
  /** Texto à direita: valor (renda), contagem (4/12) ou "Em breve". */
  value?: string;
  /** Item ainda não disponível: aparece apagado e só mostra o aviso. */
  soon?: boolean;
  onPress: () => void;
};

function MenuItem({ emoji, label, value, soon = false, onPress }: MenuItemProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.item, soon && styles.soon, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}>
      <View style={styles.tile}>
        <Text style={styles.tileEmoji}>{emoji}</Text>
      </View>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
      {value ? <Text style={styles.value}>{value}</Text> : null}
      <Text style={styles.arrow}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg },
  content: { paddingHorizontal: 20, gap: 16 },

  identity: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 6 },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: pill,
    backgroundColor: theme.ac,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { ...display(28), color: theme.acInk },
  identityTexts: { flex: 1, minWidth: 0, gap: 4 },
  name: display(26, 30),
  email: { fontSize: 14, fontFamily: fonts.medium, color: theme.mut },

  menu: {
    backgroundColor: theme.sf,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: theme.ln,
    paddingVertical: 6,
    overflow: 'hidden',
  },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, paddingHorizontal: 14, minHeight: 56 },
  soon: { opacity: 0.55 },
  pressed: { backgroundColor: theme.sf2 },
  tile: { width: 40, height: 40, borderRadius: 13, backgroundColor: theme.sf2, alignItems: 'center', justifyContent: 'center' },
  tileEmoji: { fontSize: 19 },
  label: { flex: 1, fontSize: 15, fontFamily: fonts.semibold, color: theme.ink },
  value: { fontSize: 14, fontFamily: fonts.semibold, color: theme.mut },
  arrow: { fontSize: 20, color: theme.mut },

  footer: { textAlign: 'center', fontSize: 12, fontFamily: fonts.medium, color: theme.mut },
});
