import { Pressable, Text, type StyleProp, type ViewStyle } from 'react-native';

import { makeStyles } from '@/contexts/theme';
import { fonts, pill } from '@/constants/theme';

type Props = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  /** Menor (32), para listas densas como a Categorização. */
  small?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Pílula de filtro ou escolha. Desligada: contorno. Ligada: fundo claro com texto escuro. */
export function Chip({ label, selected = false, onPress, small = false, style }: Props) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        small && styles.small,
        selected && styles.selected,
        pressed && styles.pressed,
        style,
      ]}>
      <Text style={[styles.text, small && styles.smallText, selected && styles.selectedText]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  chip: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: pill,
    borderWidth: 1.5,
    borderColor: t.ln,
    alignItems: 'center',
    justifyContent: 'center',
  },
  small: { minHeight: 32, paddingHorizontal: 12 },
  selected: { backgroundColor: t.ink, borderColor: t.ink },
  pressed: { opacity: 0.7 },
  text: { fontSize: 13, fontFamily: fonts.semibold, color: t.ink },
  smallText: { fontSize: 12 },
  selectedText: { color: t.bg, fontFamily: fonts.bold },
}));
