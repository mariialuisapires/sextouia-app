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

- **Stack:** Expo SDK 58, Expo Router (`src/app`, `Stack.Protected` com `redirectTo`), React Query, axios (`src/services/api.ts`, timeout de 60s e `warmUpApi()` para acordar o Render), SecureStore (token), React Compiler e fontes Space Grotesk + Manrope.
- **URL da API:** `EXPO_PUBLIC_API_URL` no `.env`, a partir do `.env.example`. Use o IP do Mac na rede (`ipconfig getifaddr en0`) ou a URL do Render.
- **Navegação:** tab bar com 5 itens: Início, Transações, + (abre Nova Transação), Metas e Perfil.
- **Visual:** redesign "Noite" (escuro) e versão clara "Dia", com as mesmas chaves semânticas. A referência é o `docs/redesign/README.md` do repositório da API, e os valores ficam em `src/constants/theme.ts` (`darkTheme`, `lightTheme`).
  - **Tema:** a escolha fica em Perfil → Aparência (Sistema, Claro ou Escuro); o padrão é Sistema. É guardada no aparelho (`sextouia.theme`) por `src/contexts/theme.tsx`.
  - **Estilos:** nunca importe cores fixas. Use `const useStyles = makeStyles((t) => ({ ... }))` e, dentro do componente, `const styles = useStyles()`. Para cor inline (`tintColor`, `ProgressBar`), use `const { theme } = useTheme()`.
  - **`display(size)`:** não define cor; sempre acrescente `color` no estilo, senão o texto fica preto no tema escuro.
  - **Lima:** `ac` é só preenchimento (botão, FAB, barras); como texto ou link, use `acTx` (no claro vira verde-oliva).
- **Testar as telas no navegador:** `npm run web`. Na web, `src/services/storage.ts` troca o SecureStore por `localStorage`. A API não libera CORS, então o navegador de teste precisa rodar com `--disable-web-security` (perfil descartável).
- **Ícones de categoria:** as categorias padrão guardam o nome do ícone, e o app converte; as personalizadas guardam o emoji.
- **React Compiler:** evite `?.` em valores iniciais dentro do componente, porque o compilador gerou acesso sem proteção. Use helpers fora do componente, como o `toFormValues`.
