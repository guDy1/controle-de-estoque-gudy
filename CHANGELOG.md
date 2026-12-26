# Histórico de versões

Todas as mudanças do app, da mais nova para a mais antiga.
A versão aparece no rodapé do app e na janela do `atualizar.bat`.

Como os números funcionam (versão `MAIOR.MENOR.CORREÇÃO`):

- **CORREÇÃO** (ex.: 1.2.0 → 1.2.1): conserto de problema, sem novidade.
- **MENOR** (ex.: 1.2.0 → 1.3.0): funcionalidade nova.
- **MAIOR** (ex.: 1.2.0 → 2.0.0): mudança grande, que muda o jeito de usar o app.

## 1.6.0 — 26/12/2026

### Adicionado
- **Sincronização entre PC e celular** (botão 🔄 no topo): os aparelhos usam a mesma lista. O que você muda em um aparece no outro em até uns 30 segundos, com o app aberto e internet. Sem internet o app continua funcionando e sincroniza sozinho depois. O passo a passo está no README, na parte "Sincronizar PC e celular".
  - A lista fica num repositório **privado** da sua própria conta do GitHub. Não precisa criar conta em outro serviço, e nada fica visível no site nem no código do app.
  - O celular entra lendo um QR code mostrado no computador.
  - Ao ligar, as listas **se juntam**: uma lista vazia nunca apaga a outra. Se o mesmo item estiver nos dois, fica a alteração mais recente.
- Item excluído em um aparelho também some no outro.

### Mudado
- O aviso de lista vazia agora leva para a sincronização.
- A cópia de segurança (💾) continua no app, para guardar a lista num arquivo.
- No celular, o topo mostra só o ícone do app, para caber o botão novo.

## 1.5.1 — 18/12/2026

