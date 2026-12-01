import { ErroValidacao, limparNome, normalizarNome } from './regras';
import { TAMANHO_MAXIMO_NOTA, TIPOS_NOTA, type Compra, type Item, type ItemComprado, type NotaFiscal, type TipoNota } from './tipos';

/** Regras puras do Histórico de compras e das notas fiscais. */

export interface DadosCompra {
  mercado?: string;
  valorTotal?: number | null;
}

export interface ArquivoNota {
  nomeArquivo: string;
  tipo: string;
  dados: ArrayBuffer;
}

export function validarValor(valor: number | null | undefined): number | null {
  if (valor === null || valor === undefined) return null;
  if (!Number.isFinite(valor) || valor < 0) throw new ErroValidacao('Valor inválido. Use números, como 152,90.');
  return Math.round(valor * 100) / 100;
}

/** Cópia do item da lista como ele foi comprado. */
export function paraItemComprado(i: Item): ItemComprado {
  return { itemId: i.id, nome: i.nome, categoriaId: i.categoriaId, quantidade: i.quantidadeCompra, unidade: i.unidade };
}

/** Cria o registro da compra com uma cópia dos itens comprados. */
export function criarCompra(
  comprados: ItemComprado[],
  dados: DadosCompra,
  id: string,
  agora: number,
  notaId: string | null = null,
): Compra {
  return {
    id,
    data: agora,
    mercado: limparNome(dados.mercado ?? '').slice(0, 60),
    valorTotal: validarValor(dados.valorTotal),
    itens: [...comprados].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    notaId,
  };
}

export function editarCompra(compra: Compra, dados: DadosCompra): Compra {
  return {
    ...compra,
    mercado: dados.mercado === undefined ? compra.mercado : limparNome(dados.mercado).slice(0, 60),
    valorTotal: dados.valorTotal === undefined ? compra.valorTotal : validarValor(dados.valorTotal),
  };
}

export function tipoNotaValido(tipo: string): tipo is TipoNota {
  return (TIPOS_NOTA as readonly string[]).includes(tipo);
}

/** Confere o arquivo e monta a nota. Lança erro com mensagem amigável se não servir. */
export function criarNota(arquivo: ArquivoNota, id: string): NotaFiscal {
  if (!tipoNotaValido(arquivo.tipo)) {
    throw new ErroValidacao('Formato não aceito. Envie uma foto (JPG, PNG, WEBP) ou um PDF.');
  }
  if (arquivo.dados.byteLength === 0) throw new ErroValidacao('O arquivo está vazio.');
  if (arquivo.dados.byteLength > TAMANHO_MAXIMO_NOTA) {
    throw new ErroValidacao('Arquivo grande demais. O limite é 10 MB.');
  }
  return {
    id,
    nomeArquivo: limparNome(arquivo.nomeArquivo).slice(0, 120) || 'nota',
    tipo: arquivo.tipo,
    tamanho: arquivo.dados.byteLength,
    dados: arquivo.dados,
  };
}

/** Busca no histórico pelo mercado ou pelo nome de um item comprado. */
export function filtrarCompras(compras: Compra[], busca: string): Compra[] {
  const alvo = normalizarNome(busca);
  if (!alvo) return compras;
  return compras.filter(
    (c) => normalizarNome(c.mercado).includes(alvo) || c.itens.some((i) => normalizarNome(i.nome).includes(alvo)),
  );
}

/** Mais recentes primeiro. */
export function ordenarCompras(compras: Compra[]): Compra[] {
  return [...compras].sort((a, b) => b.data - a.data);
}
