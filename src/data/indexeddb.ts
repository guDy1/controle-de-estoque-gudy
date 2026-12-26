import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Mudancas, Repositorio } from '../domain/repositorio';
import { CATEGORIAS_PADRAO, type Categoria, type Exclusao, type Item } from '../domain/tipos';

interface Esquema extends DBSchema {
  itens: { key: string; value: Item };
  categorias: { key: string; value: Categoria };
  exclusoes: { key: string; value: Exclusao };
}

export const NOME_BANCO = 'estoque-gudy';
const VERSAO = 2;

/** Guarda os dados no próprio navegador (IndexedDB). Funciona offline. */
export class RepositorioIndexedDB implements Repositorio {
  private db: Promise<IDBPDatabase<Esquema>>;

  constructor(nomeBanco = NOME_BANCO) {
    this.db = openDB<Esquema>(nomeBanco, VERSAO, {
      upgrade(db, versaoAntiga) {
        if (versaoAntiga < 1) {
          db.createObjectStore('itens', { keyPath: 'id' });
          const cats = db.createObjectStore('categorias', { keyPath: 'id' });
          for (const c of CATEGORIAS_PADRAO) void cats.put(c);
        }
        // v1.6.0: marcas de exclusão, para a sincronização. Itens e categorias não mudam.
        if (versaoAntiga < 2) db.createObjectStore('exclusoes', { keyPath: 'id' });
        // Futuras migrações entram aqui (if versaoAntiga < 3 ...).
      },
      // Outra janela do app quer atualizar o banco: libera, para ela não ficar travada.
      blocking(_atual, _nova, evento) {
        (evento.target as IDBDatabase).close();
        if (typeof location !== 'undefined') location.reload();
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

  async excluirItem(id: string, em: number) {
    const tx = (await this.db).transaction(['itens', 'exclusoes'], 'readwrite');
    await Promise.all([tx.objectStore('itens').delete(id), tx.objectStore('exclusoes').put({ id, em }), tx.done]);
  }

  async listarExclusoes() {
    return (await this.db).getAll('exclusoes');
  }

  async listarCategorias() {
    return (await this.db).getAll('categorias');
  }

  async salvarCategoria(c: Categoria) {
    await (await this.db).put('categorias', c);
  }

  async aplicar(m: Mudancas) {
    const tx = (await this.db).transaction(['itens', 'categorias', 'exclusoes'], 'readwrite');
    const itens = tx.objectStore('itens');
    const categorias = tx.objectStore('categorias');
    const exclusoes = tx.objectStore('exclusoes');
    await Promise.all([
      ...m.salvarItens.map((i) => itens.put(i)),
      ...m.excluirItens.map((id) => itens.delete(id)),
      ...m.salvarCategorias.map((c) => categorias.put(c)),
      ...m.excluirCategorias.map((id) => categorias.delete(id)),
      ...m.salvarExclusoes.map((e) => exclusoes.put(e)),
      tx.done,
    ]);
  }
}
