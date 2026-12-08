// Flags do onboarding, guardadas no celular (SecureStore), uma por usuário.
// Nada disso vai para a API: o progresso dos "Primeiros passos" é calculado com os dados que a API já devolve.
import * as SecureStore from 'expo-secure-store';

/** Boas-vindas: "pending" só é gravado no cadastro; o login nunca grava, então conta antiga não vê. */
export type WelcomeFlag = 'pending' | 'done' | null;
/** Card "Primeiros passos": "active" no cadastro; "closed" depois do parabéns ou do "Ocultar". */
export type FirstStepsFlag = 'active' | 'closed' | null;

export type OnboardingLocal = {
  firstSteps: FirstStepsFlag;
  /** A pessoa já viu uma análise na tela Sugestão (neste celular). */
  analysisSeen: boolean;
};

// O SecureStore só aceita letras, números, ".", "-" e "_" na chave; o id do usuário é um UUID.
const welcomeKey = (userId: string) => `sextouia.welcome.${userId}`;
const firstStepsKey = (userId: string) => `sextouia.firststeps.${userId}`;
const analysisKey = (userId: string) => `sextouia.analysis.${userId}`;

export const onboardingKeys = {
  local: (userId: string) => ['onboarding', userId] as const,
};

export async function getWelcomeFlag(userId: string): Promise<WelcomeFlag> {
  const value = await SecureStore.getItemAsync(welcomeKey(userId));
  return value === 'pending' || value === 'done' ? value : null;
}

/** Chamado só no cadastro: liga as boas-vindas e o card de primeiros passos para esta conta. */
export async function startOnboarding(userId: string): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(welcomeKey(userId), 'pending'),
    SecureStore.setItemAsync(firstStepsKey(userId), 'active'),
  ]);
}

export async function finishWelcomeFlag(userId: string): Promise<void> {
  await SecureStore.setItemAsync(welcomeKey(userId), 'done');
}

export async function getOnboardingLocal(userId: string): Promise<OnboardingLocal> {
  const [firstSteps, analysis] = await Promise.all([
    SecureStore.getItemAsync(firstStepsKey(userId)),
    SecureStore.getItemAsync(analysisKey(userId)),
  ]);
  return {
    firstSteps: firstSteps === 'active' || firstSteps === 'closed' ? firstSteps : null,
    analysisSeen: analysis === 'seen',
  };
}

export async function closeFirstSteps(userId: string): Promise<void> {
  await SecureStore.setItemAsync(firstStepsKey(userId), 'closed');
}

export async function markAnalysisSeen(userId: string): Promise<void> {
  await SecureStore.setItemAsync(analysisKey(userId), 'seen');
}
