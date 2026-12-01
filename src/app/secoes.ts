import type { ComponentType } from 'react';
import type { Estado } from '../domain/estoque';
import type { Item } from '../domain/tipos';
import { TelaCompras } from '../modules/compras/TelaCompras';
import { TelaEstoque } from '../modules/estoque/TelaEstoque';
import { TelaHistorico } from '../modules/historico/TelaHistorico';

export interface PropsSecao {
  busca: string;
  onEditar: (item: Item) => void;
  onAviso: (mensagem: string) => void;
}

export interface Secao {
  id: string;
  titulo: string;
  /** Nome menor para as abas do celular. */
  tituloCurto?: string;
  Componente: ComponentType<PropsSecao>;
  /** Número mostrado ao lado do título (opcional). */
  contador?: (estado: Estado) => number;
}

/**
 * Seções do app. Para adicionar uma nova (ex.: Histórico), crie um módulo
 * em src/modules e registre aqui. No computador elas aparecem lado a lado;
 * no celular viram abas.
 */
export const SECOES: Secao[] = [
  {
    id: 'estoque',
    titulo: 'Estoque',
    Componente: TelaEstoque,
    contador: (e) => e.itens.filter((i) => i.status === 'em_casa').length,
  },
  {
    id: 'compras',
    titulo: 'Lista de compras',
    tituloCurto: 'Lista',
    Componente: TelaCompras,
    contador: (e) => e.itens.filter((i) => i.status === 'precisa_comprar').length,
  },
  {
    id: 'historico',
    titulo: 'Histórico',
    Componente: TelaHistorico,
    contador: (e) => e.compras.length,
  },
];
