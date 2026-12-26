# Controle de Estoque guDy

App de lista de supermercado e controle de estoque para as coisas de casa.
Funciona no navegador (Chrome ou Edge), pode ser instalado como aplicativo no
Windows e no celular Android, e continua funcionando sem internet.

**No celular:** abra <https://gudy1.github.io/controle-de-estoque-gudy/> no Chrome
(veja [No celular Android](#no-celular-android)).

## Como funciona

1. **Estoque (o que tenho em casa):** cadastre os itens que você compra (arroz, detergente, café…).
2. **Acabou:** quando um item termina, clique em **Acabou**. Ele sai do estoque e vai para a lista de compras.
3. **Lista de compras:** no mercado, marque a caixinha de cada item que já pegou.
4. **Finalizar compra:** os itens marcados voltam para o estoque. Os que você não achou continuam na lista.

Outras coisas que dá para fazer:

- Adicionar um item direto na lista de compras (escolha **Na lista** antes de clicar em **Adicionar**).
- Editar ou excluir um item no ícone de lápis.
- Criar categorias novas (opção **+ Nova categoria…**).
- Buscar pelo nome. O app sugere os itens já cadastrados enquanto você digita, para não repetir.
- **Importar nota** (botão 🧾 no topo): o jeito mais rápido de cadastrar o que você comprou. Em vez de digitar item por item, tire uma foto da nota fiscal, escolha o PDF da nota ou cole o texto dela. O app encontra os itens, sugere a categoria e qual item do estoque cada um atualiza, e mostra tudo para você **conferir antes de salvar**. Itens que estavam na lista de compras voltam para o estoque, e os novos são cadastrados. A foto e o PDF são lidos no próprio computador, sem internet e sem enviar nada para fora.
  - PDF: use o arquivo que o mercado mandou por e-mail ou que você baixou do site da nota. Se o PDF for uma nota escaneada (só imagem), o app lê como se fosse uma foto.
  - Dica para colar o texto: aponte a câmera do celular para o QR code da nota. Abre a página da nota no site da Fazenda; copie a lista de itens e cole no app.
  - A leitura da foto não é perfeita (nota amassada, apagada ou com pouca luz atrapalha). Por isso existe a tela de conferência.
- **Sincronizar** (botão 🔄 no topo): deixa a mesma lista no computador e no celular (veja [Sincronizar PC e celular](#sincronizar-pc-e-celular)).
- **Cópia de segurança** (botão 💾 no topo): salva toda a lista num arquivo, para guardar ou abrir em outro aparelho. Nada é apagado ao abrir a cópia: os itens se juntam aos que já estão no aparelho, e se o mesmo item estiver nos dois fica a alteração mais recente.
- Trocar entre tema claro e escuro no botão 🌙/☀️.

**Atalhos de teclado:** `Enter` adiciona o item, `Ctrl+F` vai para a busca, `Esc` limpa a busca.

> Os dados ficam guardados **no aparelho, dentro do navegador**. Se você ligar a sincronização (🔄), ficam também num repositório privado
> da sua conta do GitHub. Sem a sincronização, limpar os dados de navegação do site apaga a lista. A foto da nota é usada só para ler os itens e não fica guardada.

---

## Passo a passo no Windows 11 (para iniciantes)

### 1. Instale o Node.js (só uma vez)

1. Acesse <https://nodejs.org> e baixe a versão **LTS** (o botão verde da esquerda).
2. Abra o arquivo baixado e clique em **Avançar** até o fim, deixando as opções padrão.
3. Para conferir, abra o **PowerShell** (aperte a tecla Windows, digite `PowerShell` e Enter) e rode:

   ```powershell
   node -v
   npm -v
   ```

   Se aparecerem números de versão (ex.: `v22.11.0`), deu certo.

> Se o PowerShell disser que "a execução de scripts foi desabilitada", rode uma vez
> `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, responda `S` e tente de novo.

### 2. Instale o Git (só uma vez)

O Git é o programa que baixa as versões novas do app. Ele também cuida do login no GitHub, se for preciso.

1. Acesse <https://git-scm.com/download/win> e baixe o instalador (**Click here to download**).
2. Abra o arquivo e clique em **Next** até o fim, deixando as opções padrão.
3. **Feche e abra de novo** o PowerShell e confira:

   ```powershell
   git --version
   ```

### 3. Baixe o projeto (só uma vez)

No PowerShell:

```powershell
cd $HOME\Desktop
git clone https://github.com/gudy1/controle-de-estoque-gudy.git
```

Na primeira vez abre uma janela pedindo login no GitHub. Escolha **Sign in with your browser**, entre na sua conta e autorize. O Git guarda o login, então não pede de novo.

Pronto: a pasta `controle-de-estoque-gudy` aparece na Área de Trabalho.

### 4. Abra o app

Na pasta do projeto, dê **dois cliques em `atualizar.bat`**. Ele:

1. baixa a versão mais nova do app;
2. instala o que precisa (`npm ci`);
3. prepara o app e abre no navegador em <http://localhost:4173>.

A janela preta precisa ficar aberta enquanto o app roda no navegador. Para parar, feche a janela (ou aperte `Ctrl+C` nela).

### 5. Instale como aplicativo (só uma vez)

Com o app aberto em `http://localhost:4173`:

- **Chrome:** clique no ícone de instalar (um monitor com seta) no canto direito da barra de endereço, ou em **⋮ → Transmitir, salvar e compartilhar → Instalar página como app**.
- **Edge:** clique em **⋯ → Aplicativos → Instalar este site como um aplicativo**.

O app ganha ícone no menu Iniciar e abre em janela própria. Depois de instalado,
**ele abre mesmo com a janela preta fechada e sem internet**: no dia a dia é só abrir
pelo menu Iniciar. O `atualizar.bat` só é preciso para pegar uma versão nova.

> Use sempre o mesmo endereço (`localhost:4173`). O navegador guarda os dados
> por endereço, então outro endereço ou porta mostraria uma lista vazia.

### Atualizar o app

1. Dê **dois cliques em `atualizar.bat`** e espere o navegador abrir.
2. Feche a janela preta.
3. Abra o app instalado. Aparece o aviso verde **"Versão nova disponível"**: clique em **Atualizar agora**. Seus itens continuam lá.

> **Importante:** cada endereço tem a sua própria lista. `localhost:4173` (o do `atualizar.bat`) e
> `gudy1.github.io/...` (o da internet) são endereços diferentes, então abrir um não mostra os itens do outro.
> Os itens não somem: eles continuam no endereço onde foram cadastrados. Para os dois ficarem iguais, ligue a sincronização (🔄) em cada um.
>
> Dica: o computador também pode usar o endereço da internet (<https://gudy1.github.io/controle-de-estoque-gudy/>), igual ao celular.
> Aí não precisa mais do `atualizar.bat`: as versões novas chegam sozinhas pelo aviso verde. Como é outro endereço, a lista começa vazia;
> ligue a sincronização nos dois endereços (veja [Sincronizar PC e celular](#sincronizar-pc-e-celular)).

### Já baixou pelo ZIP? Mude para o `atualizar.bat` sem perder nada

Seus itens ficam guardados **no navegador** (no endereço `localhost:4173`), não na pasta do projeto.
Por isso dá para trocar a pasta do ZIP pela pasta nova sem perder nada.

1. Se o app estiver rodando no PowerShell, aperte `Ctrl+C` ou feche a janela.
2. Faça os passos **2 (instalar o Git)** e **3 (baixar o projeto)** acima.
3. Na pasta nova, dê dois cliques em `atualizar.bat`. O navegador abre em `localhost:4173` com os seus itens de sempre.
4. Confira que está tudo lá e **só então** apague a pasta antiga do ZIP.

> Não rode a pasta antiga e a nova ao mesmo tempo: as duas usam a porta 4173, e a segunda
> mostra um erro dizendo que a porta está ocupada.

**Sem o `atualizar.bat`:** dá para fazer o mesmo à mão no PowerShell, dentro da pasta do projeto:
`git pull`, depois `npm ci` e `npm start`.

## No celular Android

O app fica publicado em **<https://gudy1.github.io/controle-de-estoque-gudy/>**. Não precisa instalar Node nem Git no celular.

### Abrir e instalar (só uma vez)

1. No celular, abra o **Chrome** e entre em <https://gudy1.github.io/controle-de-estoque-gudy/>.
2. Toque nos **três pontinhos (⋮)** no canto de cima e depois em **Adicionar à tela inicial** → **Instalar**.
   (Em alguns celulares aparece direto um aviso "Instalar app" na parte de baixo.)
3. O ícone **Estoque** aparece na tela inicial. A partir daí é só tocar nele: abre em tela cheia e **funciona até sem internet** (no mercado, por exemplo).

### Atualizar no celular

Quando sai uma versão nova, ela é publicada sozinha. Ao abrir o app com internet, aparece um aviso verde
**"Versão nova disponível"**: toque em **Atualizar agora**. Seus itens continuam lá.

Para conferir na hora, toque em **Procurar atualização**, no rodapé (ao lado do número da versão).

### Ligar a publicação (só uma vez, feito pelo dono do repositório)

1. No GitHub, abra o repositório → **Settings** → role até o fim → **Danger Zone** → **Change visibility** → **Make public**.
   Só o código do app fica visível. **Seus itens não ficam neste repositório**: eles ficam nos seus aparelhos e, com a sincronização ligada, num repositório privado separado.
2. Ainda em **Settings**, clique em **Pages** (menu da esquerda). Em **Source**, escolha **GitHub Actions**.
3. Clique na aba **Actions** → **Publicar no GitHub Pages** → **Run workflow** → **Run workflow** (botão verde).
   Em uns 2 minutos aparece um ✅ e o endereço passa a funcionar.

Depois disso, toda mudança que entra no `main` é publicada sozinha.

---

## Sincronizar PC e celular

A lista fica num repositório **privado** da sua conta do GitHub, e todos os aparelhos usam a mesma. É de graça e só precisa configurar uma vez.

### No computador

1. Abra o app onde estão os seus itens e confira no rodapé se a versão é **1.6.0 ou mais nova** (se não for, rode o `atualizar.bat`).
2. Clique em **🔄**, no topo.
3. Em **1. Crie o espaço da lista**, clique em **Abrir o GitHub**. Confira que está marcado **Private** e clique em **Create repository**. Volte para o app.
4. Em **2. Crie a chave**, clique em **Criar a chave**. Na página que abre:
   - em **Repository access**, marque **Only select repositories** e escolha **estoque-da-casa-dados**;
   - vá até o fim da página, clique em **Generate token** e confirme;
   - copie o código que aparece (começa com `github_pat_`).
5. Volte para o app, cole o código em **3. Cole a chave aqui** e clique em **Ligar**.

### No celular

1. Abra o app e confira no rodapé se a versão é **1.6.0 ou mais nova**. Se não for, toque em **Procurar atualização** e em **Atualizar agora**.
2. No computador, clique em **🔄 → Mostrar QR code**.
3. Aponte a câmera do celular para o código, abra o link e toque em **Ligar este aparelho**.

### Bom saber

- As mudanças chegam ao outro aparelho em até uns 30 segundos, com o app aberto e internet. Sem internet, o app funciona e sincroniza depois.
- Ao ligar, as listas se juntam. Uma lista vazia nunca apaga a outra. Se o mesmo item foi mudado nos dois, fica a alteração mais recente.
- A bolinha no 🔄 mostra a situação: verde (em dia), amarela (sem conexão, tenta sozinho) e vermelha (clique para ver o que fazer).
- **A chave e o QR code dão acesso à sua lista: não compartilhe.** Se perder o celular, apague a chave em
  <https://github.com/settings/personal-access-tokens> e crie outra.
- Cada mudança fica no histórico do repositório `estoque-da-casa-dados`, que também serve de cópia de segurança.

---

## Versões

O número da versão aparece no **rodapé do app** (ex.: `versão 1.2.0`) e na janela do `atualizar.bat`.
O que mudou em cada versão está no [CHANGELOG.md](CHANGELOG.md).

---

## Para quem for mexer no código

| Comando | O que faz |
| --- | --- |
| `npm start` | Gera a versão final e abre em `localhost:4173` (com modo offline) |
| `npm run dev` | Modo desenvolvimento em `localhost:5173`, recarrega ao salvar (sem modo offline) |
| `npm test` | Roda os testes |
| `npm run build` | Confere os tipos e gera a versão final em `dist/` |

> O modo desenvolvimento (`5173`) e o app (`4173`) têm endereços diferentes, então cada um tem os seus próprios dados.

**Tecnologias:** React, Vite, TypeScript, Tailwind CSS, IndexedDB (via `idb`), `vite-plugin-pwa`, Tesseract.js (leitura das fotos), PDF.js (leitura dos PDFs) e Vitest.

O `vite.config.ts` copia os arquivos do Tesseract e o idioma português de `node_modules` para `public/tesseract`, então o leitor funciona offline e sem acessar sites de terceiros. A interpretação do texto da nota fica em `src/domain/importacao.ts`, com testes.

### Estrutura

```
src/
  app/        App, layout, tema e registro de seções (secoes.ts)
  domain/     tipos, regras puras e casos de uso (com testes)
  data/       armazenamento: IndexedDB e versão em memória
  sync/       sincronização pelo GitHub (repositório privado de dados)
  modules/
    estoque/  tela Estoque
    compras/  tela Lista de compras
    itens/    adicionar, editar, categorias e formatação
    importar/ importar itens da nota (foto com OCR, PDF ou texto colado)
  shared/     componentes e hooks reutilizáveis
```

- **Nova seção** (ex.: Histórico): crie uma pasta em `src/modules/` e registre o componente em `src/app/secoes.ts`. No computador ela aparece como mais uma coluna e no celular como mais uma aba.
- **Camada de dados isolada:** as telas e regras só usam a interface `Repositorio` (`src/domain/repositorio.ts`). Para criptografar no futuro, crie outra implementação e troque em `src/data/index.ts`.
- **Sincronização:** as regras para juntar listas ficam em `src/domain/sincronia.ts` (puras, com testes). `src/sync/` lê e grava o arquivo `estoque.json` pela API do GitHub. A chave fica no `localStorage` de cada aparelho.
- **Segurança:** todo texto digitado é exibido como texto pelo React. O código não usa `dangerouslySetInnerHTML`. A foto da nota é lida na memória e não é salva.

### Publicação no GitHub Pages

O arquivo `.github/workflows/pages.yml` roda os testes, gera o app com `BASE_PATH=/controle-de-estoque-gudy/` e publica a pasta `dist/` a cada push no `main`. No computador o `BASE_PATH` não é usado e o app continua em `localhost:4173/`.
