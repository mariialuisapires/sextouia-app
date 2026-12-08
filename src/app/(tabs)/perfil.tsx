// Perfil (tela 12).
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { makeStyles, useTheme, type ThemePreference } from '@/contexts/theme';
import { Button } from '@/components/button';
import { useFirstSteps } from '@/components/first-steps-card';
import { ScreenHeader } from '@/components/screen-header';
import { Segmented } from '@/components/segmented';
import { useTabBarSpace } from '@/components/tab-bar';
import { display, fonts, pill, radius } from '@/constants/theme';
import { useSession } from '@/contexts/session';
import { achievementKeys, getAchievements } from '@/services/achievements';
import { useComingSoon } from '@/utils/coming-soon';
import { formatMoney } from '@/utils/money';

const APPEARANCE: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'Sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
];

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

export default function Perfil() {
  const styles = useStyles();
  const { preference, setPreference } = useTheme();
  const { session, signOut } = useSession();
  const achievements = useQuery({ queryKey: achievementKeys.all, queryFn: getAchievements });
  const comingSoon = useComingSoon();
  const tabBarSpace = useTabBarSpace();
  // Card "Primeiros passos" oculto e com passo pendente: oferece trazer de volta ao Início.
  const firstSteps = useFirstSteps(true);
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
          {firstSteps.ready && !firstSteps.allDone ? (
            <MenuItem
              emoji="🧭"
              label="Mostrar primeiros passos"
              value={`${firstSteps.doneCount}/${firstSteps.steps.length}`}
              onPress={() => {
                firstSteps.reopen();
                router.navigate('/');
              }}
            />
          ) : null}
        </View>

        <View style={styles.appearance}>
          <View style={styles.appearanceHead}>
            <View style={styles.tile}>
              <Text style={styles.tileEmoji}>🌓</Text>
            </View>
            <View style={styles.flex}>
              <Text style={styles.label}>Aparência</Text>
              <Text style={styles.hint}>Em “Sistema”, acompanha o modo claro ou escuro do celular.</Text>
            </View>
          </View>
          <Segmented options={APPEARANCE} value={preference} onChange={setPreference} />
        </View>

        <View style={styles.menu}>
          <MenuItem emoji="🔔" label="Notificações" value="Em breve" soon onPress={comingSoon} />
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
  const styles = useStyles();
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

const useStyles = makeStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  content: { paddingHorizontal: 20, gap: 16 },

  identity: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 6 },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: pill,
    backgroundColor: t.ac,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { ...display(28), color: t.acInk },
  identityTexts: { flex: 1, minWidth: 0, gap: 4 },
  name: { ...display(26, 30), color: t.ink },
  email: { fontSize: 14, fontFamily: fonts.medium, color: t.mut },

  menu: {
    backgroundColor: t.sf,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: t.ln,
    paddingVertical: 6,
    overflow: 'hidden',
  },
  appearance: {
    backgroundColor: t.sf,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: t.ln,
    padding: 14,
    gap: 14,
  },
  appearanceHead: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  flex: { flex: 1, minWidth: 0, gap: 2 },
  hint: { fontSize: 12, lineHeight: 17, fontFamily: fonts.medium, color: t.mut },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, paddingHorizontal: 14, minHeight: 56 },
  soon: { opacity: 0.55 },
  pressed: { backgroundColor: t.sf2 },
  tile: { width: 40, height: 40, borderRadius: 13, backgroundColor: t.sf2, alignItems: 'center', justifyContent: 'center' },
  tileEmoji: { fontSize: 19 },
  label: { flex: 1, fontSize: 15, fontFamily: fonts.semibold, color: t.ink },
  value: { fontSize: 14, fontFamily: fonts.semibold, color: t.mut },
  arrow: { fontSize: 20, color: t.mut },

  footer: { textAlign: 'center', fontSize: 12, fontFamily: fonts.medium, color: t.mut },
}));
