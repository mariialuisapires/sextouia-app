import type { PropsWithChildren } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { makeStyles } from '@/contexts/theme';
import { radius, radiusHero } from '@/constants/theme';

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
  const styles = useStyles();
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

const useStyles = makeStyles((t) => ({
  card: { borderRadius: radius },
  default: { backgroundColor: t.sf, borderWidth: 1, borderColor: t.ln },
  hero: { backgroundColor: t.hero, borderRadius: radiusHero },
  ai: { backgroundColor: t.aiBg },
  warn: { backgroundColor: t.warnBg },
  pressed: { opacity: 0.8 },
}));
