import { criarItem, normalizarNome, voltarAoEstoque } from './regras';
import type { Item, ItemComprado, Unidade } from './tipos';

/**
 * Lê o texto de uma nota fiscal (colado ou vindo da foto) e encontra os itens.
 * Funciona com o cupom impresso (NFC-e) e com o texto copiado da página de
 * consulta da nota no site da Fazenda. Como cada mercado imprime de um jeito,
 * o resultado sempre passa por uma tela de conferência antes de salvar.
 */

export interface LinhaNota {
  nome: string;
  quantidade: number;
  unidade: Unidade;
  /** Valor total da linha em reais, se reconhecido. */
  valor: number | null;
}

export interface NotaInterpretada {
  itens: LinhaNota[];
  mercado: string;
  valorTotal: number | null;
}

const UNIDADES_NOTA: Record<string, Unidade> = {
  UN: 'un', UND: 'un', UNID: 'un', PC: 'un', PÇ: 'un', CX: 'un', FD: 'un', DZ: 'un', G: 'un', ML: 'un',
  KG: 'kg', KGS: 'kg',
  L: 'L', LT: 'L', LTS: 'L',
  PCT: 'pacote', PT: 'pacote', PAC: 'pacote', PACOTE: 'pacote',
};
const UN = Object.keys(UNIDADES_NOTA).join('|');
const NUM = String.raw`\d{1,6}(?:[.,]\d{1,3})?`;
const DINHEIRO = String.raw`\d{1,3}(?:\.\d{3})*,\d{2}|\d+[.,]\d{2}`;

/** "1.234,56" → 1234.56 ; "2,5" → 2.5 ; "1.500" (peso) → 1.5 */
export function lerNumero(texto: string): number {
  const t = texto.trim();
  if (t.includes(',')) return Number(t.replace(/\./g, '').replace(',', '.'));
  return Number(t);
}

function unidade(u: string): Unidade {
  return UNIDADES_NOTA[u.toUpperCase()] ?? 'un';
}

