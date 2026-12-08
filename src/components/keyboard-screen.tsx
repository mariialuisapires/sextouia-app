import type { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, type StyleProp, type ViewStyle } from 'react-native';

import { makeStyles } from '@/contexts/theme';

type Props = PropsWithChildren<{ contentStyle?: StyleProp<ViewStyle> }>;

/** Tela com formulário: rola e sobe o conteúdo quando o teclado abre. */
export function KeyboardScreen({ children, contentStyle }: Props) {
  const styles = useStyles();
  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, contentStyle]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((t) => ({
  flex: { flex: 1, backgroundColor: t.bg },
  content: { flexGrow: 1 },
}));
