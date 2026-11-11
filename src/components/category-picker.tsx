import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import type { Category } from '@/services/categories';
import { categoryEmoji } from '@/utils/category-icons';

type Props = {
  categories: Category[] | undefined;
  value: string | null;
  onChange: (categoryId: string | null) => void;
};

/**
 * Escolha de categoria em chips (no protótipo é um select; no celular, chips são mais rápidos de tocar).
 * Tocar de novo na categoria escolhida desmarca: a transação fica "não categorizada".
 */
export function CategoryPicker({ categories, value, onChange }: Props) {
  return (
    <View>
      <Text style={styles.label}>Categoria (opcional)</Text>
      {!categories ? (
        <ActivityIndicator color={colors.primary} style={styles.loading} />
      ) : (
        <View style={styles.grid}>
          {categories.map((c) => {
            const selected = c.id === value;
            return (
              <Pressable
                key={c.id}
                onPress={() => onChange(selected ? null : c.id)}
                style={[styles.chip, selected && { borderColor: c.color, backgroundColor: `${c.color}1F` }]}
                accessibilityRole="button"
                accessibilityState={{ selected }}>
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                  {categoryEmoji(c.icon)} {c.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 12, fontFamily: fonts.semibold, color: colors.textSecondary, marginBottom: 6 },
  loading: { alignSelf: 'flex-start' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipText: { fontSize: 13, fontFamily: fonts.medium, color: colors.textSecondary },
  chipTextSelected: { fontFamily: fonts.bold, color: colors.text },
});
