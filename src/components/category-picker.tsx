import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { fonts, theme } from '@/constants/theme';
import type { Category } from '@/services/categories';
import { categoryEmoji } from '@/utils/category-icons';

type Props = {
  categories: Category[] | undefined;
  value: string | null;
  onChange: (categoryId: string | null) => void;
  label?: string;
};

/**
 * Escolha de categoria em chips. Tocar de novo na categoria escolhida desmarca:
 * a transação fica "não categorizada".
 */
export function CategoryPicker({ categories, value, onChange, label = 'Categoria (opcional)' }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      {!categories ? (
        <ActivityIndicator color={theme.ac} style={styles.loading} />
      ) : (
        <View style={styles.grid}>
          {categories.map((c) => {
            const selected = c.id === value;
            return (
              <Chip
                key={c.id}
                label={`${categoryEmoji(c.icon)} ${c.name}`}
                selected={selected}
                onPress={() => onChange(selected ? null : c.id)}
              />
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  label: { fontSize: 13, fontFamily: fonts.semibold, color: theme.mut },
  loading: { alignSelf: 'flex-start' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
