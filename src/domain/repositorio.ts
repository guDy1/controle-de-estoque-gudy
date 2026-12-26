import type { Categoria, Exclusao, Item } from './tipos';

/** Mudanças vindas de outro aparelho, gravadas todas juntas (ou nenhuma). */
export interface Mudancas {
  salvarItens: Item[];
  excluirItens: string[];
  salvarCategorias: Categoria[];
  excluirCategorias: string[];
  salvarExclusoes: Exclusao[];
}

/**
 * Contrato da camada de dados. O app só conversa com esta interface,
 * então dá para trocar o armazenamento (ex.: com criptografia ou
 * sincronização) sem mexer nas telas nem nas regras.
 */
export interface Repositorio {
  listarItens(): Promise<Item[]>;
  salvarItens(itens: Item[]): Promise<void>;
  /** Apaga o item e guarda a marca de exclusão. */
  excluirItem(id: string, em: number): Promise<void>;
  listarExclusoes(): Promise<Exclusao[]>;
  listarCategorias(): Promise<Categoria[]>;
  salvarCategoria(categoria: Categoria): Promise<void>;
  aplicar(mudancas: Mudancas): Promise<void>;
}
