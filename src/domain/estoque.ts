import {
  alternarCarrinho,
  criarCategoria,
  criarItem,
  editarItem,
  encontrarDuplicado,
  ErroValidacao,
  finalizarCompra,
  marcarAcabou,
  voltarAoEstoque,
  type AlteracoesItem,
  type DadosNovoItem,
} from './regras';
import { gerarBackup, mesclarBackup, type Backup } from './backup';
import { aplicarImportacao, type LinhaImportacao } from './importacao';
import type { Repositorio } from './repositorio';
import type { Categoria, Item } from './tipos';

export interface Estado {
  carregado: boolean;
  itens: Item[];
  categorias: Categoria[];
}

export type ResultadoAdicionar =
  | { tipo: 'criado'; item: Item; mensagem: string }
  | { tipo: 'movido'; item: Item; mensagem: string }
  | { tipo: 'existente'; item: Item; mensagem: string };

interface Opcoes {
  gerarId?: () => string;
  agora?: () => number;
}

/**
 * Casos de uso do app. Guarda o estado em memória, aplica as regras
 * e grava no repositório. As telas leem o estado via subscribe/getEstado.
 */
export class Estoque {
  private estado: Estado = { carregado: false, itens: [], categorias: [] };
  private ouvintes = new Set<() => void>();
  private gerarId: () => string;
  private agora: () => number;

  constructor(private repo: Repositorio, opcoes: Opcoes = {}) {
    this.gerarId = opcoes.gerarId ?? (() => crypto.randomUUID());
    this.agora = opcoes.agora ?? (() => Date.now());
  }

  subscribe = (fn: () => void) => {
    this.ouvintes.add(fn);
    return () => this.ouvintes.delete(fn);
  };

  getEstado = () => this.estado;

  private definir(parcial: Partial<Estado>) {
    this.estado = { ...this.estado, ...parcial };
    this.ouvintes.forEach((fn) => fn());
  }

  private async gravar(alterados: Item[]) {
    if (alterados.length === 0) return;
    const porId = new Map(alterados.map((i) => [i.id, i]));
    const itens = this.estado.itens.map((i) => porId.get(i.id) ?? i);
    for (const item of alterados) if (!this.estado.itens.some((i) => i.id === item.id)) itens.push(item);
    this.definir({ itens });
    await this.repo.salvarItens(alterados);
  }

  private buscar(id: string): Item {
    const item = this.estado.itens.find((i) => i.id === id);
    if (!item) throw new ErroValidacao('Item não encontrado.');
    return item;
  }

  async carregar() {
    const [itens, categorias] = await Promise.all([this.repo.listarItens(), this.repo.listarCategorias()]);
    this.definir({ carregado: true, itens, categorias });
  }

  async adicionar(dados: DadosNovoItem): Promise<ResultadoAdicionar> {
    const destino = dados.status ?? 'em_casa';
    const existente = encontrarDuplicado(this.estado.itens, dados.nome);
    if (existente) {
      if (destino === 'precisa_comprar' && existente.status === 'em_casa') {
        const movido = marcarAcabou(existente, this.agora());
        await this.gravar([movido]);
        return { tipo: 'movido', item: movido, mensagem: `"${movido.nome}" já estava no estoque e foi para a lista de compras.` };
      }
      const onde = existente.status === 'em_casa' ? 'no estoque' : 'na lista de compras';
      return { tipo: 'existente', item: existente, mensagem: `"${existente.nome}" já está ${onde}.` };
    }
    const item = criarItem(dados, this.gerarId(), this.agora());
    await this.gravar([item]);
    const onde = item.status === 'em_casa' ? 'ao estoque' : 'à lista de compras';
    return { tipo: 'criado', item, mensagem: `"${item.nome}" adicionado ${onde}.` };
  }

  async editar(id: string, alt: AlteracoesItem) {
    const atual = this.buscar(id);
    if (alt.nome !== undefined) {
      const dup = encontrarDuplicado(this.estado.itens, alt.nome, id);
      if (dup) throw new ErroValidacao(`Já existe um item chamado "${dup.nome}".`);
    }
    const item = editarItem(atual, alt, this.agora());
    await this.gravar([item]);
    return item;
  }

  async excluir(id: string) {
    this.buscar(id);
    this.definir({ itens: this.estado.itens.filter((i) => i.id !== id) });
    await this.repo.excluirItem(id);
  }

  async acabou(id: string) {
    await this.gravar([marcarAcabou(this.buscar(id), this.agora())]);
  }

  async voltarAoEstoque(id: string) {
    await this.gravar([voltarAoEstoque(this.buscar(id), this.agora())]);
  }

  async alternarCarrinho(id: string) {
    await this.gravar([alternarCarrinho(this.buscar(id), this.agora())]);
  }

  /** Retorna quantos itens voltaram ao estoque. */
  async finalizarCompra(): Promise<number> {
    const alterados = finalizarCompra(this.estado.itens, this.agora());
    await this.gravar(alterados);
    return alterados.length;
  }

  /** Coloca no estoque os itens conferidos de uma nota fiscal. Retorna quantos itens mudaram. */
  async importarNota(linhas: LinhaImportacao[]): Promise<number> {
    const validas = linhas.filter((l) => l.nome.trim());
    if (validas.length === 0) throw new ErroValidacao('Nenhum item para importar.');
    const alterados = aplicarImportacao(this.estado.itens, validas, this.gerarId, this.agora());
    await this.gravar(alterados);
    return alterados.length;
  }

  /** Cópia de tudo, para salvar num arquivo. */
  backup(): Backup {
    return gerarBackup(this.estado.itens, this.estado.categorias, this.agora());
  }

  /** Junta uma cópia de segurança com os dados deste aparelho. Retorna quantos itens mudaram. */
  async restaurarBackup(backup: Backup): Promise<number> {
    const { salvar, excluir, categoriasNovas } = mesclarBackup(this.estado.itens, this.estado.categorias, backup);
    for (const c of categoriasNovas) await this.repo.salvarCategoria(c);
    for (const id of excluir) await this.repo.excluirItem(id);
    if (categoriasNovas.length || excluir.length) {
      this.definir({
        categorias: [...this.estado.categorias, ...categoriasNovas],
        itens: this.estado.itens.filter((i) => !excluir.includes(i.id)),
      });
    }
    await this.gravar(salvar);
    return salvar.length;
  }

  async novaCategoria(nome: string): Promise<Categoria> {
    const categoria = criarCategoria(this.estado.categorias, nome, this.gerarId());
    this.definir({ categorias: [...this.estado.categorias, categoria] });
    await this.repo.salvarCategoria(categoria);
    return categoria;
  }
}
