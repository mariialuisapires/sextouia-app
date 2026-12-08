import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, radiusHero, theme } from '@/constants/theme';

/**
 * default: superfície com borda (sem sombra).
 * hero: verde-limão com texto escuro (saldo, meta, conquistas); use heroInk/heroMut nos textos.
 * ai: lilás translúcido. warn: laranja translúcido.
 */
type Variant = 'default' | 'hero' | 'ai' | 'warn';

type Props = PropsWithChildren<{
  variant?: Variant;
  padding?: number;
  /** Espaço entre os filhos. */
  gap?: number;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}>;

export function Card({ variant = 'default', padding, gap, onPress, accessibilityLabel, style, children }: Props) {
  const base = [
    styles.card,
    styles[variant],
    { padding: padding ?? (variant === 'hero' ? 22 : 18), gap },
    style,
  ];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [...base, pressed && styles.pressed]}>
        {children}
      </Pressable>
    );
  }
  return <View style={base}>{children}</View>;
}

const styles = StyleSheet.create({
  card: { borderRadius: radius },
  default: { backgroundColor: theme.sf, borderWidth: 1, borderColor: theme.ln },
  hero: { backgroundColor: theme.hero, borderRadius: radiusHero },
  ai: { backgroundColor: theme.aiBg },
  warn: { backgroundColor: theme.warnBg },
  pressed: { opacity: 0.8 },
});
