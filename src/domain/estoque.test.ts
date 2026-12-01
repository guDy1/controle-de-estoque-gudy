import { beforeEach, describe, expect, it } from 'vitest';
import { RepositorioMemoria } from '../data/memoria';
import { Estoque } from './estoque';

let repo: RepositorioMemoria;
let estoque: Estoque;

beforeEach(async () => {
  repo = new RepositorioMemoria();
  let n = 0;
  estoque = new Estoque(repo, { gerarId: () => `id${++n}`, agora: () => 1 });
  await estoque.carregar();
});

const item = (id: string) => estoque.getEstado().itens.find((i) => i.id === id)!;

describe('Estoque (casos de uso)', () => {
  it('ciclo completo: estoque → acabou → carrinho → finalizar → estoque', async () => {
    const { item: arroz } = await estoque.adicionar({ nome: 'Arroz', quantidade: 5, unidade: 'kg', categoriaId: 'alimentos' });
    await estoque.acabou(arroz.id);
    expect(item(arroz.id).status).toBe('precisa_comprar');

    await estoque.alternarCarrinho(arroz.id);
    expect(await estoque.finalizarCompra()).toBe(1);
    expect(item(arroz.id)).toMatchObject({ status: 'em_casa', quantidade: 5, noCarrinho: false });

    // Gravou no repositório.
    expect((await repo.listarItens())[0]).toMatchObject({ status: 'em_casa', quantidade: 5 });
  });

  it('não cria duplicado', async () => {
    await estoque.adicionar({ nome: 'Café' });
    const r = await estoque.adicionar({ nome: 'cafe' });
    expect(r.tipo).toBe('existente');
    expect(estoque.getEstado().itens).toHaveLength(1);
  });

  it('adicionar na lista um item que está no estoque move ele para a lista', async () => {
    await estoque.adicionar({ nome: 'Detergente' });
    const r = await estoque.adicionar({ nome: 'detergente', status: 'precisa_comprar' });
    expect(r.tipo).toBe('movido');
    expect(estoque.getEstado().itens).toHaveLength(1);
    expect(estoque.getEstado().itens[0].status).toBe('precisa_comprar');
  });

  it('adiciona item novo direto na lista', async () => {
    const r = await estoque.adicionar({ nome: 'Pilha', status: 'precisa_comprar' });
    expect(r.tipo).toBe('criado');
    expect(r.item.status).toBe('precisa_comprar');
  });

  it('editar não deixa renomear para um nome que já existe', async () => {
    await estoque.adicionar({ nome: 'Leite' });
    const { item: pao } = await estoque.adicionar({ nome: 'Pão' });
    await expect(estoque.editar(pao.id, { nome: 'LEITE' })).rejects.toThrow('Já existe');
    await estoque.editar(pao.id, { nome: 'Pão francês', quantidade: 6 });
    expect(item(pao.id)).toMatchObject({ nome: 'Pão francês', quantidade: 6 });
  });

  it('exclui item', async () => {
    const { item: x } = await estoque.adicionar({ nome: 'X' });
    await estoque.excluir(x.id);
    expect(estoque.getEstado().itens).toHaveLength(0);
    expect(await repo.listarItens()).toHaveLength(0);
  });

  it('cria categoria e avisa quem está ouvindo', async () => {
    let avisos = 0;
    estoque.subscribe(() => avisos++);
    await estoque.novaCategoria('Pet');
    expect(estoque.getEstado().categorias.map((c) => c.nome)).toContain('Pet');
    expect(avisos).toBe(1);
  });

  it('importar nota: itens da lista voltam ao estoque e os novos são cadastrados', async () => {
    const { item: arroz } = await estoque.adicionar({ nome: 'Arroz', status: 'precisa_comprar' });
    const n = await estoque.importarNota([
      { nome: 'Arroz 5kg', quantidade: 1, unidade: 'un', categoriaId: 'alimentos', itemId: arroz.id },
      { nome: 'Banana', quantidade: 2, unidade: 'kg', categoriaId: 'alimentos', itemId: null },
      { nome: '  ', quantidade: 1, unidade: 'un', categoriaId: 'outros', itemId: null },
    ]);
    expect(n).toBe(2);
    expect(estoque.getEstado().itens).toHaveLength(2);
    expect(estoque.getEstado().itens.every((i) => i.status === 'em_casa')).toBe(true);
    expect(await repo.listarItens()).toHaveLength(2);
    await expect(estoque.importarNota([])).rejects.toThrow('Nenhum item');
  });
});
