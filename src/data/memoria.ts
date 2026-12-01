import type { Repositorio } from '../domain/repositorio';
import { CATEGORIAS_PADRAO, type Categoria, type Item } from '../domain/tipos';

/** Repositório em memória: usado nos testes e como reserva se o IndexedDB falhar. */
export class RepositorioMemoria implements Repositorio {
  private itens = new Map<string, Item>();
  private categorias = new Map<string, Categoria>(CATEGORIAS_PADRAO.map((c) => [c.id, { ...c }]));

  async listarItens() {
    return [...this.itens.values()].map((i) => ({ ...i }));
  }
  async salvarItens(itens: Item[]) {
    for (const i of itens) this.itens.set(i.id, { ...i });
  }
  async excluirItem(id: string) {
    this.itens.delete(id);
  }
  async listarCategorias() {
    return [...this.categorias.values()].map((c) => ({ ...c }));
  }
  async salvarCategoria(c: Categoria) {
    this.categorias.set(c.id, { ...c });
  }
}
