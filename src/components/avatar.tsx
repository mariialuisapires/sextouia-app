import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import { makeStyles } from '@/contexts/theme';
import { display, fonts, pill } from '@/constants/theme';
import { getProfilePhoto, profilePhotoKeys } from '@/services/profile-photo';

type Props = {
  name: string;
  /** Diâmetro: 76 no Perfil, 44 no Início. */
  size: number;
  /** accent: lima (Perfil); surface: cinza da superfície (Início). */
  variant?: 'accent' | 'surface';
};

/** Foto de perfil redonda; sem foto (ou enquanto carrega), as iniciais do nome. */
export function Avatar({ name, size, variant = 'surface' }: Props) {
  const styles = useStyles();
  const photo = useQuery({ queryKey: profilePhotoKeys.me, queryFn: getProfilePhoto, staleTime: Infinity });
  const box = { width: size, height: size, borderRadius: pill };

  if (photo.data) {
    return <Image source={{ uri: photo.data }} style={[box, styles.photo]} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />;
  }

  const accent = variant === 'accent';
  return (
    <View style={[box, styles.center, accent ? styles.accent : styles.surface]}>
      <Text style={accent ? [display(Math.round(size * 0.37)), styles.accentText] : [styles.surfaceText, { fontSize: Math.round(size * 0.3) }]}>
        {initials(name)}
      </Text>
    </View>
  );
}

/** "Maria Luisa Pires" → "MP" */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

const useStyles = makeStyles((t) => ({
  photo: { backgroundColor: t.sf2 },
  center: { alignItems: 'center', justifyContent: 'center' },
  accent: { backgroundColor: t.ac },
  accentText: { color: t.acInk },
  surface: { backgroundColor: t.sf2 },
  surfaceText: { fontFamily: fonts.extrabold, color: t.ink },
}));
