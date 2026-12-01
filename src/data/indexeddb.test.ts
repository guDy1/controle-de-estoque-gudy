import { describe, expect, it } from 'vitest';
import { criarItem } from '../domain/regras';
import { RepositorioIndexedDB } from './indexeddb';

describe('RepositorioIndexedDB', () => {
  it('cria as categorias padrão e salva, lê e exclui itens', async () => {
    const nome = 'teste-' + Math.random();
    const repo = new RepositorioIndexedDB(nome);
    expect((await repo.listarCategorias()).map((c) => c.id).sort()).toEqual(['alimentos', 'bebidas', 'higiene', 'limpeza', 'outros']);

    await repo.salvarItens([criarItem({ nome: 'Arroz' }, 'a', 1), criarItem({ nome: 'Feijão' }, 'f', 1)]);
    expect(await repo.listarItens()).toHaveLength(2);

    await repo.excluirItem('a');
    expect((await repo.listarItens()).map((i) => i.nome)).toEqual(['Feijão']);

    // Os dados continuam lá ao abrir o banco de novo.
    await repo.salvarCategoria({ id: 'pet', nome: 'Pet', padrao: false });
    const reaberto = new RepositorioIndexedDB(nome);
    expect((await reaberto.listarCategorias()).map((c) => c.nome)).toContain('Pet');
    expect(await reaberto.listarItens()).toHaveLength(1);
  });
});
