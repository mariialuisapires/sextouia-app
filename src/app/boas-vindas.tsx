// Boas-vindas (só depois do cadastro): três telas passadas com o dedo, "Pular" e "Começar".
// Ao terminar, a sessão marca a flag do usuário e o RootNavigator troca para o Início.
import { useRef, useState, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles, useTheme } from '@/contexts/theme';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Overline } from '@/components/overline';
import { ProgressBar } from '@/components/progress-bar';
import { WeekDays } from '@/components/week-strip';
import { display, fonts, pill } from '@/constants/theme';
import { useSession } from '@/contexts/session';
import { todayIso, weekStartOf } from '@/utils/date';

type Page = { key: string; title: string; text: string; art: ReactNode };

function buildPages(): Page[] {
  const today = todayIso();
  return [
    {
      key: 'semana',
      title: 'Aqui o mês vira semana',
      text: 'Seu orçamento vai de segunda a domingo. O saldo é a sua renda semanal menos o que você gastou na semana. Toda segunda começa de novo.',
      art: <WeekArt weekStart={weekStartOf(today)} today={today} />,
    },
    {
      key: 'registrar',
      title: 'Registre ou importe',
      text: 'Anote um gasto pelo botão + ou importe o extrato do banco (OFX ou CSV). O SextouIA categoriza sozinho.',
      art: <ActionsArt />,
    },
    {
      key: 'guardar',
      title: 'Guarde um pouco por semana',
      text: 'Crie metas e faça aportes semanais. A constância rende conquistas.',
      art: <GoalsArt />,
    },
  ];
}

export default function BoasVindas() {
  const styles = useStyles();
  const { theme } = useTheme();
  const { finishWelcome } = useSession();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scroll = useRef<ScrollViewInstance>(null);
  const [pages] = useState(buildPages);
  const [index, setIndex] = useState(0);
  const isLast = index === pages.length - 1;

  function handleScrollEnd(e: NativeSyntheticEvent<NativeScrollEvent>) {
    setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  }

  function next() {
    if (isLast) {
      void finishWelcome();
      return;
    }
    scroll.current?.scrollTo({ x: (index + 1) * width, animated: true });
    setIndex(index + 1);
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 20 }]}>
      <View style={styles.top}>
        <Text style={styles.brand}>
          Sextou<Text style={styles.brandIa}>IA</Text>
        </Text>
        {isLast ? null : (
          <Pressable
            onPress={() => void finishWelcome()}
            hitSlop={12}
            style={({ pressed }) => [styles.skip, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Pular as boas-vindas">
            <Text style={styles.skipText}>Pular</Text>
          </Pressable>
        )}
      </View>

      <ScrollView
        ref={scroll}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScrollEnd}
        style={styles.pager}>
        {pages.map((p, i) => (
          <View key={p.key} style={[styles.page, { width }]} accessible accessibilityLabel={`${p.title}. ${p.text}`}>
            <View style={styles.art}>{p.art}</View>
            <Overline color={theme.acTx}>
              {i + 1} de {pages.length}
            </Overline>
            <Text style={styles.title}>{p.title}</Text>
            <Text style={styles.text}>{p.text}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.bottom}>
        <View style={styles.dots} accessibilityLabel={`Tela ${index + 1} de ${pages.length}`}>
          {pages.map((p, i) => (
            <View key={p.key} style={[styles.dot, i === index && styles.dotOn]} />
          ))}
        </View>
        <Button title={isLast ? 'Começar' : 'Próximo'} onPress={next} />
      </View>
    </View>
  );
}

/** Tela 1: a semana de segunda a domingo e um mini saldo. */
function WeekArt({ weekStart, today }: { weekStart: string; today: string }) {
  const styles = useStyles();
  const { theme } = useTheme();
  return (
    <View style={styles.artStack}>
      <WeekDays weekStart={weekStart} today={today} />
      <Card variant="hero" gap={4} padding={18}>
        <Text style={styles.heroLabel}>Saldo da semana</Text>
        <Text style={styles.heroValue}>renda − gastos</Text>
        <ProgressBar value={0.4} height={8} color={theme.heroBar} track={theme.heroTrack} style={styles.heroBar} />
      </Card>
    </View>
  );
}

/** Tela 2: as três formas de lançar (à mão, extrato e IA). */
function ActionsArt() {
  const styles = useStyles();
  const { theme } = useTheme();
  return (
    <View style={styles.tiles}>
      <ArtTile glyph="+" label="À mão" tile={styles.tileAccent} color={theme.acInk} />
      <ArtTile glyph="↓" label="Extrato" tile={styles.tilePlain} color={theme.ink} />
      <ArtTile glyph="✦" label="IA categoriza" tile={styles.tileAi} color={theme.ai} />
    </View>
  );
}

/** Tela 3: meta com barra e uma conquista. */
function GoalsArt() {
  const styles = useStyles();
  const { theme } = useTheme();
  return (
    <View style={styles.artStack}>
      <Card gap={10}>
        <View style={styles.goalRow}>
          <Text style={styles.goalEmoji}>🎯</Text>
          <Text style={styles.goalTitle}>Sua meta</Text>
          <Text style={styles.goalPct}>60%</Text>
        </View>
        <ProgressBar value={0.6} height={8} />
      </Card>
      <Card variant="warn" padding={14} style={styles.goalRow}>
        <Text style={styles.goalEmoji}>🏆</Text>
        <Text style={[styles.goalTitle, { color: theme.warn }]}>Nova conquista!</Text>
      </Card>
    </View>
  );
}

function ArtTile({ glyph, label, tile, color }: { glyph: string; label: string; tile: ViewStyle; color: string }) {
  const styles = useStyles();
  return (
    <View style={styles.tileWrap}>
      <View style={[styles.tile, tile]}>
        <Text style={[styles.glyph, { color }]}>{glyph}</Text>
      </View>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  pressed: { opacity: 0.7 },

  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, minHeight: 44 },
  brand: { ...display(24), color: t.ink },
  brandIa: { color: t.acTx },
  skip: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: pill, borderWidth: 1.5, borderColor: t.ln },
  skipText: { fontSize: 14, fontFamily: fonts.bold, color: t.ink },

  pager: { flex: 1 },
  page: { paddingHorizontal: 24, justifyContent: 'center', gap: 12 },
  art: { marginBottom: 28 },
  title: { ...display(40, 44), color: t.ink },
  text: { fontSize: 16, lineHeight: 24, fontFamily: fonts.medium, color: t.mut },

  bottom: { paddingHorizontal: 24, gap: 20 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: pill, backgroundColor: t.ln },
  dotOn: { width: 24, backgroundColor: t.ac },

  artStack: { gap: 14 },
  heroLabel: { fontSize: 13, fontFamily: fonts.semibold, color: t.heroMut },
  heroValue: { ...display(30, 34), color: t.heroInk },
  heroBar: { marginTop: 8 },

  tiles: { flexDirection: 'row', gap: 12 },
  tileWrap: { flex: 1, alignItems: 'center', gap: 10 },
  tile: { width: 84, height: 84, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  tileAccent: { backgroundColor: t.ac },
  tileAi: { backgroundColor: t.aiBg },
  tilePlain: { backgroundColor: t.sf, borderWidth: 1, borderColor: t.ln },
  glyph: { fontSize: 34, fontFamily: fonts.display },
  tileLabel: { fontSize: 13, fontFamily: fonts.semibold, color: t.ink },

  goalRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  goalEmoji: { fontSize: 26 },
  goalTitle: { flex: 1, fontSize: 15, fontFamily: fonts.bold, color: t.ink },
  goalPct: { ...display(24), color: t.acTx },
}));
