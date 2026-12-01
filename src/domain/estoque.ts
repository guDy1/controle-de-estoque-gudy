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
import { criarCompra, criarNota, editarCompra, type ArquivoNota, type DadosCompra } from './compras';
import type { Repositorio } from './repositorio';
import type { Categoria, Compra, Item, NotaFiscal } from './tipos';

export interface Estado {
  carregado: boolean;
  itens: Item[];
  categorias: Categoria[];
  compras: Compra[];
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
  private estado: Estado = { carregado: false, itens: [], categorias: [], compras: [] };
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
    const [itens, categorias, compras] = await Promise.all([
      this.repo.listarItens(),
      this.repo.listarCategorias(),
      this.repo.listarCompras(),
    ]);
    this.definir({ carregado: true, itens, categorias, compras });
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

  /**
   * Finaliza a compra: os itens marcados voltam ao estoque e a compra
   * entra no Histórico, com a nota fiscal se ela for enviada.
   */
  async finalizarCompra(dados: DadosCompra = {}, arquivo?: ArquivoNota): Promise<Compra | null> {
    const agora = this.agora();
    const comprados = this.estado.itens.filter((i) => i.status === 'precisa_comprar' && i.noCarrinho);
    if (comprados.length === 0) return null;
    // Valida tudo antes de mexer em qualquer coisa.
    const nota = arquivo ? criarNota(arquivo, this.gerarId()) : null;
    const compra = criarCompra(comprados, dados, this.gerarId(), agora, nota?.id ?? null);
    const alterados = finalizarCompra(this.estado.itens, agora);

    const porId = new Map(alterados.map((i) => [i.id, i]));
    this.definir({
      itens: this.estado.itens.map((i) => porId.get(i.id) ?? i),
      compras: [...this.estado.compras, compra],
    });
    await this.repo.registrarCompra(compra, alterados, nota);
    return compra;
  }

  private buscarCompra(id: string): Compra {
    const compra = this.estado.compras.find((c) => c.id === id);
    if (!compra) throw new ErroValidacao('Compra não encontrada.');
    return compra;
  }

  private async gravarCompra(compra: Compra, nota: NotaFiscal | null) {
    this.definir({ compras: this.estado.compras.map((c) => (c.id === compra.id ? compra : c)) });
    await this.repo.salvarCompra(compra, nota);
  }

  async editarCompra(id: string, dados: DadosCompra) {
    await this.gravarCompra(editarCompra(this.buscarCompra(id), dados), null);
  }

  /** Anexa (ou troca) a nota fiscal de uma compra. Com null, remove a nota. */
  async anexarNota(id: string, arquivo: ArquivoNota | null) {
    const compra = this.buscarCompra(id);
    const nota = arquivo ? criarNota(arquivo, this.gerarId()) : null;
    await this.gravarCompra({ ...compra, notaId: nota?.id ?? null }, nota);
  }

  async obterNota(compraId: string): Promise<NotaFiscal | undefined> {
    const { notaId } = this.buscarCompra(compraId);
    return notaId ? this.repo.obterNota(notaId) : undefined;
  }

  async excluirCompra(id: string) {
    this.buscarCompra(id);
    this.definir({ compras: this.estado.compras.filter((c) => c.id !== id) });
    await this.repo.excluirCompra(id);
  }

  async novaCategoria(nome: string): Promise<Categoria> {
    const categoria = criarCategoria(this.estado.categorias, nome, this.gerarId());
    this.definir({ categorias: [...this.estado.categorias, categoria] });
    await this.repo.salvarCategoria(categoria);
    return categoria;
  }
}
