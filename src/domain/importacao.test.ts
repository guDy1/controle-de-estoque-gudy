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


// Nota real (Fortaleza): nome numa linha e "001 2 UNID x R$ 2,19 4,38" na seguinte.
const NFCE_UNID = `
ANCORA DISTRIBUIDORA DE ALIMENTOS LTDA
CNPJ 03.879.760/0007-02
Avenida Santos Dumont - Cocó
60192-022 - Fortaleza - CE
DANFE NFC-e Documento Auxiliar de Nota Fiscal de Consumidor
Eletrônica
NFC-e não permite aproveitamento de crédito de ICMS
REF SAO GE CAJ
001 2 UNID x R$ 2,19 4,38
PAO PLUSVITA I
002 1 UNID x R$ 16,89 16,89
OVO REG VER GD
003 1 UNID x R$ 9,99 9,99
MAC ADRIA GRANO
004 1 UNID x R$ 11,99 11,99
LTE UHT JAGUARI
005 2 UNID x R$ 5,89 11,78
ENERG MONS.ABS
006 1 UNID x R$ 10,99 10,99
ENERG MONSMANG
007 1 UNID x R$ 10,99 10,99
BEB ENERG MONST
008 1 UNID x R$ 10,99 10,99
REFR C.COLA ZER
009 2 UNID x R$ 2,59 5,18
COCA COLA ZERO
010 2 UNID x R$ 4,79 9,58
LASANHA SEARA 4
011 1 UNID x R$ 17,59 17,59
Desconto no item: 0,60
FETTUCSEARA BO
012 1 UNID x R$ 11,69 11,69
FETTUCSEARA BO
013 1 UNID x R$ 11,69 11,69
FETTUCPERD PER
014 1 UNID x R$ 10,49 10,49
FETTUCPERD PER
015 1 UNID x R$ 10,49 10,49
BEB ENERG MONST
016 1 UNID x R$ 10,99 10,99
QJO MUSSSANTA
017 0.258KG x R$ 48,29 12,46
PRESUNTO SEARA
018 0.25KG x R$ 32,90 8,22
REQ MARANG CREM
019 1 UNID x R$ 15,75 15,75
SALG CHEETREQU
020 1 UNID x R$ 13,45 13,45
PAO QJ GOSMIN
021 1 UNID x R$ 20,55 20,55
TIRASFGO AUROR
022 1 UNID x R$ 24,45 24,45
BISCPIRAQ MAL
023 2 UNID x R$ 3,99 7,98
MOLH TOMTRAD 3
024 2 UNID x R$ 2,69 5,38
BISCPIRAQUE LT
025 1 UNID x R$ 3,59 3,59
VOD SMIRNOFF IC
026 2 UNID x R$ 5,99 11,98
Total de itens 26
Valor total R$ 299,51
Desconto R$ 0,60
Acréscimos R$ 0,00
Valor a pagar R$ 298,91
Forma de pagamento
Cartão de Crédito R$ 298,91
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
  });

  it('lê o texto copiado da consulta da nota no site da Fazenda', () => {
    const r = interpretarNota(SEFAZ);
    expect(r.itens.map((i) => [i.nome, i.quantidade, i.unidade])).toEqual([['Cafe Pilao Tradicional 500g', 2, 'pacote']]);
    // A linha quebrada também é lida quando colada junta:
    const junta = interpretarNota(SEFAZ.replace('7891150064082)\n', '7891150064082) '));
    expect(junta.itens).toHaveLength(2);
    expect(junta.itens[1]).toMatchObject({ nome: 'Sabao Em Po Omo 1,6kg', quantidade: 1, valor: 29.9 });
    // Linhas de total e pagamento não viram itens.
    expect(junta.itens.some((i) => /pagar|total/i.test(i.nome))).toBe(false);
  });

  it('lê a NFC-e com "UNID x R$" e número do item na linha da quantidade', () => {
    const r = interpretarNota(NFCE_UNID);
    expect(r.itens).toHaveLength(26);
    expect(r.itens[0]).toEqual({ nome: 'Ref Sao Ge Caj', quantidade: 2, unidade: 'un', valor: 4.38 });
    // "Desconto no item" desconta do item anterior.
    expect(r.itens[10]).toEqual({ nome: 'Lasanha Seara 4', quantidade: 1, unidade: 'un', valor: 16.99 });
    expect(r.itens[11].nome).toBe('Fettucseara Bo');
    expect(r.itens[16]).toEqual({ nome: 'Qjo Musssanta', quantidade: 0.258, unidade: 'kg', valor: 12.46 });
    expect(r.itens[17]).toMatchObject({ nome: 'Presunto Seara', quantidade: 0.25, unidade: 'kg' });
    expect(r.itens[25]).toEqual({ nome: 'Vod Smirnoff Ic', quantidade: 2, unidade: 'un', valor: 11.98 });
    // A soma bate com o valor a pagar da nota.
    const soma = r.itens.reduce((t, i) => t + (i.valor ?? 0), 0);
    expect(soma).toBeCloseTo(298.91, 2);
    expect(r.itens.some((i) => /total|pagar|cart|cnpj|nfc/i.test(i.nome))).toBe(false);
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
    const alterados = aplicarImportacao(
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
  });
});
