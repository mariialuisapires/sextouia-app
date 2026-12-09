import { Image, type ImageStyle, type StyleProp } from 'react-native';

import { useTheme } from '@/contexts/theme';

// Marca "Faísca": "sextou" + "ia", com o pingo do i virando uma faísca lilás.
// Os PNGs (1x, 2x e 3x) foram gerados com a fonte Sora 800 do handoff do logo,
// para o app não precisar carregar mais uma fonte. Tema escuro: "ia" em lima; claro: tudo em tinta.
const SOURCES = {
  dark: require('@/assets/images/logo-dark.png'),
  light: require('@/assets/images/logo-light.png'),
};

/** Proporção do PNG (298 × 84 em 1x). */
const RATIO = 298 / 84;

type Props = {
  /** Altura total, contando a faísca acima do i. */
  height?: number;
  style?: StyleProp<ImageStyle>;
};

export function Logo({ height = 84, style }: Props) {
  const { scheme } = useTheme();
  return (
    <Image
      source={SOURCES[scheme]}
      style={[{ height, width: height * RATIO }, style]}
      resizeMode="contain"
      accessibilityRole="image"
      accessibilityLabel="SextouIA"
    />
  );
}
