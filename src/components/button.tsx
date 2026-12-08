import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { fonts, pill, theme } from '@/constants/theme';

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

const VARIANTS: Record<Variant, { container: ViewStyle; text: TextStyle }> = {
  primary: { container: { backgroundColor: theme.ac }, text: { color: theme.acInk, fontFamily: fonts.extrabold, fontSize: 16 } },
  secondary: { container: { borderWidth: 1.5, borderColor: theme.ln }, text: { color: theme.ink } },
  outline: { container: { borderWidth: 1.5, borderColor: theme.ln }, text: { color: theme.ink } },
  danger: { container: { borderWidth: 1.5, borderColor: theme.ln }, text: { color: theme.neg } },
  ai: { container: { backgroundColor: theme.aiBg }, text: { color: theme.ai, fontFamily: fonts.extrabold } },
};

export function Button({ title, onPress, loading = false, disabled = false, variant = 'primary', compact = false, style }: Props) {
  const inactive = disabled || loading;
  const v = VARIANTS[variant];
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

const styles = StyleSheet.create({
  button: {
    borderRadius: pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  pressed: { transform: [{ scale: 0.98 }] },
  inactive: { opacity: 0.5 },
  text: { fontSize: 15, fontFamily: fonts.bold },
});
