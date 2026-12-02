import { montarLinhas } from './linhasPdf';
import { lerTextoDaFoto } from './ocr';

/**
 * Lê o texto de uma nota em PDF, no próprio navegador (PDF.js). Nada sai do computador.
 * Se o PDF for só uma imagem (nota escaneada), cada página vira uma foto e passa
 * pelo mesmo leitor das fotos.
 * A biblioteca só é carregada quando você usa a função, para o app abrir rápido.
 */
export async function lerTextoDoPdf(arquivo: Blob, onProgresso: (fracao: number) => void): Promise<string> {
  const pdfjs = await import('pdfjs-dist');
  const { default: urlWorker } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = urlWorker;

  const tarefa = pdfjs.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()) });
  const pdf = await tarefa.promise;
  try {
    const paginas: string[] = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      const pagina = await pdf.getPage(n);
      const conteudo = await pagina.getTextContent();
      const pedacos = conteudo.items.flatMap((i) =>
        'str' in i ? [{ texto: i.str, x: Number(i.transform[4]), y: Number(i.transform[5]) }] : [],
      );
      paginas.push(montarLinhas(pedacos).join('\n'));
      onProgresso(n / pdf.numPages);
    }
    const texto = paginas.join('\n').trim();
    if (texto) return texto;

    // PDF sem texto (escaneado): lê as páginas como fotos.
    const lidas: string[] = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      const foto = await paginaComoFoto(await pdf.getPage(n));
      lidas.push(await lerTextoDaFoto(foto, (f) => onProgresso((n - 1 + f) / pdf.numPages)));
    }
    return lidas.join('\n');
  } finally {
    await tarefa.destroy();
  }
}

async function paginaComoFoto(pagina: import('pdfjs-dist').PDFPageProxy): Promise<Blob> {
  const viewport = pagina.getViewport({ scale: 2.5 });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await pagina.render({ canvas, viewport }).promise;
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Não consegui converter a página do PDF.'))), 'image/png'),
  );
}
