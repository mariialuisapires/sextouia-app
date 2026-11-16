# SextouIA (app)

App Expo do SextouIA, o TCC de Maria Pires (ADS, ULBRA Torres). As regras completas do projeto, a API (endpoints, regras do banco) e o plano de sprints estão no `CLAUDE.md` do repositório da API, em `~/Downloads/sextouia` ([sextouia-api](https://github.com/mariialuisapires/sextouia-api)). Leia esse arquivo antes de mudar algo que dependa da API.

## Como trabalhar

- Responda sempre em português do Brasil.
- Antes de criar ou alterar arquivos, explique em poucas linhas o que vai produzir e por quê.
- Ao concluir: rode `npx tsc --noEmit` e `npx expo lint`, mostre como testar no celular e sugira a mensagem de commit. Não faça commit sem a Maria pedir.
- Nunca coloque segredos em arquivos versionados nem em variáveis `EXPO_PUBLIC_` (elas vão dentro do app).
- Contas pessoais apenas:
  - Expo: rode com `npm start`, que usa o perfil `~/.expo-pessoal` (conta `mariapiress`), nunca a conta da empresa do `~/.expo`.
  - GitHub: `GH_CONFIG_DIR=$HOME/.gh-pessoal` (conta `mariialuisapires`).

## App

- **Stack:** Expo SDK 58, Expo Router (`src/app`, `Stack.Protected` com `redirectTo`), React Query, axios (`src/services/api.ts`, timeout de 60s e `warmUpApi()` para acordar o Render), SecureStore (token), React Compiler e fonte Inter.
- **URL da API:** `EXPO_PUBLIC_API_URL` no `.env`, a partir do `.env.example`. Use o IP do Mac na rede (`ipconfig getifaddr en0`) ou a URL do Render.
- **Navegação:** tab bar com 5 itens: Início, Transações, + (abre Nova Transação), Metas e Perfil.
- **Visual:** a referência é o `docs/prototipo_sextouia.html` do repositório da API. Tokens:
  - primária `#2E86AB`, primária escura `#1A5276`, primária clara `#E8F4F8`;
  - fundo `#F8FAFC`, superfície `#FFFFFF`, borda `#E2E8F0`;
  - texto `#0F172A` / `#475569` / `#94A3B8`;
  - verde `#10B981`, vermelho `#EF4444`, laranja `#F59E0B`, roxo `#8B5CF6`, rosa `#EC4899`;
  - raio 14px, fonte Inter.
- **Ícones de categoria:** as categorias padrão guardam o nome do ícone, e o app converte; as personalizadas guardam o emoji.
- **React Compiler:** evite `?.` em valores iniciais dentro do componente, porque o compilador gerou acesso sem proteção. Use helpers fora do componente, como o `toFormValues`.
