import type { Categoria, Compra, Item, NotaFiscal } from './tipos';

/**
 * Contrato da camada de dados. O app só conversa com esta interface,
 * então dá para trocar o armazenamento (ex.: com criptografia ou
 * sincronização) sem mexer nas telas nem nas regras.
 */
export interface Repositorio {
  listarItens(): Promise<Item[]>;
  salvarItens(itens: Item[]): Promise<void>;
  excluirItem(id: string): Promise<void>;
  listarCategorias(): Promise<Categoria[]>;
  salvarCategoria(categoria: Categoria): Promise<void>;

  /** Grava a compra e os itens que voltaram ao estoque de uma vez só. */
  registrarCompra(compra: Compra, itens: Item[], nota: NotaFiscal | null): Promise<void>;
  listarCompras(): Promise<Compra[]>;
  /** Atualiza a compra e, se vier, grava a nota nova. Apaga a nota antiga se ela foi trocada ou removida. */
  salvarCompra(compra: Compra, nota: NotaFiscal | null): Promise<void>;
  /** Exclui a compra e a nota dela. */
  excluirCompra(id: string): Promise<void>;
  obterNota(id: string): Promise<NotaFiscal | undefined>;
}
