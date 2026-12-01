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

export const CATEGORIAS_PADRAO: Categoria[] = [
  { id: 'alimentos', nome: 'Alimentos', padrao: true },
  { id: 'limpeza', nome: 'Limpeza', padrao: true },
  { id: 'higiene', nome: 'Higiene', padrao: true },
  { id: 'bebidas', nome: 'Bebidas', padrao: true },
  { id: 'outros', nome: 'Outros', padrao: true },
];

export const CATEGORIA_OUTROS = 'outros';

/** Um item como ele foi comprado (cópia, para o histórico não mudar se o item for editado). */
export interface ItemComprado {
  itemId: string;
  nome: string;
  categoriaId: string;
  quantidade: number | null;
  unidade: Unidade;
}

/** Uma compra finalizada, guardada no Histórico. */
export interface Compra {
  id: string;
  data: number;
  mercado: string;
  /** Valor total em reais. null = não informado. */
  valorTotal: number | null;
  itens: ItemComprado[];
  /** Id da nota fiscal anexada (guardada à parte, porque o arquivo pode ser grande). */
  notaId: string | null;
}

/** Arquivo da nota fiscal (foto ou PDF). */
export interface NotaFiscal {
  id: string;
  nomeArquivo: string;
  tipo: TipoNota;
  tamanho: number;
  dados: ArrayBuffer;
}

/**
 * Tipos de arquivo aceitos. Só imagens comuns e PDF: SVG e HTML ficam de fora
 * porque podem conter scripts.
 */
export const TIPOS_NOTA = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'] as const;
export type TipoNota = (typeof TIPOS_NOTA)[number];
export const TAMANHO_MAXIMO_NOTA = 10 * 1024 * 1024;
