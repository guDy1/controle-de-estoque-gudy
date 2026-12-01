import { openDB } from 'idb';
import { describe, expect, it } from 'vitest';
import { criarCompra, paraItemComprado } from '../domain/compras';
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

  it('guarda compras e notas, e apaga a nota junto com a compra', async () => {
    const repo = new RepositorioIndexedDB('teste-' + Math.random());
    const item = criarItem({ nome: 'Arroz' }, 'a', 1);
    const dados = new Uint8Array([1, 2, 3]).buffer;
    const compra = criarCompra([paraItemComprado(item)], { mercado: 'X' }, 'c1', 5, 'n1');
    await repo.registrarCompra(compra, [item], { id: 'n1', nomeArquivo: 'nota.png', tipo: 'image/png', tamanho: 3, dados });

    expect(await repo.listarCompras()).toEqual([compra]);
    expect(await repo.listarItens()).toHaveLength(1);
    const nota = await repo.obterNota('n1');
    expect(new Uint8Array(nota!.dados)).toEqual(new Uint8Array([1, 2, 3]));

    await repo.salvarCompra({ ...compra, notaId: 'n2' }, { id: 'n2', nomeArquivo: 'b.pdf', tipo: 'application/pdf', tamanho: 3, dados });
    expect(await repo.obterNota('n1')).toBeUndefined();
    expect(await repo.obterNota('n2')).toBeDefined();

    await repo.excluirCompra('c1');
    expect(await repo.listarCompras()).toEqual([]);
    expect(await repo.obterNota('n2')).toBeUndefined();
  });

  it('atualiza um banco da versão 1 sem perder os itens', async () => {
    const nome = 'teste-' + Math.random();
    const v1 = await openDB(nome, 1, {
      upgrade(db) {
        db.createObjectStore('itens', { keyPath: 'id' });
        db.createObjectStore('categorias', { keyPath: 'id' });
      },
    });
    await v1.put('itens', criarItem({ nome: 'Café' }, 'c', 1));
    v1.close();

    const repo = new RepositorioIndexedDB(nome);
    expect((await repo.listarItens()).map((i) => i.nome)).toEqual(['Café']);
    expect(await repo.listarCompras()).toEqual([]);
  });
});