### Corrigido
- Ao abrir o app no endereço novo (<https://gudy1.github.io/controle-de-estoque-gudy/>) a lista aparecia vazia e parecia que os itens tinham sido apagados. **Nada foi apagado**: cada endereço e cada aparelho guarda a sua própria lista, e os itens antigos continuam em `localhost:4173`. Agora, quando a lista está vazia, o app mostra um aviso explicando isso e um botão para abrir a cópia de segurança (💾) e trazer os itens.
- O app pede ao navegador para guardar os dados de forma permanente, para o navegador não apagar a lista sozinho quando o disco fica cheio.

## 1.5.0 — 18/12/2026

### Adicionado
- **App no celular Android**: o app agora é publicado em <https://gudy1.github.io/controle-de-estoque-gudy/>. Abra no Chrome do celular e toque em **⋮ → Adicionar à tela inicial**. Funciona sem internet, igual ao computador. O passo a passo está no README, na parte "No celular Android".
- **Cópia de segurança** (botão 💾 no topo): salva toda a lista num arquivo e abre esse arquivo em outro aparelho, para levar a lista do computador para o celular (ou o contrário). Nada é apagado: os itens se juntam, e se o mesmo item estiver nos dois aparelhos fica a alteração mais recente. No celular há também o botão **📤 Enviar cópia** (WhatsApp, e-mail…).
- **Botão de atualizar no próprio app**: quando sai uma versão nova, aparece um aviso verde "Versão nova disponível" com o botão **Atualizar agora**. No rodapé há também **Procurar atualização**, para conferir na hora. O app também procura sozinho ao abrir e a cada hora.
- Publicação automática: toda versão nova que entra no `main` vai sozinha para o endereço do celular.

### Mudado
- O app não se atualiza mais "escondido": ele avisa e você escolhe a hora de atualizar (para não recarregar a tela no meio do uso).
- No computador (`localhost:4173`) o `atualizar.bat` continua sendo o jeito de baixar a versão nova; depois dele o aviso aparece no app.
- Só na primeira atualização para esta versão: se o app continuar mostrando a versão antiga no rodapé, feche todas as janelas do app e abra de novo.

## 1.4.0 — 17/12/2026

### Adicionado
- **Arrastar a foto ou o PDF da nota**: na janela "Importar nota fiscal" (botão 🧾), agora dá para arrastar o arquivo da pasta do Windows (por exemplo, Downloads) e soltar na caixa tracejada, em vez de clicar para procurar. A caixa fica verde enquanto você arrasta.
- Se você soltar um PDF na aba 📷 Foto (ou uma foto na aba 📄 PDF), o app troca sozinho para a aba certa.

### Corrigido
- Soltar um arquivo fora da caixa não abre mais a foto no navegador (o que tirava você do app).
- Arquivo que não é foto nem PDF agora mostra um aviso, em vez de não fazer nada.

## 1.3.0 — 02/12/2026

### Adicionado
- **Importar nota pelo PDF**: na janela "Importar nota fiscal" (botão 🧾) há uma aba nova, **📄 PDF**. Escolha o arquivo PDF da nota e o app encontra os itens, igual à foto e ao texto colado. O PDF é lido no próprio computador, sem internet. Se o PDF for uma nota escaneada (só imagem), o app lê como se fosse uma foto.

### Corrigido
- A nota no formato "nome do produto numa linha e `001 2 UNID x R$ 2,19 4,38` na linha de baixo" (comum em NFC-e, como a do Ancora/Fortaleza) não era reconhecida e aparecia "Não reconheci itens nesse texto". Agora os itens são lidos, inclusive os de peso (`0.258KG x R$ 48,29`).
- "Desconto no item" agora é descontado do valor do item.

### Mudado
- O `atualizar.bat` continua igual: ele já instala sozinho o leitor de PDF novo. Na primeira atualização a etapa [2/3] pode demorar um pouco mais.

## 1.2.1 — 01/12/2026

### Corrigido
- Avisos de segurança do `npm install` e do `npm audit` (eram 7, agora 0). Eles vinham de ferramentas usadas só para montar e testar o app, e não do app que roda no navegador:
  - `glob` antigo (usado pelo gerador do modo offline) forçado para a versão 15.
  - Vitest (ferramenta de testes) atualizado da versão 3 para a 5.
- O `npm install` não mostra mais o aviso "deprecated glob".

## 1.2.0 — 01/12/2026

### Adicionado
- Número da versão no rodapé do app e na janela do `atualizar.bat`.
- Este histórico de versões (`CHANGELOG.md`).

### Corrigido
- O `atualizar.bat` agora roda uma cópia de si mesmo, para não se confundir quando a atualização muda o próprio arquivo. Na primeira atualização para esta versão, se a janela mostrar algum erro estranho, é só dar dois cliques no `atualizar.bat` de novo.

## 1.1.0 — 01/12/2026

### Adicionado
- **Importar nota fiscal** (botão 🧾 no topo): cadastra os itens comprados a partir de uma foto da nota (lida no próprio computador, sem internet) ou do texto colado da nota.
- Tela de conferência antes de salvar, com sugestão de categoria e de qual item do estoque cada linha atualiza.
- `atualizar.bat`: com dois cliques, baixa a versão nova, instala e abre o app.
- README com o passo a passo para instalar o Git e trocar a pasta do ZIP sem perder os itens.

### Mudado
- No celular, a aba "Lista de compras" passou a se chamar "Lista".

## 1.0.0 — 01/12/2026

Primeira versão.

### Adicionado
- Telas **Estoque** e **Lista de compras**, lado a lado no computador e em abas no celular.
- Botão **Acabou** (manda o item para a lista) e **Finalizar compra** (devolve os itens marcados ao estoque).
- Adicionar, editar e excluir itens, com categoria, quantidade e unidade. Criar categorias novas.
- Busca (Ctrl+F), sugestões enquanto digita e aviso de itens repetidos.
- Tema claro e escuro.
- Funciona offline e pode ser instalado como aplicativo pelo Chrome ou Edge.
