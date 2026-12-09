// Comemoração do fim dos "Primeiros passos" (conceito B "Sextou" do handoff de design).
// Os dias da semana acendem em onda, a sexta vira um círculo verde-limão que cobre a tela, entram
// as faixas e a tipografia com confete e, ao tocar no botão, tudo se recolhe para dentro do "+".
//
// Toda a animação sai de um relógio só: `t` (ms desde o início) e `d` (ms desde o toque no botão).
// Os dois andam no UI thread (withTiming linear); cada elemento calcula o próprio estado a partir deles.
// O React Native não tem clip-path: o círculo é uma View redonda com overflow hidden, e o conteúdo
// dentro dela é deslocado no sentido contrário para ficar parado na tela.
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Modal, Pressable, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/contexts/theme';
import { PlusIcon } from '@/components/icons';
import { WeekDays } from '@/components/week-strip';
import { darkTheme, display, fonts } from '@/constants/theme';

// Cores fixas (iguais nos temas claro e escuro): a tela é sempre verde-limão.
const LIME = darkTheme.ac;
const INK = darkTheme.bg;
const PURPLE = darkTheme.ai;
const BONE = darkTheme.ink;
const SUB_INK = '#1E2408';

/** Linha do tempo (ms). */
const OPEN = [850, 1350] as const; // círculo abrindo
const DARK_STATUS_AT = 1110; // raio passa de 260px: status bar escura
const WAVE_END = 1400; // fim da onda (a cópia da faixa da semana sai)
const CONFETTI_AT = 1400;
const CONFETTI_LIFE = 4600;
const READY_AT = 2000; // o botão só aceita toque daqui em diante
const OUT = 1080; // saída completa
const LIGHT_STATUS_AT = 560; // na saída, raio volta a ficar menor que 260px
/** O relógio corre até a pessoa tocar no botão; 10 minutos bastam. */
const CLOCK_END = 600_000;

const linear = { easing: Easing.linear, reduceMotion: ReduceMotion.Never };

/** Medidas da tela de referência (390 × 844, com 54 de status bar e 34 de indicador). */
const DESIGN_W = 390;
const DESIGN_H = 756;

