import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Repositorio } from '../domain/repositorio';
import { CATEGORIAS_PADRAO, type Categoria, type Compra, type Item, type NotaFiscal } from '../domain/tipos';

interface Esquema extends DBSchema {
  itens: { key: string; value: Item };
  categorias: { key: string; value: Categoria };
  compras: { key: string; value: Compra };
  notas: { key: string; value: NotaFiscal };
}

export const NOME_BANCO = 'estoque-gudy';
const VERSAO = 2;

/** Guarda os dados no próprio navegador (IndexedDB). Funciona offline. */
export class RepositorioIndexedDB implements Repositorio {
  private db: Promise<IDBPDatabase<Esquema>>;

  constructor(nomeBanco = NOME_BANCO) {
    this.db = openDB<Esquema>(nomeBanco, VERSAO, {
      upgrade(db, versaoAntiga) {
        // Cada versão só acrescenta o que falta, então quem já usa o app não perde dados.
        if (versaoAntiga < 1) {
          db.createObjectStore('itens', { keyPath: 'id' });
          const cats = db.createObjectStore('categorias', { keyPath: 'id' });
          for (const c of CATEGORIAS_PADRAO) void cats.put(c);
        }
        if (versaoAntiga < 2) {
          db.createObjectStore('compras', { keyPath: 'id' });
          db.createObjectStore('notas', { keyPath: 'id' });
        }
      },
    });
  }

  async listarItens() {
    return (await this.db).getAll('itens');
  }

  async salvarItens(itens: Item[]) {
    const tx = (await this.db).transaction('itens', 'readwrite');
    await Promise.all([...itens.map((i) => tx.store.put(i)), tx.done]);
  }

  async excluirItem(id: string) {
    await (await this.db).delete('itens', id);
  }

  async listarCategorias() {
    return (await this.db).getAll('categorias');
  }

  async salvarCategoria(c: Categoria) {
    await (await this.db).put('categorias', c);
  }

  async registrarCompra(compra: Compra, itens: Item[], nota: NotaFiscal | null) {
    // Uma transação só: ou grava tudo, ou nada.
    const tx = (await this.db).transaction(['itens', 'compras', 'notas'], 'readwrite');
    const ops: Promise<unknown>[] = itens.map((i) => tx.objectStore('itens').put(i));
    ops.push(tx.objectStore('compras').put(compra));
    if (nota) ops.push(tx.objectStore('notas').put(nota));
    await Promise.all([...ops, tx.done]);
  }

  async listarCompras() {
    return (await this.db).getAll('compras');
  }

  async salvarCompra(compra: Compra, nota: NotaFiscal | null) {
    const tx = (await this.db).transaction(['compras', 'notas'], 'readwrite');
    const antiga = await tx.objectStore('compras').get(compra.id);
    const ops: Promise<unknown>[] = [];
    if (antiga?.notaId && antiga.notaId !== compra.notaId) ops.push(tx.objectStore('notas').delete(antiga.notaId));
    if (nota) ops.push(tx.objectStore('notas').put(nota));
    ops.push(tx.objectStore('compras').put(compra));
    await Promise.all([...ops, tx.done]);
  }

  async excluirCompra(id: string) {
    const tx = (await this.db).transaction(['compras', 'notas'], 'readwrite');
    const compra = await tx.objectStore('compras').get(id);
    const ops: Promise<unknown>[] = [tx.objectStore('compras').delete(id)];
    if (compra?.notaId) ops.push(tx.objectStore('notas').delete(compra.notaId));
    await Promise.all([...ops, tx.done]);
  }

  async obterNota(id: string) {
    return (await this.db).get('notas', id);
  }
}
