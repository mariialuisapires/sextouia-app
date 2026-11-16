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

O `npm start` usa um perfil do Expo separado, em `~/.expo-pessoal`. Para entrar nesse perfil, rode `npm run expo:login`.

## Verificações

```bash
npx tsc --noEmit   # tipos
npx expo lint      # lint
```
