import { gerarBackup, lerBackup } from './backup';
import { normalizarNome } from './regras';
import type { Mudancas } from './repositorio';
import { CATEGORIA_OUTROS, type Categoria, type Exclusao, type Item } from './tipos';

/** Tudo o que os aparelhos compartilham. */
export interface Documento {
  itens: Item[];
  categorias: Categoria[];
  exclusoes: Exclusao[];
}

const porId = <T extends { id: string }>(a: T, b: T) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** Item sempre com os campos na mesma ordem, para poder comparar. */
const textoItem = (i: Item) =>
  JSON.stringify([i.id, i.nome, i.categoriaId, i.quantidade, i.quantidadeCompra, i.unidade, i.status, i.noCarrinho, i.criadoEm, i.atualizadoEm]);
const textoCategoria = (c: Categoria) => JSON.stringify([c.id, c.nome, c.padrao]);

/** Fica a alteração mais recente. No empate, um critério fixo, para todos os aparelhos escolherem igual. */
function maisRecente(a: Item, b: Item): Item {
  if (a.atualizadoEm !== b.atualizadoEm) return a.atualizadoEm > b.atualizadoEm ? a : b;
  return textoItem(a) >= textoItem(b) ? a : b;
}

/**
 * Junta as listas de dois aparelhos. O resultado é o mesmo em qualquer ordem.
 * Um item só some se alguém o excluiu: uma lista vazia nunca apaga a outra.
 */
export function mesclarDocumentos(a: Documento, b: Documento): Documento {
  const exclusoes = new Map<string, number>();
  const excluir = (id: string, em: number) => exclusoes.set(id, Math.max(em, exclusoes.get(id) ?? 0));
  for (const e of [...a.exclusoes, ...b.exclusoes]) excluir(e.id, e.em);

  // Categorias com o mesmo nome criadas em aparelhos diferentes viram uma só.
  const categorias = new Map<string, Categoria>();
  const categoriaPorNome = new Map<string, Categoria>();
  const trocarCategoria = new Map<string, string>();
  const todas = [...a.categorias, ...b.categorias].sort(
    (x, y) => Number(y.padrao) - Number(x.padrao) || porId(x, y) || (x.nome < y.nome ? -1 : x.nome > y.nome ? 1 : 0),
  );
  for (const c of todas) {
    if (categorias.has(c.id)) continue;
    const igual = categoriaPorNome.get(normalizarNome(c.nome));
    if (igual) {
      trocarCategoria.set(c.id, igual.id);
      continue;
    }
    categorias.set(c.id, c);
    categoriaPorNome.set(normalizarNome(c.nome), c);
  }

  const itens = new Map<string, Item>();
  for (const i of [...a.itens, ...b.itens]) {
    const outro = itens.get(i.id);
    itens.set(i.id, outro ? maisRecente(outro, i) : i);
  }

  const porNome = new Map<string, Item>();
  for (const i of [...itens.values()].sort(porId)) {
    const excluidoEm = exclusoes.get(i.id);
    if (excluidoEm !== undefined && excluidoEm >= i.atualizadoEm) continue;
    const nome = normalizarNome(i.nome);
    const outro = porNome.get(nome);
    if (!outro) {
      porNome.set(nome, i);
      continue;
    }
    // O mesmo item cadastrado nos dois aparelhos: fica só o alterado por último.
    const fica = maisRecente(outro, i);
    const sai = fica === i ? outro : i;
    porNome.set(nome, fica);
    excluir(sai.id, sai.atualizadoEm);
  }

  const finais = [...porNome.values()].map((i) => {
    const trocada = trocarCategoria.get(i.categoriaId) ?? i.categoriaId;
    const categoriaId = categorias.has(trocada) ? trocada : CATEGORIA_OUTROS;
    return categoriaId === i.categoriaId ? i : { ...i, categoriaId };
  });

  return {
    itens: finais.sort(porId),
    categorias: [...categorias.values()].sort(porId),
    exclusoes: [...exclusoes].map(([id, em]) => ({ id, em })).sort(porId),
  };
}

/** O que precisa ser gravado para sair de `antes` e chegar em `depois`. */
export function diferencas(antes: Documento, depois: Documento): Mudancas {
  const itens = new Map(antes.itens.map((i) => [i.id, textoItem(i)]));
  const categorias = new Map(antes.categorias.map((c) => [c.id, textoCategoria(c)]));
  const exclusoes = new Map(antes.exclusoes.map((e) => [e.id, e.em]));
  const idsItens = new Set(depois.itens.map((i) => i.id));
  const idsCategorias = new Set(depois.categorias.map((c) => c.id));
  return {
    salvarItens: depois.itens.filter((i) => itens.get(i.id) !== textoItem(i)),
    excluirItens: antes.itens.filter((i) => !idsItens.has(i.id)).map((i) => i.id),
    salvarCategorias: depois.categorias.filter((c) => categorias.get(c.id) !== textoCategoria(c)),
    excluirCategorias: antes.categorias.filter((c) => !idsCategorias.has(c.id)).map((c) => c.id),
    salvarExclusoes: depois.exclusoes.filter((e) => exclusoes.get(e.id) !== e.em),
  };
}

export function saoIguais(a: Documento, b: Documento): boolean {
  return Object.values(diferencas(a, b)).every((m) => m.length === 0);
}

/** Mesmo formato da cópia de segurança, mais as exclusões. */
export function escreverDocumento(doc: Documento, agora: number): string {
  return JSON.stringify({ ...gerarBackup(doc.itens, doc.categorias, agora), exclusoes: doc.exclusoes }, null, 1);
}

/** Lança ErroValidacao se o conteúdo não for do app (assim ele nunca é sobrescrito por engano). */
export function lerDocumento(texto: string): Documento {
  const { itens, categorias } = lerBackup(texto);
  const { exclusoes } = JSON.parse(texto) as { exclusoes?: unknown };
  return {
    itens,
    categorias,
    exclusoes: (Array.isArray(exclusoes) ? (exclusoes as Exclusao[]) : [])
      .filter((e) => !!e && typeof e.id === 'string' && typeof e.em === 'number')
      .map(({ id, em }) => ({ id, em })),
  };
}
