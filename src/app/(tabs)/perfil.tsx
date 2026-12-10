// Perfil (tela 12).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { makeStyles, useTheme, type ThemePreference } from '@/contexts/theme';
import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { useFirstSteps } from '@/components/first-steps-card';
import { ScreenHeader } from '@/components/screen-header';
import { Segmented } from '@/components/segmented';
import { useTabBarSpace } from '@/components/tab-bar';
import { display, fonts, pill, radius } from '@/constants/theme';
import { useSession } from '@/contexts/session';
import { useToast } from '@/contexts/toast';
import { achievementKeys, getAchievements } from '@/services/achievements';
import { getErrorMessage } from '@/services/api';
import { deleteProfilePhoto, getProfilePhoto, profilePhotoKeys, updateProfilePhoto } from '@/services/profile-photo';
import { formatMoney } from '@/utils/money';
import { pickProfilePhoto, type PhotoSource } from '@/utils/pick-photo';

const APPEARANCE: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'Sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
];

export default function Perfil() {
  const styles = useStyles();
  const { preference, setPreference } = useTheme();
  const { session, signOut } = useSession();
  const achievements = useQuery({ queryKey: achievementKeys.all, queryFn: getAchievements });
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
          <PhotoAvatar name={user.name} />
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

        <Button title="Sair da conta" variant="danger" onPress={() => void signOut()} />
        <Text style={styles.footer}>SextouIA v1.0 — TCC ADS ULBRA Torres</Text>
      </ScrollView>
    </View>
  );
}

const AVATAR_SIZE = 76;

/** Avatar do Perfil: tocar abre as opções para escolher, tirar ou remover a foto. */
function PhotoAvatar({ name }: { name: string }) {
  const styles = useStyles();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const { show } = useToast();
  const photo = useQuery({ queryKey: profilePhotoKeys.me, queryFn: getProfilePhoto, staleTime: Infinity });

  const change = useMutation({
    mutationFn: async (source: PhotoSource | 'remove') => {
      if (source === 'remove') {
        await deleteProfilePhoto();
        return null;
      }
      const picked = await pickProfilePhoto(source);
      if (picked === null) return undefined; // desistiu: nada muda
      return updateProfilePhoto(picked);
    },
    onSuccess: (result, source) => {
      if (result === undefined) return;
      queryClient.setQueryData(profilePhotoKeys.me, result);
      show(source === 'remove' ? 'Foto removida' : 'Foto atualizada');
    },
    onError: (error) => show(error instanceof Error && !('isAxiosError' in error) ? error.message : getErrorMessage(error)),
  });

  const openOptions = () => {
    if (change.isPending) return;
    // Na web não há folha de opções nem câmera: abre direto o seletor de arquivo.
    if (Platform.OS === 'web') {
      change.mutate('library');
      return;
    }
    Alert.alert('Foto de perfil', undefined, [
      { text: 'Escolher da galeria', onPress: () => change.mutate('library') },
      { text: 'Tirar foto', onPress: () => change.mutate('camera') },
      ...(photo.data ? [{ text: 'Remover foto', style: 'destructive' as const, onPress: () => change.mutate('remove') }] : []),
      { text: 'Cancelar', style: 'cancel' as const },
    ]);
  };

  return (
    <Pressable
      onPress={openOptions}
      style={({ pressed }) => [styles.avatarWrap, pressed && styles.avatarPressed]}
      accessibilityRole="button"
      accessibilityLabel={photo.data ? 'Trocar foto de perfil' : 'Adicionar foto de perfil'}>
      <Avatar name={name} size={AVATAR_SIZE} variant="accent" />
      {change.isPending ? (
        <View style={styles.avatarBusy}>
          <ActivityIndicator color={theme.ink} />
        </View>
      ) : null}
      <View style={styles.avatarBadge}>
        <Text style={styles.avatarBadgeText}>📷</Text>
      </View>
    </Pressable>
  );
}

type MenuItemProps = {
  emoji: string;
  label: string;
  /** Texto à direita: valor (renda) ou contagem (4/12). */
  value?: string;
  onPress: () => void;
};

function MenuItem({ emoji, label, value, onPress }: MenuItemProps) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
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
  avatarWrap: { width: AVATAR_SIZE, height: AVATAR_SIZE },
  avatarPressed: { opacity: 0.8 },
  avatarBusy: {
    ...StyleSheet.absoluteFill,
    borderRadius: pill,
    backgroundColor: t.sf2,
    opacity: 0.85,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: pill,
    backgroundColor: t.sf2,
    borderWidth: 2,
    borderColor: t.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBadgeText: { fontSize: 13 },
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
  pressed: { backgroundColor: t.sf2 },
  tile: { width: 40, height: 40, borderRadius: 13, backgroundColor: t.sf2, alignItems: 'center', justifyContent: 'center' },
  tileEmoji: { fontSize: 19 },
  label: { flex: 1, fontSize: 15, fontFamily: fonts.semibold, color: t.ink },
  value: { fontSize: 14, fontFamily: fonts.semibold, color: t.mut },
  arrow: { fontSize: 20, color: t.mut },

  footer: { textAlign: 'center', fontSize: 12, fontFamily: fonts.medium, color: t.mut },
}));
