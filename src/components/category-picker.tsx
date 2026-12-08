import { ActivityIndicator, Text, View } from 'react-native';

import { makeStyles, useTheme } from '@/contexts/theme';
import { Chip } from '@/components/chip';
import { fonts } from '@/constants/theme';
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
  const styles = useStyles();
  const { theme } = useTheme();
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

const useStyles = makeStyles((t) => ({
  wrap: { gap: 10 },
  label: { fontSize: 13, fontFamily: fonts.semibold, color: t.mut },
  loading: { alignSelf: 'flex-start' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
}));
