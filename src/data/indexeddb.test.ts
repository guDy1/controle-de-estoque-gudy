import { openDB } from 'idb';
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

    await repo.excluirItem('a', 2);
    expect(await repo.listarExclusoes()).toEqual([{ id: 'a', em: 2 }]);
    expect((await repo.listarItens()).map((i) => i.nome)).toEqual(['Feijão']);

    // Os dados continuam lá ao abrir o banco de novo.
    await repo.salvarCategoria({ id: 'pet', nome: 'Pet', padrao: false });
    const reaberto = new RepositorioIndexedDB(nome);
    expect((await reaberto.listarCategorias()).map((c) => c.nome)).toContain('Pet');
    expect(await reaberto.listarItens()).toHaveLength(1);
  });

  it('atualiza o banco da versão 1 (app 1.5.1) sem perder itens nem categorias', async () => {
    const nome = 'teste-' + Math.random();
    const antigo = await openDB(nome, 1, {
      upgrade(db) {
        db.createObjectStore('itens', { keyPath: 'id' });
        db.createObjectStore('categorias', { keyPath: 'id' });
      },
    });
    const arroz = criarItem({ nome: 'Arroz' }, 'a', 1);
    await antigo.put('itens', arroz);
    await antigo.put('categorias', { id: 'pet', nome: 'Pet', padrao: false });
    antigo.close();

    const repo = new RepositorioIndexedDB(nome);
    expect(await repo.listarItens()).toEqual([arroz]);
    expect(await repo.listarCategorias()).toEqual([{ id: 'pet', nome: 'Pet', padrao: false }]);
    expect(await repo.listarExclusoes()).toEqual([]);

    await repo.aplicar({
      salvarItens: [criarItem({ nome: 'Leite' }, 'l', 2)],
      excluirItens: ['a'],
      salvarCategorias: [{ id: 'x', nome: 'X', padrao: false }],
      excluirCategorias: ['pet'],
      salvarExclusoes: [{ id: 'a', em: 3 }],
    });
    expect((await repo.listarItens()).map((i) => i.id)).toEqual(['l']);
    expect((await repo.listarCategorias()).map((c) => c.id)).toEqual(['x']);
    expect(await repo.listarExclusoes()).toEqual([{ id: 'a', em: 3 }]);
  });
});
