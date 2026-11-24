# SextouIA (app)

Aplicativo do **SextouIA**, um app de planejamento financeiro com **ciclo semanal** e **IA**, feito para jovens de 18 a 30 anos.
É o TCC de Análise e Desenvolvimento de Sistemas (ULBRA Torres) de Maria Pires.

A API, o banco de dados, o deploy e a documentação do projeto ficam no repositório **[sextouia-api](https://github.com/mariialuisapires/sextouia-api)**.

## Telas

| Tela | Arquivo |
| --- | --- |
| Entrar e Cadastro | `src/app/(auth)/login.tsx`, `src/app/(auth)/cadastro.tsx` |
| Início (saldo da semana, metas, dica) | `src/app/(tabs)/index.tsx` |
| Transações (filtros, navegação por semana) | `src/app/(tabs)/transacoes.tsx`, `src/app/transacao/nova.tsx` |
| Metas e aportes | `src/app/(tabs)/metas.tsx`, `src/app/meta/nova.tsx`, `src/app/meta/[id].tsx` |
| Importar extrato (OFX/CSV) e Categorização | `src/app/importar.tsx`, `src/app/categorizacao.tsx` |
| Sugestão da semana | `src/app/sugestao.tsx` |
| Perfil, Conquistas, Renda, Categorias, Histórico | `src/app/(tabs)/perfil.tsx`, `src/app/conquistas.tsx`, `src/app/renda.tsx`, `src/app/categorias.tsx`, `src/app/historico.tsx` |

## Stack

React Native + Expo SDK 58 (TypeScript), Expo Router, React Query, axios, Expo SecureStore (sessão) e Expo Document Picker (extratos).

## Rodar

Pré-requisitos:
- Node 20+.
- O app **Expo Go** no celular, na mesma rede Wi-Fi do computador.
- A API rodando (veja o [sextouia-api](https://github.com/mariialuisapires/sextouia-api)).

```bash
npm install
cp .env.example .env   # e coloque o endereço da API (veja abaixo)
npm start              # escaneie o QR code com o Expo Go
```

No `.env`, use uma destas URLs para `EXPO_PUBLIC_API_URL`:
- **API no computador:** `http://<IP do computador>:5080/api`. Descubra o IP com `ipconfig getifaddr en0`; `localhost` não funciona no celular.
- **API publicada no Render:** `https://<serviço>.onrender.com/api`.

Depois de trocar o `.env`, reinicie com `npm start -- --clear`.

O `npm start` usa um perfil do Expo separado, em `~/.expo-pessoal` (no Windows, `C:\Users\<você>\.expo-pessoal`), por meio do `scripts/expo.mjs`. Para entrar nesse perfil, rode `npm run expo:login`. O Expo Go do celular precisa estar logado na mesma conta.

### No Windows

Os comandos `npm install`, `npm start` e `npm run expo:login` funcionam igual no cmd, no PowerShell e no Git Bash. O que muda:

- Copiar o `.env`: `copy .env.example .env` (cmd) ou `Copy-Item .env.example .env` (PowerShell).
- Descobrir o IP do computador: rode `ipconfig` e use o **Endereço IPv4** do adaptador Wi-Fi em `EXPO_PUBLIC_API_URL=http://<IPv4>:5080/api`.
- Na primeira vez que a API (`dotnet watch ... --urls http://0.0.0.0:5080`) e o Metro rodarem, o Firewall do Windows pergunta se libera o acesso: marque **Redes privadas** e permita. Sem isso, o celular não alcança o computador.
- Se o celular não conectar mesmo assim, rode `npm start -- --tunnel`.

Para só testar o app, sem rodar nada no computador, o caminho mais simples é instalar o APK (Android), que já aponta para a API publicada no Render.

## Gerar o APK para teste (Android)

O APK é gerado na nuvem pelo EAS, com a conta Expo pessoal `mariapiress` (fixada em `owner` no `app.json`). A URL da API usada no APK fica em `eas.json` (perfil `preview`), porque o `.env` não vai para o build.

O `eas-cli` não respeita o perfil `~/.expo-pessoal`. Por isso, os comandos usam um token de acesso pessoal guardado no Keychain do Mac:

1. Em expo.dev, logado como `mariapiress`, crie um token em **Account settings → Access tokens**.
2. Guarde o token no Keychain. O comando abaixo pede o token sem mostrá-lo na tela:
   ```bash
   security add-generic-password -a mariapiress -s sextouia-expo-token -w
   ```
3. Confira a conta com `npm run eas -- whoami`. Deve aparecer `mariapiress`.
4. Gere o APK com `npm run apk`. Ao terminar, o EAS mostra um link e um QR code para instalar no Android.

Sem o token no Keychain, os scripts param sem fazer nada. Nunca rode `eas` ou `npx eas-cli` diretamente. Esses dois scripts (`npm run eas` e `npm run apk`) só funcionam no macOS, porque leem o token do Keychain.

## Verificações

```bash
npx tsc --noEmit   # tipos
npx expo lint      # lint
```
