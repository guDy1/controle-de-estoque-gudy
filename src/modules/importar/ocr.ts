/**
 * Lê o texto de uma foto da nota, no próprio navegador (Tesseract.js).
 * Nada sai do computador: o leitor e o idioma português ficam em
 * public/tesseract (copiados pelo vite.config.ts) e funcionam offline.
 * A biblioteca só é carregada quando você usa a função, para o app abrir rápido.
 */
export async function lerTextoDaFoto(foto: Blob, onProgresso: (fracao: number) => void): Promise<string> {
  const { createWorker } = await import('tesseract.js');
  const base = `${import.meta.env.BASE_URL}tesseract/`;
  const worker = await createWorker('por', 1, {
    workerPath: `${base}worker.min.js`,
    corePath: base,
    langPath: base,
    workerBlobURL: false,
    logger: (m) => {
      if (m.status === 'recognizing text') onProgresso(m.progress);
    },
  });
  try {
    const { data } = await worker.recognize(foto);
    return data.text;
  } finally {
    await worker.terminate();
  }
}
