import type { Mudancas, Repositorio } from '../domain/repositorio';
import { CATEGORIAS_PADRAO, type Categoria, type Exclusao, type Item } from '../domain/tipos';

/** Repositório em memória: usado nos testes e como reserva se o IndexedDB falhar. */
export class RepositorioMemoria implements Repositorio {
  private itens = new Map<string, Item>();
  private categorias = new Map<string, Categoria>(CATEGORIAS_PADRAO.map((c) => [c.id, { ...c }]));

  private exclusoes = new Map<string, Exclusao>();

  async listarItens() {
    return [...this.itens.values()].map((i) => ({ ...i }));
  }
  async salvarItens(itens: Item[]) {
    for (const i of itens) this.itens.set(i.id, { ...i });
  }
  async excluirItem(id: string, em: number) {
    this.itens.delete(id);
    this.exclusoes.set(id, { id, em });
  }
  async listarExclusoes() {
    return [...this.exclusoes.values()].map((e) => ({ ...e }));
  }
  async listarCategorias() {
    return [...this.categorias.values()].map((c) => ({ ...c }));
  }
  async salvarCategoria(c: Categoria) {
    this.categorias.set(c.id, { ...c });
  }
  async aplicar(m: Mudancas) {
    for (const i of m.salvarItens) this.itens.set(i.id, { ...i });
    for (const id of m.excluirItens) this.itens.delete(id);
    for (const c of m.salvarCategorias) this.categorias.set(c.id, { ...c });
    for (const id of m.excluirCategorias) this.categorias.delete(id);
    for (const e of m.salvarExclusoes) this.exclusoes.set(e.id, { ...e });
  }
}
