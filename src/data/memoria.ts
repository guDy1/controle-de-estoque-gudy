import type { Repositorio } from '../domain/repositorio';
import { CATEGORIAS_PADRAO, type Categoria, type Compra, type Item, type NotaFiscal } from '../domain/tipos';

/** Repositório em memória: usado nos testes e como reserva se o IndexedDB falhar. */
export class RepositorioMemoria implements Repositorio {
  private itens = new Map<string, Item>();
  private categorias = new Map<string, Categoria>(CATEGORIAS_PADRAO.map((c) => [c.id, { ...c }]));
  private compras = new Map<string, Compra>();
  notas = new Map<string, NotaFiscal>();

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
  async registrarCompra(compra: Compra, itens: Item[], nota: NotaFiscal | null) {
    await this.salvarItens(itens);
    await this.salvarCompra(compra, nota);
  }
  async listarCompras() {
    return [...this.compras.values()].map((c) => structuredClone(c));
  }
  async salvarCompra(compra: Compra, nota: NotaFiscal | null) {
    const antiga = this.compras.get(compra.id);
    if (antiga?.notaId && antiga.notaId !== compra.notaId) this.notas.delete(antiga.notaId);
    if (nota) this.notas.set(nota.id, nota);
    this.compras.set(compra.id, structuredClone(compra));
  }
  async excluirCompra(id: string) {
    const c = this.compras.get(id);
    if (c?.notaId) this.notas.delete(c.notaId);
    this.compras.delete(id);
  }
  async obterNota(id: string) {
    return this.notas.get(id);
  }
}
