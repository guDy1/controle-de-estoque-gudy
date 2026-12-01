import { describe, expect, it } from 'vitest';
import { criarCompra, criarNota, paraItemComprado, editarCompra, filtrarCompras, ordenarCompras, validarValor } from './compras';
import { alternarCarrinho, criarItem, ErroValidacao, marcarAcabou } from './regras';

const comprado = (nome: string, q = 2) => paraItemComprado(alternarCarrinho(marcarAcabou(criarItem({ nome, quantidade: q, unidade: 'kg' }, nome, 1), 1), 1));
const arquivo = (tipo: string, bytes = 10, nomeArquivo = 'nota.jpg') => ({ nomeArquivo, tipo, dados: new ArrayBuffer(bytes) });

describe('criarCompra', () => {
  it('guarda data, mercado, valor e uma cópia dos itens em ordem alfabética', () => {
    const c = criarCompra([comprado('Feijão', 1), comprado('Arroz', 5)], { mercado: '  Mercado   Bom ', valorTotal: 152.899 }, 'c1', 99, 'n1');
    expect(c).toEqual({
      id: 'c1',
      data: 99,
      mercado: 'Mercado Bom',
      valorTotal: 152.9,
      notaId: 'n1',
      itens: [
        { itemId: 'Arroz', nome: 'Arroz', categoriaId: 'outros', quantidade: 5, unidade: 'kg' },
        { itemId: 'Feijão', nome: 'Feijão', categoriaId: 'outros', quantidade: 1, unidade: 'kg' },
      ],
    });
  });

  it('mercado e valor são opcionais', () => {
    expect(criarCompra([comprado('A')], {}, 'c', 1)).toMatchObject({ mercado: '', valorTotal: null, notaId: null });
  });

  it('recusa valor negativo ou inválido', () => {
    expect(() => validarValor(-1)).toThrow(ErroValidacao);
    expect(() => validarValor(NaN)).toThrow(ErroValidacao);
    expect(validarValor(0)).toBe(0);
  });

  it('editar muda só o que foi enviado', () => {
    const c = criarCompra([comprado('A')], { mercado: 'X', valorTotal: 10 }, 'c', 1);
    expect(editarCompra(c, { valorTotal: 20 })).toMatchObject({ mercado: 'X', valorTotal: 20 });
    expect(editarCompra(c, { mercado: 'Y', valorTotal: null })).toMatchObject({ mercado: 'Y', valorTotal: null });
  });
});

describe('criarNota', () => {
  it('aceita foto e PDF', () => {
    expect(criarNota(arquivo('image/jpeg'), 'n')).toMatchObject({ id: 'n', tipo: 'image/jpeg', tamanho: 10, nomeArquivo: 'nota.jpg' });
    expect(criarNota(arquivo('application/pdf', 5, 'nf.pdf'), 'n').tipo).toBe('application/pdf');
  });

  it('recusa SVG, HTML e outros tipos que podem ter scripts', () => {
    for (const tipo of ['image/svg+xml', 'text/html', 'application/javascript', '']) {
      expect(() => criarNota(arquivo(tipo), 'n')).toThrow('Formato não aceito');
    }
  });

  it('recusa arquivo vazio ou maior que 10 MB', () => {
    expect(() => criarNota(arquivo('image/png', 0), 'n')).toThrow('vazio');
    expect(() => criarNota(arquivo('image/png', 10 * 1024 * 1024 + 1), 'n')).toThrow('10 MB');
  });
});

describe('histórico', () => {
  const c1 = criarCompra([comprado('Arroz')], { mercado: 'Atacadão' }, 'c1', 1);
  const c2 = criarCompra([comprado('Café')], { mercado: 'Pão de Açúcar' }, 'c2', 2);

  it('mais recentes primeiro', () => {
    expect(ordenarCompras([c1, c2]).map((c) => c.id)).toEqual(['c2', 'c1']);
  });

  it('busca pelo mercado ou por item comprado', () => {
    expect(filtrarCompras([c1, c2], 'acucar').map((c) => c.id)).toEqual(['c2']);
    expect(filtrarCompras([c1, c2], 'arroz').map((c) => c.id)).toEqual(['c1']);
    expect(filtrarCompras([c1, c2], '')).toHaveLength(2);
  });
});
