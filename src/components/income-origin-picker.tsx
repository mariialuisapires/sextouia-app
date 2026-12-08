import { Pressable, Text, View } from 'react-native';

import { makeStyles } from '@/contexts/theme';
import { fonts } from '@/constants/theme';
import type { Category } from '@/services/categories';
import { categoryEmoji } from '@/utils/category-icons';

/**
 * Origens de uma receita. Cada uma usa uma categoria padrão que já existe no banco (pelo nome do ícone),
 * as mesmas que as regras de receita reconhecem: Salário, Freelance e Investimentos (+ Outros).
 */
const ORIGINS = [
  { icon: 'wallet', title: 'Salário', hint: 'Pagamento do trabalho' },
  { icon: 'briefcase', title: 'Freela ou bico', hint: 'Um serviço que você fez' },
  { icon: 'trending-up', title: 'Rendimentos', hint: 'Juros, resgate, dividendos' },
  { icon: 'tag', title: 'Outra entrada', hint: 'PIX, venda, presente, reembolso' },
] as const;

/** Ids das categorias que aparecem como origem de receita (para limpar a escolha ao trocar o tipo). */
export function incomeOriginIds(categories: Category[] | undefined): string[] {
  if (!categories) return [];
  return ORIGINS.map((o) => findCategory(categories, o.icon)).flatMap((c) => (c ? [c.id] : []));
}

function findCategory(categories: Category[], icon: string): Category | undefined {
  return categories.find((c) => c.isDefault && c.icon === icon);
}

type Props = {
  categories: Category[] | undefined;
  value: string | null;
  onChange: (categoryId: string | null) => void;
};

/** "De onde veio?": 4 cartões em grade 2×2; tocar de novo no escolhido desmarca. */
export function IncomeOriginPicker({ categories, value, onChange }: Props) {
  const styles = useStyles();
  const current = categories && value ? categories.find((c) => c.id === value) : undefined;
  const isOrigin = categories ? incomeOriginIds(categories).includes(value ?? '') : false;

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>De onde veio?</Text>
      <View style={styles.grid}>
        {ORIGINS.map((o) => {
          const category = categories ? findCategory(categories, o.icon) : undefined;
          const selected = !!category && category.id === value;
          return (
            <Pressable
              key={o.icon}
              disabled={!category}
              onPress={() => category && onChange(selected ? null : category.id)}
              style={({ pressed }) => [styles.card, selected && styles.cardOn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityState={{ selected, disabled: !category }}
              accessibilityLabel={`${o.title}: ${o.hint}`}>
              <View style={styles.tile}>
                <Text style={styles.emoji}>{categoryEmoji(o.icon)}</Text>
              </View>
              <Text style={styles.title}>{o.title}</Text>
              <Text style={styles.hint}>{o.hint}</Text>
            </Pressable>
          );
        })}
      </View>
      {current && !isOrigin ? (
        <Text style={styles.note}>
          Categoria atual: {categoryEmoji(current.icon)} {current.name}. Escolha uma origem para trocar.
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  wrap: { gap: 10 },
  label: { fontSize: 13, fontFamily: fonts.semibold, color: t.mut },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: {
    width: '47%',
    flexGrow: 1,
    minHeight: 92,
    padding: 12,
    gap: 6,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: t.ln,
    backgroundColor: t.sf,
  },
  cardOn: { borderWidth: 2, borderColor: t.pos, backgroundColor: t.posBg, padding: 11 },
  pressed: { opacity: 0.75 },
  tile: { width: 34, height: 34, borderRadius: 11, backgroundColor: t.posBg, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 18 },
  title: { fontSize: 14, fontFamily: fonts.bold, color: t.ink },
  hint: { fontSize: 11.5, lineHeight: 15.5, fontFamily: fonts.medium, color: t.mut },
  note: { fontSize: 12, lineHeight: 17, fontFamily: fonts.medium, color: t.warn },
}));
