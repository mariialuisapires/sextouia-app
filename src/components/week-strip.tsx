import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { makeStyles, useTheme } from '@/contexts/theme';
import { darkTheme, fonts, pill } from '@/constants/theme';
import { addDays } from '@/utils/date';

const LABELS = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'];
const NAMES = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const FRIDAY = 4;

/** Motivo da marca no Login: 7 barrinhas da semana, com a sexta acesa. */
export function WeekBars() {
  const styles = useStyles();
  return (
    <View accessible accessibilityLabel="Semana de segunda a domingo, com a sexta em destaque">
      <View style={styles.grid}>
        {LABELS.map((l, i) => (
          <View key={l} style={[styles.bar, i === FRIDAY && styles.barOn]} />
        ))}
      </View>
      <View style={[styles.grid, styles.labels]}>
        {LABELS.map((l, i) => (
          <Text key={l} style={[styles.barLabel, i === FRIDAY && styles.barLabelOn]}>
            {l}
          </Text>
        ))}
      </View>
    </View>
  );
}

type DaysProps = {
  /** Segunda-feira da semana ("AAAA-MM-DD"). */
  weekStart: string;
  /** Hoje ("AAAA-MM-DD"), no fuso do aparelho. */
  today: string;
  /** Relógio da comemoração do onboarding (ms): os dias acendem em onda, de segunda a domingo. */
  wave?: SharedValue<number>;
};

/**
 * Faixa da semana no Início: dias que já passaram apagados, hoje em destaque claro,
 * a sexta com contorno verde-limão e os dias que faltam só com contorno.
 */
export function WeekDays({ weekStart, today, wave }: DaysProps) {
  const styles = useStyles();
  const { theme } = useTheme();
  return (
    <View style={styles.grid}>
      {LABELS.map((l, i) => {
        const iso = addDays(weekStart, i);
        const isToday = iso === today;
        const isPast = iso < today;
        const isFriday = i === FRIDAY;
        const tone = isToday ? styles.today : isFriday ? styles.friday : isPast ? styles.past : styles.future;
        const textColor = isToday ? theme.bg : isFriday ? theme.acTx : isPast ? theme.mut : theme.ink;
        const label = `${NAMES[i]}, dia ${Number(iso.slice(8))}${isToday ? ', hoje' : ''}`;

        if (wave) {
          const background = isToday ? theme.ink : isPast ? theme.sf2 : 'transparent';
          const border = isToday ? theme.ink : isFriday ? theme.acTx : isPast ? 'transparent' : theme.ln;
          return (
            <WaveDay
              key={iso}
              index={i}
              wave={wave}
              label={l}
              day={iso.slice(8)}
              colors={{ background, border, text: textColor }}
            />
          );
        }

        return (
          <View
            key={iso}
            style={[styles.day, tone]}
            accessible
            accessibilityLabel={label}>
            <Text style={[styles.dayLabel, { color: textColor }]}>{l}</Text>
            <Text style={[styles.dayNumber, { color: textColor }]}>{iso.slice(8)}</Text>
          </View>
        );
      })}
    </View>
  );
}

type WaveDayProps = {
  index: number;
  wave: SharedValue<number>;
  label: string;
  day: string;
  colors: { background: string; border: string; text: string };
};

const WAVE_ON = darkTheme.ac;
const WAVE_INK = darkTheme.bg;

/** Dia da faixa durante a onda: acende em verde-limão e dá um "pulo" (escala 1 → 1,2 → 1). */
function WaveDay({ index, wave, label, day, colors }: WaveDayProps) {
  const styles = useStyles();
  // Sempre devolve todas as propriedades: o Reanimated mantém o último valor das que somem do estilo.
  const box = useAnimatedStyle(() => {
    const x = (wave.value - (100 + index * 90)) / 280;
    const e = x < 0 ? 0 : x > 1 ? 1 : x;
    const on = e > 0 && wave.value < 1400;
    return {
      backgroundColor: on ? WAVE_ON : colors.background,
      borderColor: on ? WAVE_ON : colors.border,
      transform: [{ scale: on ? 1 + 0.2 * Math.sin(Math.PI * e) : 1 }],
    };
  });
  const text = useAnimatedStyle(() => {
    const on = wave.value >= 100 + index * 90 && wave.value < 1400;
    return { color: on ? WAVE_INK : colors.text };
  });

  return (
    <Animated.View style={[styles.day, box]}>
      <Animated.Text style={[styles.dayLabel, text]}>{label}</Animated.Text>
      <Animated.Text style={[styles.dayNumber, text]}>{day}</Animated.Text>
    </Animated.View>
  );
}

const useStyles = makeStyles((t) => ({
  grid: { flexDirection: 'row', gap: 6 },
  labels: { marginTop: 8 },
  bar: { flex: 1, height: 6, borderRadius: pill, backgroundColor: t.ln },
  barOn: { backgroundColor: t.ac },
  barLabel: { flex: 1, textAlign: 'center', fontSize: 10, fontFamily: fonts.bold, letterSpacing: 0.8, color: t.mut },
  barLabelOn: { color: t.acTx },
  day: {
    flex: 1,
    height: 58,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  today: { backgroundColor: t.ink, borderColor: t.ink },
  friday: { borderColor: t.acTx },
  past: { backgroundColor: t.sf2, borderColor: 'transparent' },
  future: { borderColor: t.ln },
  dayLabel: { fontSize: 9, fontFamily: fonts.extrabold, letterSpacing: 0.7, opacity: 0.85 },
  dayNumber: { fontSize: 16, fontFamily: fonts.bold, fontVariant: ['tabular-nums'] },
}));
