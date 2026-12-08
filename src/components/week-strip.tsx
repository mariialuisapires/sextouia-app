import { StyleSheet, Text, View } from 'react-native';

import { fonts, pill, theme } from '@/constants/theme';
import { addDays } from '@/utils/date';

const LABELS = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'];
const NAMES = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const FRIDAY = 4;

/** Motivo da marca no Login: 7 barrinhas da semana, com a sexta acesa. */
export function WeekBars() {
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
};

/**
 * Faixa da semana no Início: dias que já passaram apagados, hoje em destaque claro,
 * a sexta com contorno verde-limão e os dias que faltam só com contorno.
 */
export function WeekDays({ weekStart, today }: DaysProps) {
  return (
    <View style={styles.grid}>
      {LABELS.map((l, i) => {
        const iso = addDays(weekStart, i);
        const isToday = iso === today;
        const isPast = iso < today;
        const isFriday = i === FRIDAY;
        const tone = isToday ? styles.today : isFriday ? styles.friday : isPast ? styles.past : styles.future;
        const textColor = isToday ? theme.bg : isFriday ? theme.acTx : isPast ? theme.mut : theme.ink;

        return (
          <View
            key={iso}
            style={[styles.day, tone]}
            accessible
            accessibilityLabel={`${NAMES[i]}, dia ${Number(iso.slice(8))}${isToday ? ', hoje' : ''}`}>
            <Text style={[styles.dayLabel, { color: textColor }]}>{l}</Text>
            <Text style={[styles.dayNumber, { color: textColor }]}>{iso.slice(8)}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', gap: 6 },
  labels: { marginTop: 8 },
  bar: { flex: 1, height: 6, borderRadius: pill, backgroundColor: theme.ln },
  barOn: { backgroundColor: theme.ac },
  barLabel: { flex: 1, textAlign: 'center', fontSize: 10, fontFamily: fonts.bold, letterSpacing: 0.8, color: theme.mut },
  barLabelOn: { color: theme.acTx },
  day: {
    flex: 1,
    height: 58,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  today: { backgroundColor: theme.ink, borderColor: theme.ink },
  friday: { borderColor: theme.acTx },
  past: { backgroundColor: theme.sf2, borderColor: 'transparent' },
  future: { borderColor: theme.ln },
  dayLabel: { fontSize: 9, fontFamily: fonts.extrabold, letterSpacing: 0.7, opacity: 0.85 },
  dayNumber: { fontSize: 16, fontFamily: fonts.bold, fontVariant: ['tabular-nums'] },
});
