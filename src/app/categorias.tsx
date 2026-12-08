// Perfil → Categorias (tela 14): ver as categorias e criar novas (POST /api/categories).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles, useTheme } from '@/contexts/theme';
import { BackHeader } from '@/components/back-header';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { KeyboardScreen } from '@/components/keyboard-screen';
import { Overline } from '@/components/overline';
import { TextField } from '@/components/text-field';
import { display, fonts, pill, radius } from '@/constants/theme';
import { useToast } from '@/contexts/toast';
import { getErrorMessage } from '@/services/api';
import { categoryKeys, createCategory, getCategories, type Category } from '@/services/categories';
import { categoryBackground, categoryColor, categoryEmoji } from '@/utils/category-icons';

const EMOJIS = ['🏋️', '☕', '🎮', '🎵', '💄', '✂️', '🍺', '🎁', '👶', '🌱', '🛠️', '📦', '💻', '🚲', '⚽', '🏷️'];
// Mesma família de cores das categorias padrão (gravadas como "#RRGGBB" no banco).
const COLORS = ['#D4FF3A', '#FF7A59', '#F5B83D', '#3CCB8F', '#3BA6FF', '#9B7BFF', '#FF5FA2', '#9AA0A6'];

export default function Categorias() {
  const styles = useStyles();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const { show } = useToast();
  const categories = useQuery({ queryKey: categoryKeys.all, queryFn: getCategories });

  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState(EMOJIS[0]);
  const [color, setColor] = useState(COLORS[0]);

  const create = useMutation({
    mutationFn: createCategory,
    onSuccess: (created) => {
      setName('');
      void queryClient.invalidateQueries({ queryKey: categoryKeys.all });
      show(`Categoria "${created.name}" criada`);
    },
  });

  function handleCreate() {
    if (!name.trim()) {
      show('Dê um nome à categoria');
      return;
    }
    create.mutate({ name: name.trim(), icon: emoji, color });
  }

  const custom = categories.data ? categories.data.filter((c) => !c.isDefault) : [];
  const defaults = categories.data ? categories.data.filter((c) => c.isDefault) : [];

  return (
    <View style={styles.screen}>
      <BackHeader title="Categorias" fallbackHref="/perfil" />
      <KeyboardScreen contentStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
        <Card gap={16}>
          <View style={styles.newHead}>
            <View style={[styles.preview, { backgroundColor: categoryBackground(color, theme.sf2) }]}>
              <Text style={styles.previewEmoji}>{emoji}</Text>
            </View>
            <View style={styles.flex}>
              <Text style={styles.cardTitle}>Nova categoria</Text>
              <Text style={styles.previewName} numberOfLines={1}>
                {name.trim() || 'Prévia'}
              </Text>
            </View>
          </View>

          <TextField label="Nome" value={name} onChangeText={setName} placeholder="Ex: Academia" />

          <View style={styles.group}>
            <Text style={styles.label}>Emoji</Text>
            <View style={styles.grid}>
              {EMOJIS.map((e) => {
                const selected = e === emoji;
                return (
                  <View key={e} style={styles.cell}>
                    <Pressable
                      onPress={() => setEmoji(e)}
                      style={[styles.emojiOption, selected && styles.emojiSelected]}
                      accessibilityRole="button"
                      accessibilityLabel={`Emoji ${e}`}
                      accessibilityState={{ selected }}>
                      <Text style={styles.emoji}>{e}</Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={styles.group}>
            <Text style={styles.label}>Cor</Text>
            <View style={styles.swatches}>
              {COLORS.map((c) => {
                const selected = c === color;
                return (
                  <Pressable
                    key={c}
                    onPress={() => setColor(c)}
                    hitSlop={4}
                    style={[styles.ring, selected && styles.ringSelected]}
                    accessibilityRole="button"
                    accessibilityLabel={`Cor ${c}`}
                    accessibilityState={{ selected }}>
                    <View style={[styles.swatch, { backgroundColor: c }]} />
                  </Pressable>
                );
              })}
            </View>
          </View>

          {create.isError ? <Text style={styles.error}>{getErrorMessage(create.error)}</Text> : null}
          <Button title="Criar categoria" onPress={handleCreate} loading={create.isPending} />
        </Card>

        {categories.isPending ? (
          <ActivityIndicator color={theme.ink} />
        ) : categories.isError ? (
          <Text style={styles.error}>{getErrorMessage(categories.error)}</Text>
        ) : (
          <>
            <View style={styles.group}>
              <Overline>Suas categorias</Overline>
              {custom.length === 0 ? (
                <Text style={styles.empty}>Você ainda não criou nenhuma. Elas aparecem na Nova transação e a IA também usa.</Text>
              ) : (
                <View style={styles.list}>
                  {custom.map((c) => (
                    <CustomRow key={c.id} category={c} />
                  ))}
                </View>
              )}
            </View>

            <View style={styles.group}>
              <Overline>Padrão do SextouIA</Overline>
              <View style={styles.chips}>
                {defaults.map((c) => (
                  <View key={c.id} style={styles.chip}>
                    <View style={[styles.dot, { backgroundColor: categoryColor(c) ?? theme.mut }]} />
                    <Text style={styles.chipText}>
                      {categoryEmoji(c.icon)} {c.name}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </>
        )}
      </KeyboardScreen>
    </View>
  );
}

function CustomRow({ category: c }: { category: Category }) {
  const styles = useStyles();
  const { theme } = useTheme();
  const color = categoryColor(c);
  return (
    <View style={styles.row}>
      <View style={[styles.tile, { backgroundColor: categoryBackground(color, theme.sf2) }]}>
        <Text style={styles.tileEmoji}>{categoryEmoji(c.icon)}</Text>
      </View>
      <Text style={styles.rowName} numberOfLines={1}>
        {c.name}
      </Text>
      <View style={[styles.dot, styles.rowDot, { backgroundColor: color ?? theme.mut }]} />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  content: { paddingHorizontal: 20, paddingTop: 4, gap: 22 },
  flex: { flex: 1, minWidth: 0 },
  group: { gap: 10 },

  newHead: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  preview: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  previewEmoji: { fontSize: 28 },
  cardTitle: { ...display(22), color: t.ink },
  previewName: { fontSize: 13, fontFamily: fonts.medium, color: t.mut, marginTop: 2 },
  label: { fontSize: 13, fontFamily: fonts.semibold, color: t.mut },

  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '12.5%', aspectRatio: 1, padding: 2 },
  emojiOption: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiSelected: { backgroundColor: t.sf2, borderColor: t.ink },
  emoji: { fontSize: 21 },

  swatches: { flexDirection: 'row', justifyContent: 'space-between' },
  // Anel duplo do selecionado: borda clara por fora e um respiro na cor do card entre ela e a cor.
  ring: { width: 38, height: 38, borderRadius: pill, borderWidth: 2, borderColor: 'transparent', padding: 2 },
  ringSelected: { borderColor: t.ink },
  swatch: { flex: 1, borderRadius: pill },

  list: {
    backgroundColor: t.sf,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: t.ln,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  tile: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  tileEmoji: { fontSize: 19 },
  rowName: { flex: 1, fontSize: 15, fontFamily: fonts.semibold, color: t.ink },
  rowDot: { width: 10, height: 10 },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: pill,
    borderWidth: 1.5,
    borderColor: t.ln,
  },
  dot: { width: 8, height: 8, borderRadius: pill },
  chipText: { fontSize: 13, fontFamily: fonts.semibold, color: t.ink },

  empty: { fontSize: 13, lineHeight: 19, fontFamily: fonts.medium, color: t.mut },
  error: { fontSize: 13, fontFamily: fonts.semibold, color: t.neg, textAlign: 'center' },
}));