function clamp01(x: number) {
  'worklet';
  return x < 0 ? 0 : x > 1 ? 1 : x;
}
function progress(t: number, a: number, b: number) {
  'worklet';
  return clamp01((t - a) / (b - a));
}
function easeOutCubic(x: number) {
  'worklet';
  return 1 - Math.pow(1 - x, 3);
}
function easeInOutCubic(x: number) {
  'worklet';
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}
function easeOutExpo(x: number) {
  'worklet';
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

export type ScreenRect = { x: number; y: number; width: number; height: number };
type Point = { x: number; y: number };

type Props = {
  firstName: string;
  /** Faixa da semana do Início, medida na tela, para a onda e para o círculo sair da sexta. */
  week: { weekStart: string; today: string; rect: ScreenRect } | null;
  /** Centro do botão + da tab bar, para onde tudo se recolhe. */
  fab: Point;
  onDone: () => void;
};

export function OnboardingCelebration({ firstName, week, fab, onDone }: Props) {
  const { theme } = useTheme();
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();

  const t = useSharedValue(0);
  const d = useSharedValue(-1);
  const fade = useSharedValue(0); // só no modo "Reduzir movimento"

  const [ready, setReady] = useState(false);
  const [darkStatus, setDarkStatus] = useState(false);
  const [showWave, setShowWave] = useState(!reduced && week !== null);
  const [showConfetti, setShowConfetti] = useState(!reduced);
  const [particles] = useState(() => makeParticles(W, H));
  const leaving = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  function later(ms: number, fn: () => void) {
    timers.current.push(setTimeout(fn, ms));
  }

  useEffect(() => {
    const list = timers.current;
    const at = (ms: number, fn: () => void) => list.push(setTimeout(fn, ms));
    if (reduced) {
      fade.set(withTiming(1, { duration: 200, reduceMotion: ReduceMotion.Never }));
      at(0, () => setDarkStatus(true));
      at(200, () => setReady(true));
    } else {
      t.set(withTiming(CLOCK_END, { duration: CLOCK_END, ...linear }));
      at(DARK_STATUS_AT, () => setDarkStatus(true));
      at(WAVE_END + 50, () => setShowWave(false));
      at(READY_AT, () => setReady(true));
      at(CONFETTI_AT + CONFETTI_LIFE, () => setShowConfetti(false));
    }
    return () => list.forEach(clearTimeout);
  }, [reduced, t, fade]);

  function dismiss() {
    if (!ready || leaving.current) return;
    leaving.current = true;
    if (reduced) {
      fade.set(withTiming(0, { duration: 200, reduceMotion: ReduceMotion.Never }));
      later(220, () => {
        setDarkStatus(false);
        onDone();
      });
      return;
    }
    d.set(withTiming(OUT, { duration: OUT + 1, ...linear }));
    later(LIGHT_STATUS_AT, () => setDarkStatus(false));
    later(OUT + 20, onDone);
  }

  // Geometria: o círculo nasce no centro da pílula da sexta e morre no centro do +.
  const sex = week ? fridayCenter(week.rect) : { x: W * 0.63, y: insets.top + 110 };
  const rMax = Math.hypot(W, H) + 24;

  const circle = useAnimatedStyle(() => {
    if (reduced) return { left: 0, top: 0, width: W, height: H, borderRadius: 0, opacity: fade.value };
    const out = d.value >= 0;
    const r = rMax * easeInOutCubic(progress(t.value, OPEN[0], OPEN[1])) * (1 - easeInOutCubic(progress(d.value, 150, 800)));
    const c = out ? fab : sex;
    return { left: c.x - r, top: c.y - r, width: 2 * r, height: 2 * r, borderRadius: r, opacity: 1 };
  });
  const inside = useAnimatedStyle(() => {
    if (reduced) return { left: 0, top: 0, opacity: 1 };
    const out = d.value >= 0;
    const r = rMax * easeInOutCubic(progress(t.value, OPEN[0], OPEN[1])) * (1 - easeInOutCubic(progress(d.value, 150, 800)));
    const c = out ? fab : sex;
    return { left: r - c.x, top: r - c.y, opacity: out ? 1 - progress(d.value, 0, 200) : 1 };
  });

  // Palco: a tela de referência escalada para caber entre a status bar e o indicador de gestos.
  const avail = H - insets.top - insets.bottom;
  const k = Math.min(1.15, W / DESIGN_W, avail / DESIGN_H);
  const top = insets.top;

  const name = firstName.trim();
  const lines = ['Primeiros', 'passos', 'dados,', name ? `${name}!` : 'parabéns!'];
  const band2 = name ? `PARABÉNS, ${name.toUpperCase()} ✦ PRIMEIROS PASSOS ✦` : 'PARABÉNS ✦ PRIMEIROS PASSOS ✦';

  return (
    <Modal
      transparent
      visible
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={dismiss}>
      {darkStatus ? <StatusBar style="dark" /> : null}
      <View style={{ flex: 1 }} accessibilityViewIsModal>
        {showWave && week ? (
          <View style={{ position: 'absolute', left: week.rect.x, top: week.rect.y, width: week.rect.width }}>
            <WeekDays weekStart={week.weekStart} today={week.today} wave={t} />
          </View>
        ) : null}

        <Animated.View style={[{ position: 'absolute', overflow: 'hidden', backgroundColor: LIME }, circle]}>
          <Animated.View style={[{ position: 'absolute', width: W, height: H }, inside]}>
            <Band
              t={t}
              text="SEXTOU IA ✦ TUDO CONFIGURADO ✦"
              direction="left"
              top={top + 42 * k}
              rotate="-5deg"
              background={INK}
              color={LIME}
              k={k}
              width={W}
            />

            <View
              style={{ position: 'absolute', left: 24, top: top + 124 * k, width: W - 48 }}
              accessible
              accessibilityRole="header"
              accessibilityLabel={lines.join(' ')}>
              {lines.map((line, i) => (
                <KineticLine key={line + i} t={t} index={i} distance={W + 60} reduced={reduced} size={60 * k}>
                  {line}
                </KineticLine>
              ))}
            </View>

            <FadeUp t={t} from={1800} to={2200} shift={14} reduced={reduced} style={{ position: 'absolute', left: 24, right: 40, top: top + 380 * k }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 16 * k, lineHeight: 23 * k, color: SUB_INK }}>
                Você deu os primeiros passos no SextouIA. Agora é manter a semana no controle.
              </Text>
            </FadeUp>

            <Band
              t={t}
              text={band2}
              direction="right"
              top={top + 506 * k}
              rotate="3deg"
              background={PURPLE}
              color={INK}
              k={k}
              width={W}
            />

            <FadeUp
              t={t}
              from={2100}
              to={2500}
              shift={20}
              reduced={reduced}
              style={{ position: 'absolute', left: 24, right: 24, bottom: insets.bottom + 62 * k }}>
              <Pressable
                onPress={dismiss}
                disabled={!ready}
                style={({ pressed }) => ({
                  height: 58,
                  borderRadius: 29,
                  backgroundColor: INK,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.85 : 1,
                })}
                accessibilityRole="button"
                accessibilityState={{ disabled: !ready }}>
                <Text style={{ ...display(16), letterSpacing: 0, color: LIME }}>Começar a semana →</Text>
              </Pressable>
            </FadeUp>
          </Animated.View>
        </Animated.View>

        <FabPulse d={d} fab={fab} color={theme.ac} ink={theme.acInk} />

        {showConfetti ? (
          <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} pointerEvents="none">
            {particles.map((p, i) => (
              <ConfettiPiece key={i} p={p} t={t} />
            ))}
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

/** Centro da pílula SEX (5ª de 7, com 6px entre elas). */
function fridayCenter(rect: ScreenRect): Point {
  const pill = (rect.width - 6 * 6) / 7;
  return { x: rect.x + 4 * (pill + 6) + pill / 2, y: rect.y + rect.height / 2 };
}

type BandProps = {
  t: SharedValue<number>;
  text: string;
  direction: 'left' | 'right';
  top: number;
  rotate: string;
  background: string;
  color: string;
  k: number;
  width: number;
};

/** Faixa inclinada de borda a borda com o texto rolando sem parar (60 px/s). */
function Band({ t, text, direction, top, rotate, background, color, k, width }: BandProps) {
  // A unidade de repetição é a largura real do texto, medida no primeiro layout, para o loop não dar salto.
  const [unit, setUnit] = useState(text.length * 10.5 * k);
  const reps = Math.ceil((width + 80) / Math.max(unit, 1)) + 2;
  const row = useAnimatedStyle(() => {
    const shift = (t.value * 0.06) % unit;
    return { transform: [{ translateX: direction === 'left' ? -shift : shift - unit }] };
  });

  return (
    <View
      style={{
        position: 'absolute',
        left: -40,
        width: width + 80,
        top,
        height: 46 * k,
        backgroundColor: background,
        transform: [{ rotate }],
        justifyContent: 'center',
        overflow: 'hidden',
      }}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden>
      {/* Linha bem larga: cada texto é medido sem limite de largura (não quebra nem corta). */}
      <Animated.View style={[{ flexDirection: 'row', width: 10000 }, row]}>
        {Array.from({ length: reps }, (_, i) => (
          <Text
            key={i}
            onLayout={i === 0 ? (e) => setUnit(e.nativeEvent.layout.width) : undefined}
            style={{ ...display(16 * k), letterSpacing: 0.32 * k, color, flexShrink: 0, paddingRight: 12 * k }}
            numberOfLines={1}>
            {text}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

type LineProps = {
  t: SharedValue<number>;
  index: number;
  distance: number;
  reduced: boolean;
  size: number;
  children: string;
};

/** Linha da tipografia cinética: entra pela esquerda (pares) ou pela direita (ímpares). */
function KineticLine({ t, index, distance, reduced, size, children }: LineProps) {
  const style = useAnimatedStyle(() => {
    if (reduced) return { transform: [{ translateX: 0 }] };
    const start = 1250 + index * 120;
    const p = easeOutExpo(progress(t.value, start, start + 600));
    return { transform: [{ translateX: (index % 2 ? 1 : -1) * distance * (1 - p) }] };
  });
  return (
    <Animated.Text
      style={[{ ...display(size, size * 0.98), letterSpacing: -0.045 * size, color: INK }, style]}
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.4}>
      {children}
    </Animated.Text>
  );
}

type FadeUpProps = {
  t: SharedValue<number>;
  from: number;
  to: number;
  shift: number;
  reduced: boolean;
  style: object;
  children: ReactNode;
};

/** Aparece subindo (easeOutCubic): subtítulo e botão. */
function FadeUp({ t, from, to, shift, reduced, style, children }: FadeUpProps) {
  const anim = useAnimatedStyle(() => {
    const e = reduced ? 1 : easeOutCubic(progress(t.value, from, to));
    return { opacity: e, transform: [{ translateY: (1 - e) * shift }] };
  });
  return <Animated.View style={[style, anim]}>{children}</Animated.View>;
}

/** Cópia do + por cima de tudo, só para o "pulso" do fim da saída (o + de verdade fica embaixo). */
function FabPulse({ d, fab, color, ink }: { d: SharedValue<number>; fab: Point; color: string; ink: string }) {
  const style = useAnimatedStyle(() => {
    const on = d.value >= 760;
    return {
      opacity: on ? 1 : 0,
      transform: [{ scale: on ? 1 + 0.22 * Math.sin(Math.PI * progress(d.value, 780, 1060)) : 1 }],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: fab.x - 27,
          top: fab.y - 27,
          width: 54,
          height: 54,
          borderRadius: 27,
          backgroundColor: color,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}>
      <PlusIcon color={ink} size={26} />
    </Animated.View>
  );
}

// ---------------------------------------------------------------- confete

type Particle = {
  x0: number;
  y0: number;
  vx: number;
  vy: number;
  rot0: number;
  vr: number;
  ph0: number;
  vph: number;
  w: number;
  h: number;
  /** 0 = retângulo, 1 = círculo, 2 = losango. */
  shape: 0 | 1 | 2;
  color: string;
};

const CONFETTI_COLORS = [INK, PURPLE, BONE]; // sem verde-limão: some no fundo

/** Dois "canhões" nos cantos de baixo, 90 peças cada, mirando para cima e para o centro. */
function makeParticles(W: number, H: number): Particle[] {
  const cannons = [
    { x: -10, y: H + 16, angle: -Math.PI * 0.36 },
    { x: W + 10, y: H + 16, angle: -Math.PI * 0.64 },
  ];
  const list: Particle[] = [];
  for (const c of cannons) {
    for (let i = 0; i < 90; i++) {
      const a = c.angle + (Math.random() - 0.5) * 0.55;
      const speed = 1100 + Math.random() * 800;
      const r = Math.random();
      list.push({
        x0: c.x,
        y0: c.y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        rot0: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 14,
        ph0: Math.random() * Math.PI * 2,
        vph: 5 + Math.random() * 9,
        w: 7 + Math.random() * 6,
        h: 3.5 + Math.random() * 3.5,
        shape: r < 0.28 ? 1 : r < 0.4 ? 2 : 0,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      });
    }
  }
  return list;
}

const GRAVITY = 1150; // px/s²
const DRAG = 3.6; // 1/s (velocidade terminal ~320 px/s)

/**
 * Uma peça de confete. Em vez de integrar quadro a quadro, usa a solução fechada do mesmo movimento
 * (gravidade + arrasto + balanço lateral), então a posição sai direto do relógio, no UI thread.
 */
function ConfettiPiece({ p, t }: { p: Particle; t: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const s = (t.value - CONFETTI_AT) / 1000;
    if (s <= 0 || s >= 4.5) {
      return { opacity: 0, transform: [{ translateX: p.x0 }, { translateY: p.y0 }, { rotate: '0rad' }, { scaleY: 1 }] };
    }
    const decay = (1 - Math.exp(-DRAG * s)) / DRAG;
    const sway = (40 * (Math.cos(p.ph0) - Math.cos(p.ph0 + p.vph * s))) / p.vph;
    const x = p.x0 + p.vx * decay + sway;
    const y = p.y0 + (GRAVITY / DRAG) * s + (p.vy - GRAVITY / DRAG) * decay;
    const phase = p.ph0 + p.vph * s;
    return {
      opacity: s > 3.6 ? (4.5 - s) / 0.9 : 1,
      transform: [
        { translateX: x },
        { translateY: y },
        { rotate: `${p.rot0 + p.vr * s}rad` },
        { scaleY: p.shape === 1 ? 1 : Math.cos(phase) },
      ],
    };
  });

  const size =
    p.shape === 1
      ? { width: p.h * 1.8, height: p.h * 1.8, borderRadius: p.h }
      : p.shape === 2
        ? { width: p.w * 0.75, height: p.w * 0.75, transform: [{ rotate: '45deg' }] }
        : { width: p.w, height: p.h };
  const box = p.shape === 2 ? p.w : Math.max(p.w, p.h * 1.8);

  return (
    <Animated.View
      style={[
        { position: 'absolute', left: -box / 2, top: -box / 2, width: box, height: box, alignItems: 'center', justifyContent: 'center' },
        style,
      ]}>
      <View style={[{ backgroundColor: p.color }, size]} />
    </Animated.View>
  );
}
