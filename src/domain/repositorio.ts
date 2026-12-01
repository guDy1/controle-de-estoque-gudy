import type { Categoria, Item } from './tipos';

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
}
