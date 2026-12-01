import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Repositorio } from '../domain/repositorio';
import { CATEGORIAS_PADRAO, type Categoria, type Item } from '../domain/tipos';

interface Esquema extends DBSchema {
  itens: { key: string; value: Item };
  categorias: { key: string; value: Categoria };
}

export const NOME_BANCO = 'estoque-gudy';
const VERSAO = 1;

/** Guarda os dados no próprio navegador (IndexedDB). Funciona offline. */
export class RepositorioIndexedDB implements Repositorio {
  private db: Promise<IDBPDatabase<Esquema>>;

  constructor(nomeBanco = NOME_BANCO) {
    this.db = openDB<Esquema>(nomeBanco, VERSAO, {
      upgrade(db, versaoAntiga, _nova, tx) {
        if (versaoAntiga < 1) {
          db.createObjectStore('itens', { keyPath: 'id' });
          const cats = db.createObjectStore('categorias', { keyPath: 'id' });
          for (const c of CATEGORIAS_PADRAO) void cats.put(c);
        }
        // Futuras migrações entram aqui (if versaoAntiga < 2 ...), usando tx.
        void tx;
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
}
