import type { Unidade } from '../../domain/tipos';

const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });

export function formatarQuantidade(q: number | null, unidade: Unidade): string {
  if (q === null) return '';
  return `${numero.format(q)} ${unidade}`;
}

/** Aceita "1,5" ou "1.5". Campo vazio vira null. */
export function lerQuantidade(texto: string): number | null {
  const t = texto.trim().replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}

export function quantidadeParaTexto(q: number | null): string {
  return q === null ? '' : String(q).replace('.', ',');
}