/** "ARROZ TIO JOAO T1 5KG" → "Arroz Tio Joao T1 5kg" */
export function arrumarNome(nome: string): string {
  return nome
    .replace(/\s+/g, ' ')
    .replace(/^[\s\-–.:*#]+|[\s\-–.:*]+$/g, '')
    .toLowerCase()
    .replace(/(^|\s)(\p{L})/gu, (_, esp: string, l: string) => esp + l.toUpperCase())
    .slice(0, 80);
}

/** Tira o número do item e o código de barras do começo da linha. */
function limparInicio(linha: string): string {
  return linha.replace(/^\s*\d{1,3}\s+/, '').replace(/^\s*\d{4,14}\s+/, '');
}

const RE_SEFAZ = new RegExp(
  String.raw`^(.+?)\s*\(\s*C[oó]d(?:igo)?\.?\s*:?\s*\w+\s*\)\s*Qtde\.?\s*:?\s*(${NUM})\s*UN\s*:?\s*(\p{L}+)\s*Vl\.?\s*Unit\.?\s*:?\s*(${NUM})\s*Vl\.?\s*Total\s*:?\s*(${NUM})`,
  'iu',
);
const RE_QTD_X_PRECO = new RegExp(String.raw`(${NUM})\s*(${UN})\.?\s*[xX×*]\s*(${NUM})\s+(?:R\$\s*)?(${DINHEIRO})\s*\S{0,3}\s*$`, 'iu');
const RE_SO_QTD = new RegExp(String.raw`^\s*(${NUM})\s*(${UN})\.?\s*[xX×*]\s*(${NUM})\s+(?:R\$\s*)?(${DINHEIRO})`, 'iu');
const RE_TOTAL = new RegExp(
  String.raw`(?:valor\s+(?:total|a\s+pagar)|total\s+(?:a\s+pagar|r\$|geral)|^\s*total\b)[^\d\n]*(${DINHEIRO})`,
  'imu',
);
const RE_IGNORAR = /(cnpj|cpf|inscri[cç][aã]o|endere[cç]o|protocolo|chave de acesso|consulte|tributos|troco|desconto|forma de pagamento|cart[aã]o|dinheiro|^\s*qtd\.?\s+total|^\s*c[oó]digo\s+descri|^\s*#?\s*item\s)/i;

export function interpretarNota(texto: string): NotaInterpretada {
  const linhas = texto
    .replace(/\r/g, '')
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const itens: LinhaNota[] = [];
  const adicionar = (nome: string, q: string, u: string, total: string) => {
    const n = arrumarNome(limparInicio(nome));
    const quantidade = lerNumero(q);
    if (!n || /^\d+$/.test(n) || !Number.isFinite(quantidade) || quantidade <= 0) return;
    const valor = lerNumero(total);
    itens.push({ nome: n, quantidade, unidade: unidade(u), valor: Number.isFinite(valor) ? valor : null });
  };

  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i];
    let m = RE_SEFAZ.exec(linha);
    if (m) {
      adicionar(m[1], m[2], m[3], m[5]);
      continue;
    }
    if (RE_IGNORAR.test(linha) || RE_TOTAL.test(linha)) continue;

    // Item em uma linha só: "001 789... ARROZ 5KG 1 UN X 25,90 25,90"
    m = RE_QTD_X_PRECO.exec(linha);
    if (m && m.index > 0) {
      const nome = linha.slice(0, m.index);
      if (/\p{L}{2,}/u.test(nome)) {
        adicionar(nome, m[1], m[2], m[4]);
        continue;
      }
    }

    // Item em duas linhas: nome numa, "2 UN X 6,99 13,98" na seguinte.
    const prox = linhas[i + 1];
    if (prox && /\p{L}{2,}/u.test(linha)) {
      const m2 = RE_SO_QTD.exec(prox);
      if (m2) {
        adicionar(linha, m2[1], m2[2], m2[4]);
        i++;
      }
    }
  }

  const total = RE_TOTAL.exec(linhas.join('\n'));
  return { itens, mercado: acharMercado(linhas), valorTotal: total ? lerNumero(total[1]) : null };
}

/** O nome do mercado costuma ser a linha logo antes do CNPJ (ou a primeira linha). */
function acharMercado(linhas: string[]): string {
  const iCnpj = linhas.findIndex((l) => /cnpj/i.test(l));
  let candidato = iCnpj > 0 ? linhas[iCnpj - 1] : iCnpj === 0 ? linhas[0].split(/cnpj/i)[0] : linhas[0] ?? '';
  candidato = candidato.replace(/\s*(ltda|s\.?\/?a\.?|eireli|me|epp)\.?\s*$/i, '');
  if (!/\p{L}{3,}/u.test(candidato) || /documento|danfe|nfc-?e|nota fiscal/i.test(candidato)) return '';
  return arrumarNome(candidato).slice(0, 60);
}

/**
 * Sugere qual item já cadastrado corresponde a uma linha da nota.
 * Ex.: "Arroz Tio Joao 5kg" na nota → "Arroz" no estoque.
 */
export function sugerirVinculo(nomeNota: string, itens: Item[]): Item | undefined {
  const palavrasNota = normalizarNome(nomeNota).split(' ');
  let melhor: Item | undefined;
  let melhorTamanho = 0;
  for (const item of itens) {
    const palavras = normalizarNome(item.nome).split(' ');
    const cabe = palavras.every((p) => palavrasNota.some((w) => w === p || (p.length >= 4 && w.startsWith(p))));
    if (cabe && palavras.join(' ').length > melhorTamanho) {
      melhor = item;
      melhorTamanho = palavras.join(' ').length;
    }
  }
  return melhor;
}

export interface LinhaImportacao {
  nome: string;
  quantidade: number | null;
  unidade: Unidade;
  categoriaId: string;
  /** Item já cadastrado a atualizar, ou null para criar um novo. */
  itemId: string | null;
}

/**
 * Coloca os itens da nota no estoque. Item vinculado: volta ao estoque (ou soma
 * à quantidade se já estiver em casa). Item novo: é cadastrado em casa.
 * Retorna os itens alterados e a lista para o histórico.
 */
export function aplicarImportacao(
  existentes: Item[],
  linhas: LinhaImportacao[],
  gerarId: () => string,
  agora: number,
): { alterados: Item[]; comprados: ItemComprado[] } {
  const atuais = new Map(existentes.map((i) => [i.id, i]));
  const porNome = new Map(existentes.map((i) => [normalizarNome(i.nome), i.id]));
  const alterados = new Map<string, Item>();
  const comprados: ItemComprado[] = [];

  for (const linha of linhas) {
    const idVinculado = linha.itemId ?? porNome.get(normalizarNome(linha.nome)) ?? null;
    const atual = idVinculado ? (alterados.get(idVinculado) ?? atuais.get(idVinculado)) : undefined;
    let item: Item;
    if (atual) {
      if (atual.status === 'em_casa') {
        const soma = linha.quantidade === null ? atual.quantidade : (atual.quantidade ?? 0) + linha.quantidade;
        item = { ...atual, quantidade: soma, atualizadoEm: agora };
      } else {
        item = voltarAoEstoque({ ...atual, quantidadeCompra: linha.quantidade ?? atual.quantidadeCompra }, agora);
      }
    } else {
      item = criarItem(
        { nome: linha.nome, categoriaId: linha.categoriaId, quantidade: linha.quantidade, unidade: linha.unidade },
        gerarId(),
        agora,
      );
      porNome.set(normalizarNome(item.nome), item.id);
    }
    alterados.set(item.id, item);
    comprados.push({ itemId: item.id, nome: item.nome, categoriaId: item.categoriaId, quantidade: linha.quantidade, unidade: linha.unidade });
  }
  return { alterados: [...alterados.values()], comprados };
}

const PALAVRAS_CATEGORIA: [string, string[]][] = [
  ['limpeza', ['detergente', 'sabao', 'desinfetante', 'amaciante', 'agua sanitaria', 'alvejante', 'esponja', 'limpador', 'multiuso', 'saco de lixo', 'papel toalha', 'lustra', 'cloro', 'veja', 'omo', 'ype']],
  ['higiene', ['sabonete', 'shampoo', 'xampu', 'condicionador', 'creme dental', 'pasta de dente', 'escova dental', 'papel higienico', 'desodorante', 'absorvente', 'fralda', 'fio dental', 'cotonete', 'barbear']],
  ['bebidas', ['refrigerante', 'refri', 'suco', 'cerveja', 'agua mineral', 'agua com gas', 'vinho', 'energetico', 'cha gelado', 'coca', 'guarana']],
];

/** Chuta a categoria pelo nome (ex.: "Detergente Ype" → Limpeza). Na dúvida, Alimentos. */
export function sugerirCategoria(nome: string, categoriasExistentes: string[]): string {
  const n = ` ${normalizarNome(nome)} `;
  for (const [id, palavras] of PALAVRAS_CATEGORIA) {
    if (categoriasExistentes.includes(id) && palavras.some((p) => n.includes(` ${p}`))) return id;
  }
  return categoriasExistentes.includes('alimentos') ? 'alimentos' : 'outros';
}
