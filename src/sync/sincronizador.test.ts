import { beforeEach, describe, expect, it } from 'vitest';
import { RepositorioMemoria } from '../data/memoria';
import { gerarBackup } from '../domain/backup';
import { Estoque } from '../domain/estoque';
import { saoIguais, type Documento } from '../domain/sincronia';
import { ErroConflito, type Conexao, type Leitura, type Nuvem } from './github';
import { chaveDoLink, linkParaConectar } from './link';
import { Sincronizador } from './sincronizador';

/** GitHub de mentira: só aceita gravar em cima da versão atual, como o de verdade. */
class NuvemFalsa implements Nuvem {
  texto: string | null = null;
  versao = 0;
  gravacoes = 0;
  fora = false;
  antesDeGravar: (() => Promise<void>) | null = null;
  private sha = () => (this.texto === null ? null : String(this.versao));

  async ler(): Promise<Leitura> {
    if (this.fora) throw new TypeError('Failed to fetch');
    return { texto: this.texto, sha: this.sha() };
  }
  async gravar(texto: string, sha: string | null) {
    const antes = this.antesDeGravar;
    this.antesDeGravar = null;
    await antes?.();
    if (sha !== this.sha()) throw new ErroConflito();
    this.texto = texto;
    this.versao++;
    this.gravacoes++;
    return String(this.versao);
  }
}

let nuvem: NuvemFalsa;
let relogio: number;

async function aparelho(prefixo: string, atraso = 0) {
  let n = 0;
  const repo = new RepositorioMemoria();
  const estoque = new Estoque(repo, { gerarId: () => `${prefixo}${++n}`, agora: () => relogio++ - atraso });
  await estoque.carregar();
  const sync = new Sincronizador(estoque, { ler: () => null, guardar: () => {} }, () => nuvem, 0);
  // O mesmo que ligar(), sem falar com o GitHub.
  const ligar = async () => {
    (sync as unknown as { usar(c: Conexao): void }).usar({ chave: 'c', dono: 'd' });
    await sync.sincronizar();
  };
  const nomes = () => estoque.getEstado().itens.map((i) => i.nome).sort();
  const id = (nome: string) => estoque.getEstado().itens.find((i) => i.nome === nome)!.id;
  return { repo, estoque, sync, ligar, nomes, id };
}

beforeEach(() => {
  nuvem = new NuvemFalsa();
  relogio = 1_000_000;
});

