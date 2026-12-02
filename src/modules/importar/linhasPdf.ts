/** Um pedaço de texto do PDF com a posição na página (x da esquerda, y de baixo para cima). */
export interface PedacoPdf {
  texto: string;
  x: number;
  y: number;
}

/**
 * Monta as linhas de uma página do PDF. O PDF guarda o texto em pedaços soltos
 * com posição; aqui juntamos os pedaços que estão na mesma altura, da esquerda
 * para a direita, e as linhas de cima para baixo.
 */
export function montarLinhas(pedacos: PedacoPdf[], tolerancia = 2): string[] {
  const ordenados = pedacos
    .filter((p) => p.texto.trim())
    .sort((a, b) => b.y - a.y || a.x - b.x);
  const linhas: { y: number; pedacos: PedacoPdf[] }[] = [];
  for (const p of ordenados) {
    const linha = linhas.find((l) => Math.abs(l.y - p.y) <= tolerancia);
    if (linha) linha.pedacos.push(p);
    else linhas.push({ y: p.y, pedacos: [p] });
  }
  return linhas
    .sort((a, b) => b.y - a.y)
    .map((l) =>
      l.pedacos
        .sort((a, b) => a.x - b.x)
        .map((p) => p.texto.trim())
        .join(' ')
        .replace(/\s+/g, ' '),
    );
}
