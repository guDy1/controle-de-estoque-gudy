import { CATEGORIA_OUTROS, UNIDADES, type Categoria, type Item, type Status, type Unidade } from './tipos';

/** Regras puras (sem acesso a banco ou tela), fáceis de testar. */

export class ErroValidacao extends Error {}

/** Normaliza para comparar nomes: sem acentos, minúsculo e sem espaços extras. */
export function normalizarNome(nome: string): string {
  return nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Limpa o texto digitado: tira espaços extras e limita o tamanho. */
export function limparNome(nome: string): string {
  return nome.replace(/\s+/g, ' ').trim().slice(0, 80);
}

export function encontrarDuplicado(itens: Item[], nome: string, ignorarId?: string): Item | undefined {
  const alvo = normalizarNome(nome);
  if (!alvo) return undefined;
  return itens.find((i) => i.id !== ignorarId && normalizarNome(i.nome) === alvo);
}

export function sugerir(itens: Item[], texto: string, limite = 6): Item[] {
  const alvo = normalizarNome(texto);
  if (!alvo) return [];
  const comeca: Item[] = [];
  const contem: Item[] = [];
  for (const item of itens) {
    const n = normalizarNome(item.nome);
    if (n.startsWith(alvo)) comeca.push(item);
    else if (n.includes(alvo)) contem.push(item);
  }
  const ordenar = (a: Item, b: Item) => a.nome.localeCompare(b.nome, 'pt-BR');
  return [...comeca.sort(ordenar), ...contem.sort(ordenar)].slice(0, limite);
}

export function filtrarPorNome(itens: Item[], busca: string): Item[] {
  const alvo = normalizarNome(busca);
  if (!alvo) return itens;
  return itens.filter((i) => normalizarNome(i.nome).includes(alvo));
}

function validarQuantidade(q: number | null | undefined): number | null {
  if (q === null || q === undefined || Number.isNaN(q)) return null;
  if (q < 0) throw new ErroValidacao('A quantidade não pode ser negativa.');
  return q;
}

function validarUnidade(u: string | undefined): Unidade {
  return (UNIDADES as readonly string[]).includes(u ?? '') ? (u as Unidade) : 'un';
}

export interface DadosNovoItem {
  nome: string;
  categoriaId?: string;
  quantidade?: number | null;
  unidade?: Unidade;
  status?: Status;
}

export function criarItem(dados: DadosNovoItem, id: string, agora: number): Item {
  const nome = limparNome(dados.nome);
  if (!nome) throw new ErroValidacao('Digite o nome do item.');
  const status = dados.status ?? 'em_casa';
  const quantidade = validarQuantidade(dados.quantidade);
  return {
    id,
    nome,
    categoriaId: dados.categoriaId || CATEGORIA_OUTROS,
    // Item que já nasce na lista: a quantidade digitada é o que se quer comprar.
    quantidade: status === 'em_casa' ? quantidade : quantidade === null ? null : 0,
    quantidadeCompra: status === 'precisa_comprar' ? quantidade : null,
    unidade: validarUnidade(dados.unidade),
    status,
    noCarrinho: false,
    criadoEm: agora,
    atualizadoEm: agora,
  };
}

export interface AlteracoesItem {
  nome?: string;
  categoriaId?: string;
  quantidade?: number | null;
  quantidadeCompra?: number | null;
  unidade?: Unidade;
  status?: Status;
}

export function editarItem(item: Item, alt: AlteracoesItem, agora: number): Item {
  let novo: Item = { ...item };
  if (alt.nome !== undefined) {
    const nome = limparNome(alt.nome);
    if (!nome) throw new ErroValidacao('Digite o nome do item.');
    novo.nome = nome;
  }
  if (alt.categoriaId !== undefined) novo.categoriaId = alt.categoriaId || CATEGORIA_OUTROS;
  if (alt.unidade !== undefined) novo.unidade = validarUnidade(alt.unidade);
  if (alt.quantidade !== undefined) novo.quantidade = validarQuantidade(alt.quantidade);
  if (alt.quantidadeCompra !== undefined) novo.quantidadeCompra = validarQuantidade(alt.quantidadeCompra);
  if (alt.status !== undefined && alt.status !== item.status) {
    novo = alt.status === 'precisa_comprar' ? marcarAcabou(novo, agora) : voltarAoEstoque(novo, agora);
  }
  novo.atualizadoEm = agora;
  return novo;
}

/** Item acabou: sai do Estoque e vai para a Lista de compras. */
export function marcarAcabou(item: Item, agora: number): Item {
  if (item.status === 'precisa_comprar') return item;
  return {
    ...item,
    status: 'precisa_comprar',
    // Lembra quanto havia, para sugerir a mesma quantidade na compra.
    quantidadeCompra: item.quantidade && item.quantidade > 0 ? item.quantidade : item.quantidadeCompra,
    quantidade: item.quantidade === null ? null : 0,
    noCarrinho: false,
    atualizadoEm: agora,
  };
}

/** Item comprado (ou devolvido): volta para o Estoque. */
export function voltarAoEstoque(item: Item, agora: number): Item {
  if (item.status === 'em_casa') return item;
  return {
    ...item,
    status: 'em_casa',
    quantidade: item.quantidadeCompra ?? item.quantidade,
    quantidadeCompra: null,
    noCarrinho: false,
    atualizadoEm: agora,
  };
}

/** Marca ou desmarca "já peguei" na lista de compras. */
export function alternarCarrinho(item: Item, agora: number): Item {
  if (item.status !== 'precisa_comprar') return item;
  return { ...item, noCarrinho: !item.noCarrinho, atualizadoEm: agora };
}

/**
 * Finaliza a compra: os itens marcados no carrinho voltam ao Estoque.
 * Os não marcados continuam na lista. Retorna só os itens alterados.
 */
export function finalizarCompra(itens: Item[], agora: number): Item[] {
  return itens
    .filter((i) => i.status === 'precisa_comprar' && i.noCarrinho)
    .map((i) => voltarAoEstoque(i, agora));
}

export function contarLista(itens: Item[]): { total: number; noCarrinho: number } {
  const lista = itens.filter((i) => i.status === 'precisa_comprar');
  return { total: lista.length, noCarrinho: lista.filter((i) => i.noCarrinho).length };
}

export function criarCategoria(categorias: Categoria[], nome: string, id: string): Categoria {
  const limpo = limparNome(nome).slice(0, 40);
  if (!limpo) throw new ErroValidacao('Digite o nome da categoria.');
  const alvo = normalizarNome(limpo);
  if (categorias.some((c) => normalizarNome(c.nome) === alvo)) {
    throw new ErroValidacao(`A categoria "${limpo}" já existe.`);
  }
  return { id, nome: limpo, padrao: false };
}

export interface Grupo {
  categoria: Categoria;
  itens: Item[];
}

/** Agrupa por categoria, na ordem das categorias, com itens em ordem alfabética. */
export function agruparPorCategoria(itens: Item[], categorias: Categoria[]): Grupo[] {
  const porId = new Map<string, Item[]>();
  for (const item of itens) {
    const id = categorias.some((c) => c.id === item.categoriaId) ? item.categoriaId : CATEGORIA_OUTROS;
    const lista = porId.get(id) ?? [];
    lista.push(item);
    porId.set(id, lista);
  }
  const ordem = [...categorias].sort((a, b) => {
    if (a.id === CATEGORIA_OUTROS) return 1;
    if (b.id === CATEGORIA_OUTROS) return -1;
    return a.nome.localeCompare(b.nome, 'pt-BR');
  });
  const outros = categorias.find((c) => c.id === CATEGORIA_OUTROS) ?? { id: CATEGORIA_OUTROS, nome: 'Outros', padrao: true };
  if (!categorias.some((c) => c.id === CATEGORIA_OUTROS)) ordem.push(outros);
  return ordem
    .filter((c) => porId.has(c.id))
    .map((c) => ({
      categoria: c,
      itens: porId.get(c.id)!.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    }));
}
