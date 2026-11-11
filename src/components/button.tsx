import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { colors, fonts, radiusSm } from '@/constants/theme';

type Variant = 'primary' | 'outline' | 'secondary' | 'danger';

type Props = {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: Variant;
  style?: StyleProp<ViewStyle>;
};

// Mesmos estilos de .btn-primary / .btn-outline / .btn-secondary do protótipo.
const VARIANTS: Record<Variant, { container: ViewStyle; text: string }> = {
  primary: { container: { backgroundColor: colors.primary }, text: colors.surface },
  outline: { container: { borderWidth: 2, borderColor: colors.primary }, text: colors.primary },
  secondary: { container: { backgroundColor: colors.primaryLight }, text: colors.primary },
  danger: { container: { borderWidth: 2, borderColor: colors.red }, text: colors.red },
};

export function Button({ title, onPress, loading = false, disabled = false, variant = 'primary', style }: Props) {
  const inactive = disabled || loading;
  const v = VARIANTS[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [
        styles.button,
        v.container,
        pressed && styles.pressed,
        inactive && styles.inactive,
        style,
      ]}>
      {loading ? <ActivityIndicator color={v.text} /> : <Text style={[styles.text, { color: v.text }]}>{title}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: radiusSm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  pressed: { transform: [{ scale: 0.97 }] },
  inactive: { opacity: 0.6 },
  text: { fontSize: 15, fontFamily: fonts.bold },
});
