import type { ArquivoNota } from '../../domain/compras';

const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const dataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' });

export const formatarReais = (v: number) => reais.format(v);
export const formatarData = (ms: number) => dataHora.format(ms);

/** Aceita "152,90", "1.234,56", "R$ 10" ou "10.5". Vazio vira null, inválido vira NaN. */
export function lerValor(texto: string): number | null {
  let t = texto.replace(/R\$/i, '').replace(/\s/g, '');
  if (!t) return null;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}

export function valorParaTexto(v: number | null): string {
  return v === null ? '' : v.toFixed(2).replace('.', ',');
}

export function formatarTamanho(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
}

export async function lerArquivo(arquivo: File): Promise<ArquivoNota> {
  return { nomeArquivo: arquivo.name, tipo: arquivo.type, dados: await arquivo.arrayBuffer() };
}
