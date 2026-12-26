export const UNIDADES = ['un', 'kg', 'L', 'pacote'] as const;
export type Unidade = (typeof UNIDADES)[number];

/** "em_casa": aparece no Estoque. "precisa_comprar": aparece na Lista de compras. */
export type Status = 'em_casa' | 'precisa_comprar';

export interface Item {
  id: string;
  nome: string;
  categoriaId: string;
  /** Quantidade que há em casa. null = não controlar quantidade. */
  quantidade: number | null;
  /** Quantidade a comprar enquanto o item está na lista. null = não informada. */
  quantidadeCompra: number | null;
  unidade: Unidade;
  status: Status;
  /** Marcado como "já peguei" na lista de compras. */
  noCarrinho: boolean;
  criadoEm: number;
  atualizadoEm: number;
}

export interface Categoria {
  id: string;
  nome: string;
  padrao: boolean;
}

/** Marca de que um item foi excluído, para a exclusão chegar aos outros aparelhos. */
export interface Exclusao {
  id: string;
  em: number;
}

export const CATEGORIAS_PADRAO: Categoria[] = [
  { id: 'alimentos', nome: 'Alimentos', padrao: true },
  { id: 'limpeza', nome: 'Limpeza', padrao: true },
  { id: 'higiene', nome: 'Higiene', padrao: true },
  { id: 'bebidas', nome: 'Bebidas', padrao: true },
  { id: 'outros', nome: 'Outros', padrao: true },
];

export const CATEGORIA_OUTROS = 'outros';
