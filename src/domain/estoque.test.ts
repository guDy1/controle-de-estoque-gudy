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
    expect((await estoque.finalizarCompra())?.itens).toHaveLength(1);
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

  describe('compras e notas fiscais', () => {
    const foto = { nomeArquivo: 'nota.jpg', tipo: 'image/jpeg', dados: new ArrayBuffer(8) };

    async function prepararCarrinho() {
      const { item } = await estoque.adicionar({ nome: 'Arroz', quantidade: 5, unidade: 'kg' });
      const { item: faltou } = await estoque.adicionar({ nome: 'Feijão', status: 'precisa_comprar' });
      await estoque.acabou(item.id);
      await estoque.alternarCarrinho(item.id);
      return { item, faltou };
    }

    it('finalizar registra a compra no histórico com a nota', async () => {
      const { item, faltou } = await prepararCarrinho();
      const compra = await estoque.finalizarCompra({ mercado: 'Atacadão', valorTotal: 30 }, foto);
      expect(compra).toMatchObject({ mercado: 'Atacadão', valorTotal: 30, itens: [{ nome: 'Arroz', quantidade: 5 }] });
      expect(estoque.getEstado().compras).toHaveLength(1);
      expect(item.id && estoque.getEstado().itens.find((i) => i.id === item.id)?.status).toBe('em_casa');
      expect(estoque.getEstado().itens.find((i) => i.id === faltou.id)?.status).toBe('precisa_comprar');
      expect((await estoque.obterNota(compra!.id))?.nomeArquivo).toBe('nota.jpg');
      expect(await repo.listarCompras()).toHaveLength(1);
    });

    it('sem nada no carrinho, não registra compra', async () => {
      expect(await estoque.finalizarCompra()).toBeNull();
      expect(estoque.getEstado().compras).toHaveLength(0);
    });

    it('arquivo inválido não finaliza nada', async () => {
      const { item } = await prepararCarrinho();
      await expect(estoque.finalizarCompra({}, { ...foto, tipo: 'image/svg+xml' })).rejects.toThrow('Formato');
      expect(estoque.getEstado().compras).toHaveLength(0);
      expect(estoque.getEstado().itens.find((i) => i.id === item.id)?.noCarrinho).toBe(true);
    });

    it('anexar nota depois, trocar e remover apaga a nota antiga', async () => {
      await prepararCarrinho();
      const compra = (await estoque.finalizarCompra())!;
      expect(compra.notaId).toBeNull();

      await estoque.anexarNota(compra.id, foto);
      const primeira = estoque.getEstado().compras[0].notaId!;
      expect(repo.notas.has(primeira)).toBe(true);

      await estoque.anexarNota(compra.id, { ...foto, nomeArquivo: 'nova.pdf', tipo: 'application/pdf' });
      expect(repo.notas.has(primeira)).toBe(false);
      expect((await estoque.obterNota(compra.id))?.nomeArquivo).toBe('nova.pdf');

      await estoque.anexarNota(compra.id, null);
      expect(repo.notas.size).toBe(0);
      expect(await estoque.obterNota(compra.id)).toBeUndefined();
    });

    it('editar e excluir compra (a nota vai junto)', async () => {
      await prepararCarrinho();
      const compra = (await estoque.finalizarCompra({}, foto))!;
      await estoque.editarCompra(compra.id, { mercado: 'Feira', valorTotal: 12.5 });
      expect(estoque.getEstado().compras[0]).toMatchObject({ mercado: 'Feira', valorTotal: 12.5 });
      await estoque.excluirCompra(compra.id);
      expect(estoque.getEstado().compras).toHaveLength(0);
      expect(repo.notas.size).toBe(0);
    });
  });

  it('importar nota: atualiza o estoque e registra no histórico com a foto', async () => {
    const { item: arroz } = await estoque.adicionar({ nome: 'Arroz', status: 'precisa_comprar' });
    const foto = { nomeArquivo: 'cupom.jpg', tipo: 'image/jpeg', dados: new ArrayBuffer(4) };
    const r = await estoque.importarNota(
      [
        { nome: 'Arroz 5kg', quantidade: 1, unidade: 'un', categoriaId: 'alimentos', itemId: arroz.id },
        { nome: 'Banana', quantidade: 2, unidade: 'kg', categoriaId: 'alimentos', itemId: null },
        { nome: '  ', quantidade: 1, unidade: 'un', categoriaId: 'outros', itemId: null },
      ],
      { salvarNoHistorico: true, mercado: 'Feira', valorTotal: 40, arquivo: foto },
    );
    expect(r.itens).toBe(2);
    expect(estoque.getEstado().itens.every((i) => i.status === 'em_casa')).toBe(true);
    expect(estoque.getEstado().itens).toHaveLength(2);
    expect(r.compra).toMatchObject({ mercado: 'Feira', valorTotal: 40 });
    expect((await estoque.obterNota(r.compra!.id))?.nomeArquivo).toBe('cupom.jpg');
    expect(await repo.listarItens()).toHaveLength(2);
  });

  it('importar nota sem histórico só mexe no estoque', async () => {
    const r = await estoque.importarNota([{ nome: 'Sal', quantidade: 1, unidade: 'un', categoriaId: 'alimentos', itemId: null }], {
      salvarNoHistorico: false,
    });
    expect(r.compra).toBeNull();
    expect(estoque.getEstado().compras).toHaveLength(0);
    await expect(estoque.importarNota([], { salvarNoHistorico: false })).rejects.toThrow('Nenhum item');
  });
});
