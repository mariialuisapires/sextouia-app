import { ActivityIndicator, Pressable, Text, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { makeStyles, useTheme } from '@/contexts/theme';
import { darkTheme, fonts, lightTheme, pill, type Theme } from '@/constants/theme';

/**
 * primary: verde-limão, a ação principal da tela.
 * secondary: contorno, ações de apoio (Editar, Revisar…).
 * danger: contorno com texto vermelho (Apagar, Sair).
 * ai: fundo lilás translúcido, ações da IA (o título já traz o ✦ ou ↻).
 * outline: nome antigo de secondary, mantido até as telas migrarem.
 */
type Variant = 'primary' | 'secondary' | 'danger' | 'ai' | 'outline';

type Props = {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: Variant;
  /** Altura menor (50), para botões lado a lado. */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
};

function variants(t: Theme): Record<Variant, { container: ViewStyle; text: TextStyle & { color: string } }> {
  return {
    primary: { container: { backgroundColor: t.ac }, text: { color: t.acInk, fontFamily: fonts.extrabold, fontSize: 16 } },
    secondary: { container: { borderWidth: 1.5, borderColor: t.ln }, text: { color: t.ink } },
    outline: { container: { borderWidth: 1.5, borderColor: t.ln }, text: { color: t.ink } },
    danger: { container: { borderWidth: 1.5, borderColor: t.ln }, text: { color: t.neg } },
    ai: { container: { backgroundColor: t.aiBg }, text: { color: t.ai, fontFamily: fonts.extrabold } },
  };
}

// As variantes dos dois temas, montadas uma vez.
const VARIANTS = { dark: variants(darkTheme), light: variants(lightTheme) };

export function Button({ title, onPress, loading = false, disabled = false, variant = 'primary', compact = false, style }: Props) {
  const styles = useStyles();
  const { scheme } = useTheme();
  const inactive = disabled || loading;
  const v = VARIANTS[scheme][variant];
  const height = compact ? 50 : variant === 'primary' ? 58 : 54;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [
        styles.button,
        { minHeight: height },
        v.container,
        pressed && styles.pressed,
        inactive && styles.inactive,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={v.text.color} />
      ) : (
        <Text style={[styles.text, v.text]} numberOfLines={1}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  button: {
    borderRadius: pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  pressed: { transform: [{ scale: 0.98 }] },
  inactive: { opacity: 0.5 },
  text: { fontSize: 15, fontFamily: fonts.bold },
}));
