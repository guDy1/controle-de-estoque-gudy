import { describe, expect, it } from 'vitest';
import {
  agruparPorCategoria,
  alternarCarrinho,
  contarLista,
  criarCategoria,
  criarItem,
  editarItem,
  encontrarDuplicado,
  ErroValidacao,
  filtrarPorNome,
  finalizarCompra,
  marcarAcabou,
  normalizarNome,
  sugerir,
  voltarAoEstoque,
} from './regras';
import { CATEGORIAS_PADRAO } from './tipos';

const T = 1000;
const item = (nome: string, extra = {}) => ({ ...criarItem({ nome, quantidade: 2, unidade: 'kg' as const }, nome, T), ...extra });

describe('criarItem', () => {
  it('cria no estoque por padrão, com nome limpo', () => {
    const i = criarItem({ nome: '  Arroz   integral ' }, 'a', T);
    expect(i).toMatchObject({ nome: 'Arroz integral', status: 'em_casa', categoriaId: 'outros', unidade: 'un', noCarrinho: false });
  });

  it('item criado direto na lista guarda a quantidade como "a comprar"', () => {
    const i = criarItem({ nome: 'Café', quantidade: 3, status: 'precisa_comprar' }, 'c', T);
    expect(i).toMatchObject({ status: 'precisa_comprar', quantidade: 0, quantidadeCompra: 3 });
  });

  it('recusa nome vazio e quantidade negativa', () => {
    expect(() => criarItem({ nome: '   ' }, 'x', T)).toThrow(ErroValidacao);
    expect(() => criarItem({ nome: 'x', quantidade: -1 }, 'x', T)).toThrow(ErroValidacao);
  });

  it('troca unidade inválida por "un"', () => {
    expect(criarItem({ nome: 'x', unidade: 'tonelada' as never }, 'x', T).unidade).toBe('un');
  });
});

describe('mover entre estoque e lista', () => {
  it('"Acabou" leva o item para a lista, zera a quantidade e lembra quanto havia', () => {
    const i = marcarAcabou(item('Arroz'), T + 1);
    expect(i).toMatchObject({ status: 'precisa_comprar', quantidade: 0, quantidadeCompra: 2, noCarrinho: false, atualizadoEm: T + 1 });
  });

  it('"Acabou" mantém quantidade nula quando o item não controla quantidade', () => {
    const i = marcarAcabou(criarItem({ nome: 'Sal' }, 's', T), T);
    expect(i).toMatchObject({ quantidade: null, quantidadeCompra: null });
  });

  it('"Acabou" em item que já está na lista não muda nada', () => {
    const naLista = marcarAcabou(item('Arroz'), T);
    expect(marcarAcabou(naLista, T + 5)).toBe(naLista);
  });

  it('voltar ao estoque restaura a quantidade comprada', () => {
    const i = voltarAoEstoque(marcarAcabou(item('Arroz'), T), T);
    expect(i).toMatchObject({ status: 'em_casa', quantidade: 2, quantidadeCompra: null });
  });

  it('carrinho só pode ser marcado em itens da lista', () => {
    const noEstoque = item('Arroz');
    expect(alternarCarrinho(noEstoque, T)).toBe(noEstoque);
    const naLista = marcarAcabou(noEstoque, T);
    expect(alternarCarrinho(naLista, T).noCarrinho).toBe(true);
    expect(alternarCarrinho(alternarCarrinho(naLista, T), T).noCarrinho).toBe(false);
  });

  it('editar o status move o item', () => {
    const i = editarItem(item('Arroz'), { status: 'precisa_comprar' }, T);
    expect(i.status).toBe('precisa_comprar');
    expect(editarItem(i, { status: 'em_casa' }, T).status).toBe('em_casa');
  });
});

describe('finalizarCompra', () => {
  it('devolve ao estoque só os marcados; os outros ficam na lista', () => {
    const comprado = alternarCarrinho(marcarAcabou(item('Arroz'), T), T);
    const faltou = marcarAcabou(item('Feijão'), T);
    const emCasa = item('Sal');
    const alterados = finalizarCompra([comprado, faltou, emCasa], T + 9);
    expect(alterados).toHaveLength(1);
    expect(alterados[0]).toMatchObject({ id: 'Arroz', status: 'em_casa', noCarrinho: false, quantidade: 2, atualizadoEm: T + 9 });
  });

  it('sem nada marcado, não altera nada', () => {
    expect(finalizarCompra([marcarAcabou(item('Arroz'), T)], T)).toEqual([]);
  });

  it('contador da lista', () => {
    const a = alternarCarrinho(marcarAcabou(item('A'), T), T);
    const b = marcarAcabou(item('B'), T);
    expect(contarLista([a, b, item('C')])).toEqual({ total: 2, noCarrinho: 1 });
  });
});

describe('nomes, busca e duplicados', () => {
  it('ignora acentos, maiúsculas e espaços', () => {
    expect(normalizarNome('  Feijão   PRETO ')).toBe('feijao preto');
  });

  it('encontra duplicado', () => {
    const itens = [item('Café')];
    expect(encontrarDuplicado(itens, 'cafe')?.id).toBe('Café');
    expect(encontrarDuplicado(itens, 'cafe', 'Café')).toBeUndefined();
    expect(encontrarDuplicado(itens, 'chá')).toBeUndefined();
  });

  it('sugere primeiro quem começa com o texto', () => {
    const itens = [item('Pão de queijo'), item('Requeijão'), item('Queijo')];
    expect(sugerir(itens, 'queij').map((i) => i.nome)).toEqual(['Queijo', 'Pão de queijo', 'Requeijão']);
    expect(sugerir(itens, '')).toEqual([]);
  });

  it('filtra por nome', () => {
    expect(filtrarPorNome([item('Arroz'), item('Açúcar')], 'acu').map((i) => i.nome)).toEqual(['Açúcar']);
  });
});

describe('categorias', () => {
  it('cria categoria nova e recusa repetida', () => {
    expect(criarCategoria(CATEGORIAS_PADRAO, ' Pet ', 'p')).toEqual({ id: 'p', nome: 'Pet', padrao: false });
    expect(() => criarCategoria(CATEGORIAS_PADRAO, 'limpeza', 'x')).toThrow('já existe');
  });

  it('agrupa por categoria, com "Outros" no fim e categoria desconhecida em "Outros"', () => {
    const itens = [
      item('Sabão', { categoriaId: 'limpeza' }),
      item('Arroz', { categoriaId: 'alimentos' }),
      item('Coisa', { categoriaId: 'sumiu' }),
      item('Abacaxi', { categoriaId: 'alimentos' }),
    ];
    const grupos = agruparPorCategoria(itens, CATEGORIAS_PADRAO);
    expect(grupos.map((g) => g.categoria.nome)).toEqual(['Alimentos', 'Limpeza', 'Outros']);
    expect(grupos[0].itens.map((i) => i.nome)).toEqual(['Abacaxi', 'Arroz']);
  });
});
