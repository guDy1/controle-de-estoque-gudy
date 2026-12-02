import { describe, expect, it } from 'vitest';
import { interpretarNota } from '../../domain/importacao';
import { montarLinhas } from './linhasPdf';

describe('montarLinhas (PDF)', () => {
  it('junta os pedaços da mesma altura e ordena de cima para baixo', () => {
    const linhas = montarLinhas([
      { texto: '001 2 UNID x R$ 2,19', x: 10, y: 700 },
      { texto: '4,38', x: 200, y: 700.6 },
      { texto: 'REF SAO GE CAJ', x: 10, y: 712 },
      { texto: 'Valor total R$ 4,38', x: 10, y: 680 },
      { texto: '   ', x: 50, y: 690 },
    ]);
    expect(linhas).toEqual(['REF SAO GE CAJ', '001 2 UNID x R$ 2,19 4,38', 'Valor total R$ 4,38']);
    expect(interpretarNota(linhas.join('\n')).itens).toEqual([{ nome: 'Ref Sao Ge Caj', quantidade: 2, unidade: 'un', valor: 4.38 }]);
  });
});
