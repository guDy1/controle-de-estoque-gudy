import { ErroValidacao, normalizarNome } from './regras';
import type { Categoria, Item } from './tipos';

/** Arquivo de cópia de segurança: leva a lista de um aparelho para outro. */
export interface Backup {
  app: 'estoque-da-casa';
  formato: 1;
  criadoEm: number;
  itens: Item[];
  categorias: Categoria[];
}

export function gerarBackup(itens: Item[], categorias: Categoria[], agora: number): Backup {
  return { app: 'estoque-da-casa', formato: 1, criadoEm: agora, itens, categorias };
}

const ehItem = (i: unknown): i is Item => {
  const x = i as Item;
  return (
    !!x &&
    typeof x.id === 'string' &&
    typeof x.nome === 'string' &&
    typeof x.categoriaId === 'string' &&
    (x.status === 'em_casa' || x.status === 'precisa_comprar') &&
    typeof x.atualizadoEm === 'number'
  );
};

const ehCategoria = (c: unknown): c is Categoria => {
  const x = c as Categoria;
  return !!x && typeof x.id === 'string' && typeof x.nome === 'string';
};

/** Lê o texto do arquivo. Lança ErroValidacao se não for uma cópia do app. */
export function lerBackup(texto: string): Backup {
  let dados: Partial<Backup>;
  try {
    dados = JSON.parse(texto);
  } catch {
    throw new ErroValidacao('Esse arquivo não é uma cópia de segurança do app.');
  }
  if (dados?.app !== 'estoque-da-casa' || !Array.isArray(dados.itens) || !Array.isArray(dados.categorias)) {
    throw new ErroValidacao('Esse arquivo não é uma cópia de segurança do app.');
  }
  if (dados.formato !== 1) throw new ErroValidacao('Essa cópia foi feita por uma versão mais nova do app. Atualize o app e tente de novo.');
  return {
    app: 'estoque-da-casa',
    formato: 1,
    criadoEm: Number(dados.criadoEm) || 0,
    itens: dados.itens.filter(ehItem).map((i) => ({
      ...i,
      quantidade: i.quantidade ?? null,
      quantidadeCompra: i.quantidadeCompra ?? null,
      unidade: i.unidade ?? 'un',
      noCarrinho: !!i.noCarrinho,
      criadoEm: i.criadoEm ?? i.atualizadoEm,
    })),
    categorias: dados.categorias.filter(ehCategoria).map((c) => ({ id: c.id, nome: c.nome, padrao: !!c.padrao })),
  };
}

export interface ResultadoMescla {
  /** Itens a gravar (novos ou atualizados). */
  salvar: Item[];
  /** Ids de itens deste aparelho substituídos por um de mesmo nome da cópia. */
  excluir: string[];
  categoriasNovas: Categoria[];
}

/**
 * Junta a cópia com o que já está no aparelho, sem apagar nada:
 * item com o mesmo id ou o mesmo nome fica com a versão alterada por último.
 */
export function mesclarBackup(itens: Item[], categorias: Categoria[], backup: Backup): ResultadoMescla {
  const atuais = new Map(itens.map((i) => [i.id, i]));
  const porNome = new Map(itens.map((i) => [normalizarNome(i.nome), i]));
  const salvar: Item[] = [];
  const excluir: string[] = [];

  for (const vindo of backup.itens) {
    const local = atuais.get(vindo.id) ?? porNome.get(normalizarNome(vindo.nome));
    if (local && local.atualizadoEm >= vindo.atualizadoEm) continue;
    if (local && local.id !== vindo.id) excluir.push(local.id);
    salvar.push(vindo);
    if (local) {
      atuais.delete(local.id);
      porNome.delete(normalizarNome(local.nome));
    }
    atuais.set(vindo.id, vindo);
    porNome.set(normalizarNome(vindo.nome), vindo);
  }

  const idsCat = new Set(categorias.map((c) => c.id));
  const nomesCat = new Set(categorias.map((c) => normalizarNome(c.nome)));
  const categoriasNovas = backup.categorias.filter((c) => !idsCat.has(c.id) && !nomesCat.has(normalizarNome(c.nome)));
  // Item de uma categoria que não existe aqui (nem veio na cópia) vai para "Outros".
  const todasCat = new Set([...idsCat, ...categoriasNovas.map((c) => c.id)]);
  const salvarAjustado = salvar.map((i) => (todasCat.has(i.categoriaId) ? i : { ...i, categoriaId: 'outros' }));

  return { salvar: salvarAjustado, excluir, categoriasNovas };
}
