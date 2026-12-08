import { Text, View } from 'react-native';

import { makeStyles } from '@/contexts/theme';
import { fonts } from '@/constants/theme';

import { Button } from './button';
import { Card } from './card';

type Action = { title: string; onPress: () => void };

type Props = {
  emoji?: string;
  title: string;
  text?: string;
  /** Ação principal (botão verde-limão). */
  primary?: Action;
  /** Ação de apoio (botão de contorno), ao lado da principal. */
  secondary?: Action;
};

/** Tela vazia com frase e ação: em vez de só "nada aqui", diz o que fazer em seguida. */
export function EmptyState({ emoji, title, text, primary, secondary }: Props) {
  const styles = useStyles();
  return (
    <Card gap={6} style={styles.card}>
      {emoji ? <Text style={styles.emoji}>{emoji}</Text> : null}
      <Text style={styles.title}>{title}</Text>
      {text ? <Text style={styles.text}>{text}</Text> : null}
      {primary || secondary ? (
        <View style={styles.actions}>
          {primary ? <Button title={primary.title} compact style={styles.flex} onPress={primary.onPress} /> : null}
          {secondary ? (
            <Button title={secondary.title} variant="secondary" compact style={styles.flex} onPress={secondary.onPress} />
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

const useStyles = makeStyles((t) => ({
  card: { alignItems: 'center', paddingVertical: 22 },
  emoji: { fontSize: 32 },
  title: { fontSize: 16, fontFamily: fonts.bold, color: t.ink, textAlign: 'center' },
  text: { fontSize: 13, lineHeight: 19, fontFamily: fonts.medium, color: t.mut, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 10, alignSelf: 'stretch', marginTop: 10 },
  flex: { flex: 1, paddingHorizontal: 12 },
}));
