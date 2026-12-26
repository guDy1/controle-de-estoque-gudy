# Instruções para quem mexer neste projeto

- O app e a documentação são em **português do Brasil**. O usuário é iniciante no Windows: explique passos sem jargão.
- **Controle de versão (obrigatório em toda mudança):**
  1. Aumente `version` no `package.json` (e rode `npm install --package-lock-only` para atualizar o `package-lock.json`):
     CORREÇÃO para consertos, MENOR para funcionalidade nova, MAIOR para mudanças grandes.
  2. Adicione a versão no topo do `CHANGELOG.md`, com data (DD/MM/AAAA) e seções Adicionado / Mudado / Corrigido / Removido.
  3. Ponha o número da versão no título do pull request, ex.: `v1.3.0: ...`.
  4. Depois do merge, a tag `vX.Y.Z` e a release no GitHub (com o texto do CHANGELOG) são criadas pelo dono do repositório: Releases → Draft a new release.
- A versão aparece no rodapé do app (vem do `package.json` via `__VERSAO__` no `vite.config.ts`).
- Rode `npm test` e `npm run build` antes de abrir o pull request.
- Os dados ficam no navegador (IndexedDB) e, com a sincronização ligada, no arquivo `estoque.json` do repositório privado `estoque-da-casa-dados` do usuário (`src/sync`). Nunca ponha dados ou chaves neste repositório, que é público.
- Mudou o formato de `Item`? Atualize também `src/domain/sincronia.ts` (comparação dos campos).
- Ao mudar o formato no navegador, aumente a versão do banco em `src/data/indexeddb.ts` com uma migração que não apague os dados, e teste a migração.
