# Controle de Estoque guDy

App de lista de supermercado e controle de estoque para as coisas de casa.
Funciona no navegador (Chrome ou Edge), pode ser instalado como aplicativo no
Windows e continua funcionando sem internet.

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
- Trocar entre tema claro e escuro no botão 🌙/☀️.

**Atalhos de teclado:** `Enter` adiciona o item, `Ctrl+F` vai para a busca, `Esc` limpa a busca.

> Os dados ficam guardados **só neste computador, dentro do navegador**. Se você limpar os
> dados de navegação do site, a lista é apagada. A foto da nota é usada só para ler os itens e não fica guardada.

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

O Git é o programa que baixa as versões novas do app. Como o repositório é privado, ele também cuida do login no GitHub.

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
3. Abra o app instalado. Ele se atualiza sozinho (se não, feche e abra de novo). Seus itens continuam lá.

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
  modules/
    estoque/  tela Estoque
    compras/  tela Lista de compras
    itens/    adicionar, editar, categorias e formatação
    importar/ importar itens da nota (foto com OCR, PDF ou texto colado)
  shared/     componentes e hooks reutilizáveis
```

- **Nova seção** (ex.: Histórico): crie uma pasta em `src/modules/` e registre o componente em `src/app/secoes.ts`. No computador ela aparece como mais uma coluna e no celular como mais uma aba.
- **Camada de dados isolada:** as telas e regras só usam a interface `Repositorio` (`src/domain/repositorio.ts`). Para criptografar ou sincronizar no futuro, crie outra implementação e troque em `src/data/index.ts`.
- **Segurança:** todo texto digitado é exibido como texto pelo React. O código não usa `dangerouslySetInnerHTML`. A foto da nota é lida na memória e não é salva.

### Publicar na internet (opcional, para depois)

Hoje o app roda só no seu computador. Se um dia quiser abrir pelo celular, dá para
publicar de graça (por exemplo na Vercel ou no GitHub Pages). Os dados continuariam
separados em cada aparelho até existir sincronização.
