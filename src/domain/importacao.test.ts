import { describe, expect, it } from 'vitest';
import { aplicarImportacao, arrumarNome, interpretarNota, lerNumero, sugerirCategoria, sugerirVinculo } from './importacao';
import { criarItem, marcarAcabou } from './regras';

const CUPOM = `
SUPERMERCADO BOM PRECO LTDA
CNPJ: 12.345.678/0001-90 IE: 123456789
Rua das Flores, 100 - Centro
DOCUMENTO AUXILIAR DA NOTA FISCAL DE CONSUMIDOR ELETRONICA
# CODIGO DESCRICAO QTD UN VL UNIT VL TOTAL
001 7896006716112 ARROZ TIO JOAO T1 5KG 1 UN X 25,90 25,90
002 7891000100103 LEITE COND MOCA 395G 2 UN X 6,99 13,98
003 2000123000000 BANANA PRATA 1,250 KG X 5,99 7,49
004 7891024134702 DETERGENTE YPE NEUTRO 500ML
     3 UN X 2,49 7,47
QTD. TOTAL DE ITENS 7
VALOR TOTAL R$ 54,84
Desconto R$ 0,00
VALOR A PAGAR R$ 54,84
FORMA DE PAGAMENTO VALOR PAGO
Cartao de Debito 54,84
`;

const SEFAZ = `
ATACADAO S.A.
CNPJ: 75.315.333/0001-09
CAFE PILAO TRADICIONAL 500G (Código: 7896089011831) Qtde.:2 UN: PCT Vl. Unit.: 17,49 Vl. Total 34,98
SABAO EM PO OMO 1,6KG (Código: 7891150064082)
Qtde.:1 UN: UN Vl. Unit.: 29,9 Vl. Total 29,90
Qtd. total de itens: 3
Valor a pagar R$: 64,88
`;

describe('interpretarNota', () => {
  it('lê o cupom impresso (item em uma linha e em duas linhas)', () => {
    const r = interpretarNota(CUPOM);
    expect(r.itens).toEqual([
      { nome: 'Arroz Tio Joao T1 5kg', quantidade: 1, unidade: 'un', valor: 25.9 },
      { nome: 'Leite Cond Moca 395g', quantidade: 2, unidade: 'un', valor: 13.98 },
      { nome: 'Banana Prata', quantidade: 1.25, unidade: 'kg', valor: 7.49 },
      { nome: 'Detergente Ype Neutro 500ml', quantidade: 3, unidade: 'un', valor: 7.47 },
    ]);
    expect(r.valorTotal).toBe(54.84);
    expect(r.mercado).toBe('Supermercado Bom Preco');
  });

  it('lê o texto copiado da consulta da nota no site da Fazenda', () => {
    const r = interpretarNota(SEFAZ);
    expect(r.itens.map((i) => [i.nome, i.quantidade, i.unidade])).toEqual([['Cafe Pilao Tradicional 500g', 2, 'pacote']]);
    // A linha quebrada também é lida quando colada junta:
    const junta = interpretarNota(SEFAZ.replace('7891150064082)\n', '7891150064082) '));
    expect(junta.itens).toHaveLength(2);
    expect(junta.itens[1]).toMatchObject({ nome: 'Sabao Em Po Omo 1,6kg', quantidade: 1, valor: 29.9 });
    expect(junta.valorTotal).toBe(64.88);
    expect(junta.mercado).toBe('Atacadao');
  });

  it('texto sem itens devolve lista vazia', () => {
    expect(interpretarNota('bom dia\nnada aqui').itens).toEqual([]);
    expect(interpretarNota('').itens).toEqual([]);
  });
});

describe('ajudantes', () => {
  it('lê números no formato brasileiro', () => {
    expect(lerNumero('1.234,56')).toBe(1234.56);
    expect(lerNumero('1,250')).toBe(1.25);
    expect(lerNumero('3')).toBe(3);
  });

  it('sugere a categoria pelo nome', () => {
    const cats = ['alimentos', 'limpeza', 'higiene', 'bebidas', 'outros'];
    expect(sugerirCategoria('Detergente Ype Neutro', cats)).toBe('limpeza');
    expect(sugerirCategoria('Papel Higienico Neve', cats)).toBe('higiene');
    expect(sugerirCategoria('Suco Del Valle Uva', cats)).toBe('bebidas');
    expect(sugerirCategoria('Arroz Tio Joao', cats)).toBe('alimentos');
    expect(sugerirCategoria('Arroz', ['outros'])).toBe('outros');
  });

  it('arruma o nome', () => {
    expect(arrumarNome('  ARROZ   TIO JOAO - ')).toBe('Arroz Tio Joao');
  });

  it('sugere o item já cadastrado mais parecido', () => {
    const itens = [criarItem({ nome: 'Arroz' }, 'a', 1), criarItem({ nome: 'Leite condensado' }, 'lc', 1), criarItem({ nome: 'Leite' }, 'l', 1)];
    expect(sugerirVinculo('Arroz Tio Joao T1 5kg', itens)?.id).toBe('a');
    expect(sugerirVinculo('Leite Cond Moca 395g', itens)?.id).toBe('l');
    expect(sugerirVinculo('Leite Condensado Moca', itens)?.id).toBe('lc');
    expect(sugerirVinculo('Banana Prata', itens)).toBeUndefined();
  });
});

describe('aplicarImportacao', () => {
  it('vinculado e na lista volta ao estoque; em casa soma; novo é criado', () => {
    const naLista = marcarAcabou(criarItem({ nome: 'Arroz', quantidade: 5, unidade: 'kg' }, 'a', 1), 1);
    const emCasa = criarItem({ nome: 'Leite', quantidade: 2 }, 'l', 1);
    let n = 0;
    const { alterados, comprados } = aplicarImportacao(
      [naLista, emCasa],
      [
        { nome: 'Arroz Tio Joao 5kg', quantidade: 1, unidade: 'un', categoriaId: 'alimentos', itemId: 'a' },
        { nome: 'Leite', quantidade: 6, unidade: 'un', categoriaId: 'alimentos', itemId: 'l' },
        { nome: 'Banana', quantidade: 1.25, unidade: 'kg', categoriaId: 'alimentos', itemId: null },
        // Mesmo nome de um item já cadastrado: não duplica.
        { nome: 'banana', quantidade: 1, unidade: 'kg', categoriaId: 'alimentos', itemId: null },
      ],
      () => `novo${++n}`,
      9,
    );
    const porId = Object.fromEntries(alterados.map((i) => [i.id, i]));
    expect(porId.a).toMatchObject({ status: 'em_casa', quantidade: 1, nome: 'Arroz' });
    expect(porId.l).toMatchObject({ status: 'em_casa', quantidade: 8 });
    expect(porId.novo1).toMatchObject({ nome: 'Banana', status: 'em_casa', quantidade: 2.25, unidade: 'kg' });
    expect(alterados).toHaveLength(3);
    expect(comprados).toHaveLength(4);
  });
});