describe('sincronização', () => {
  it('celular vazio ligado primeiro não apaga a lista do PC', async () => {
    const cel = await aparelho('c');
    const pc = await aparelho('p');
    await pc.estoque.adicionar({ nome: 'Arroz' });
    await pc.estoque.adicionar({ nome: 'Café', status: 'precisa_comprar' });
    await cel.ligar();
    await pc.ligar();
    await cel.sync.sincronizar();
    expect(pc.nomes()).toEqual(['Arroz', 'Café']);
    expect(cel.nomes()).toEqual(['Arroz', 'Café']);
    expect(await cel.repo.listarItens()).toHaveLength(2);
  });

  it('alterações e exclusões passam de um para o outro', async () => {
    const pc = await aparelho('p');
    const cel = await aparelho('c');
    await pc.estoque.adicionar({ nome: 'Arroz' });
    await pc.estoque.adicionar({ nome: 'Sabão' });
    await pc.ligar();
    await cel.ligar();
    await cel.estoque.acabou(cel.id('Arroz'));
    await cel.estoque.excluir(cel.id('Sabão'));
    await cel.sync.sincronizar();
    await pc.sync.sincronizar();
    expect(pc.nomes()).toEqual(['Arroz']);
    expect(pc.estoque.getEstado().itens[0].status).toBe('precisa_comprar');
    expect(await pc.repo.listarItens()).toHaveLength(1);
  });

  it('sem internet guarda tudo e junta quando ela volta', async () => {
    const pc = await aparelho('p');
    const cel = await aparelho('c');
    await pc.estoque.adicionar({ nome: 'Arroz' });
    await pc.ligar();
    await cel.ligar();
    nuvem.fora = true;
    await cel.estoque.adicionar({ nome: 'Leite' });
    await pc.estoque.acabou(pc.id('Arroz'));
    await cel.sync.sincronizar();
    expect(cel.sync.getEstado().situacao).toBe('aguardando');
    nuvem.fora = false;
    await cel.sync.sincronizar();
    await pc.sync.sincronizar();
    await cel.sync.sincronizar();
    expect(cel.sync.getEstado().situacao).toBe('em_dia');
    expect(cel.nomes()).toEqual(['Arroz', 'Leite']);
    expect(pc.nomes()).toEqual(['Arroz', 'Leite']);
  });

  it('dois aparelhos gravando ao mesmo tempo não perdem nada', async () => {
    const pc = await aparelho('p');
    const cel = await aparelho('c');
    await pc.ligar();
    await cel.ligar();
    await pc.estoque.adicionar({ nome: 'Arroz' });
    await cel.estoque.adicionar({ nome: 'Leite' });
    nuvem.antesDeGravar = () => cel.sync.sincronizar();
    await pc.sync.sincronizar();
    await cel.sync.sincronizar();
    expect(pc.nomes()).toEqual(['Arroz', 'Leite']);
    expect(cel.nomes()).toEqual(['Arroz', 'Leite']);
  });

  it('não grava quando nada mudou', async () => {
    const pc = await aparelho('p');
    await pc.estoque.adicionar({ nome: 'Arroz' });
    await pc.ligar();
    const antes = nuvem.gravacoes;
    await pc.sync.sincronizar();
    expect(nuvem.gravacoes).toBe(antes);
  });

  it('relógio atrasado no celular não faz a alteração nova perder', async () => {
    const pc = await aparelho('p');
    const cel = await aparelho('c', 500_000);
    await pc.estoque.adicionar({ nome: 'Arroz' });
    await pc.ligar();
    await cel.ligar();
    await cel.estoque.acabou(cel.id('Arroz'));
    await cel.sync.sincronizar();
    await pc.sync.sincronizar();
    expect(pc.estoque.getEstado().itens[0].status).toBe('precisa_comprar');
  });

  it('o mesmo item e a mesma categoria criados nos dois aparelhos viram um só', async () => {
    const pc = await aparelho('p');
    const cel = await aparelho('c');
    for (const a of [pc, cel]) {
      const cat = await a.estoque.novaCategoria('Pet');
      await a.estoque.adicionar({ nome: 'Ração', categoriaId: cat.id });
    }
    await pc.ligar();
    await cel.ligar();
    await pc.sync.sincronizar();
    for (const a of [pc, cel]) {
      const { itens, categorias } = a.estoque.getEstado();
      const pets = categorias.filter((c) => c.nome === 'Pet');
      expect(pets).toHaveLength(1);
      expect(itens).toHaveLength(1);
      expect(itens[0].categoriaId).toBe(pets[0].id);
    }
  });

  it('item excluído e trazido de volta pela cópia de segurança não some de novo', async () => {
    const pc = await aparelho('p');
    await pc.estoque.adicionar({ nome: 'Arroz' });
    const { itens, categorias } = pc.estoque.getEstado();
    const copia = gerarBackup(itens, categorias, 1);
    await pc.ligar();
    await pc.estoque.excluir(pc.id('Arroz'));
    await pc.sync.sincronizar();
    await pc.estoque.restaurarBackup(copia);
    await pc.sync.sincronizar();
    expect(pc.nomes()).toEqual(['Arroz']);
  });

  it('conteúdo estranho na nuvem dá erro e não é sobrescrito', async () => {
    nuvem.texto = 'outra coisa';
    const pc = await aparelho('p');
    await pc.estoque.adicionar({ nome: 'Arroz' });
    await pc.ligar();
    expect(pc.sync.getEstado().situacao).toBe('erro');
    expect(nuvem.texto).toBe('outra coisa');
    expect(pc.nomes()).toEqual(['Arroz']);
  });

  it('uso misturado em três aparelhos termina igual em todos', async () => {
    let semente = 7;
    const sorteio = (n: number) => (semente = (semente * 48271) % 2147483647) % n;
    const todos = [await aparelho('a'), await aparelho('b', 300), await aparelho('c')];
    for (const a of todos) await a.ligar();
    for (let passo = 0; passo < 600; passo++) {
      const { estoque, sync } = todos[sorteio(3)];
      const itens = estoque.getEstado().itens;
      const alvo = itens[sorteio(itens.length || 1)];
      const acao = sorteio(6);
      if (acao <= 1) await estoque.adicionar({ nome: `Item ${sorteio(12)}`, status: sorteio(2) ? 'em_casa' : 'precisa_comprar' });
      else if (acao === 2 && alvo) await estoque.excluir(alvo.id);
      else if (acao === 3 && alvo) await estoque.acabou(alvo.id);
      else if (acao === 4 && alvo) await estoque.editar(alvo.id, { nome: `Item ${sorteio(12)}` }).catch(() => {});
      else await sync.sincronizar();
    }
    for (let i = 0; i < 2; i++) for (const a of todos) await a.sync.sincronizar();
    const doc = (a: (typeof todos)[number]): Documento => a.estoque.getEstado();
    expect(saoIguais(doc(todos[0]), doc(todos[1]))).toBe(true);
    expect(saoIguais(doc(todos[1]), doc(todos[2]))).toBe(true);
    for (const a of todos) {
      const nomes = a.nomes();
      expect(new Set(nomes).size).toBe(nomes.length);
      const gravado = { itens: await a.repo.listarItens(), categorias: await a.repo.listarCategorias(), exclusoes: await a.repo.listarExclusoes() };
      expect(saoIguais(gravado, doc(a))).toBe(true);
    }
  });
});

describe('link do QR code', () => {
  it('leva a chave e ignora outros endereços', () => {
    const link = new URL(linkParaConectar('github_pat_A1_b'));
    expect(link.search).toBe('');
    expect(chaveDoLink(link.hash)).toBe('github_pat_A1_b');
    expect(chaveDoLink('#outra')).toBeNull();
    expect(chaveDoLink('')).toBeNull();
  });
});
