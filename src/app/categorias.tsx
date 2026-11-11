// Perfil → Categorias personalizadas: ver as categorias e criar novas (POST /api/categories).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/back-header';
import { Button } from '@/components/button';
import { KeyboardScreen } from '@/components/keyboard-screen';
import { TextField } from '@/components/text-field';
import { colors, fonts, radius, radiusSm } from '@/constants/theme';
import { getErrorMessage } from '@/services/api';
import { categoryKeys, createCategory, getCategories, type Category } from '@/services/categories';
import { categoryBackground, categoryEmoji } from '@/utils/category-icons';

const EMOJIS = ['🏋️', '☕', '🎮', '🎵', '💄', '✂️', '🍺', '🎁', '👶', '🌱', '🛠️', '📦', '💻', '🚲', '⚽', '🏷️'];
const COLORS = [colors.primary, colors.green, colors.red, colors.orange, colors.purple, colors.pink, '#0EA5E9', '#6B7280'];

export default function Categorias() {
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const categories = useQuery({ queryKey: categoryKeys.all, queryFn: getCategories });

  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState(EMOJIS[0]);
  const [color, setColor] = useState(COLORS[0]);
  const [nameError, setNameError] = useState<string | undefined>();

  const create = useMutation({
    mutationFn: createCategory,
    onSuccess: () => {
      setName('');
      void queryClient.invalidateQueries({ queryKey: categoryKeys.all });
    },
  });

  function handleCreate() {
    if (!name.trim()) {
      setNameError('Dê um nome para a categoria.');
      return;
    }
    setNameError(undefined);
    create.mutate({ name: name.trim(), icon: emoji, color });
  }

  const custom = categories.data ? categories.data.filter((c) => !c.isDefault) : [];
  const defaults = categories.data ? categories.data.filter((c) => c.isDefault) : [];

  return (
    <View style={styles.screen}>
      <BackHeader title="Categorias" fallbackHref="/perfil" />
      <KeyboardScreen contentStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Nova categoria</Text>
          <TextField label="Nome" value={name} onChangeText={setName} placeholder="Ex: Academia" error={nameError} />

          <Text style={styles.label}>Emoji</Text>
          <View style={styles.options}>
            {EMOJIS.map((e) => (
              <Pressable
                key={e}
                onPress={() => setEmoji(e)}
                style={[styles.emojiOption, e === emoji && styles.selected]}
                accessibilityRole="button"
                accessibilityState={{ selected: e === emoji }}>
                <Text style={styles.emoji}>{e}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Cor</Text>
          <View style={styles.options}>
            {COLORS.map((c) => (
              <Pressable
                key={c}
                onPress={() => setColor(c)}
                style={[styles.colorOption, { backgroundColor: c }, c === color && styles.colorSelected]}
                accessibilityRole="button"
                accessibilityLabel={`Cor ${c}`}
                accessibilityState={{ selected: c === color }}
              />
            ))}
          </View>

          {create.isError ? <Text style={styles.error}>{getErrorMessage(create.error)}</Text> : null}
          <Button title="Criar categoria" onPress={handleCreate} loading={create.isPending} />
        </View>

        {categories.isPending ? (
          <ActivityIndicator color={colors.primary} />
        ) : categories.isError ? (
          <Text style={styles.error}>{getErrorMessage(categories.error)}</Text>
        ) : (
          <>
            <Text style={styles.sectionTitle}>Suas categorias</Text>
            {custom.length === 0 ? (
              <Text style={styles.empty}>Você ainda não criou nenhuma. Elas aparecem na Nova Transação e a IA também usa.</Text>
            ) : (
              <CategoryList items={custom} />
            )}
            <Text style={styles.sectionTitle}>Padrão do SextouIA</Text>
            <CategoryList items={defaults} />
          </>
        )}
      </KeyboardScreen>
    </View>
  );
}

function CategoryList({ items }: { items: Category[] }) {
  return (
    <View style={styles.chips}>
      {items.map((c) => (
        <View key={c.id} style={[styles.chip, { backgroundColor: categoryBackground(c.color), borderColor: c.color }]}>
          <Text style={styles.chipText}>
            {categoryEmoji(c.icon)} {c.name}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 14 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 12,
  },
  cardTitle: { fontSize: 15, fontFamily: fonts.bold, color: colors.text },
  label: { fontSize: 12, fontFamily: fonts.semibold, color: colors.textSecondary, marginBottom: -4 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  emojiOption: { padding: 6, borderRadius: radiusSm },
  selected: { backgroundColor: colors.primaryLight },
  emoji: { fontSize: 24 },
  colorOption: { width: 32, height: 32, borderRadius: 16 },
  colorSelected: { borderWidth: 3, borderColor: colors.text },
  sectionTitle: { fontSize: 15, fontFamily: fonts.bold, color: colors.text, marginTop: 4 },
  empty: { fontSize: 13, fontFamily: fonts.regular, color: colors.textMuted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1.5 },
  chipText: { fontSize: 13, fontFamily: fonts.medium, color: colors.text },
  error: { fontSize: 13, fontFamily: fonts.medium, color: colors.red, textAlign: 'center' },
});
