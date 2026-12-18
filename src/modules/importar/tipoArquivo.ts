export type TipoArquivo = 'foto' | 'pdf';

const EXTENSOES_FOTO = /\.(jpe?g|png|webp|gif|bmp|heic|heif|tiff?)$/i;

/** Diz se o arquivo é uma foto ou um PDF (pelo tipo ou pela extensão do nome). Outros: null. */
export function tipoDoArquivo(arquivo: { name: string; type: string }): TipoArquivo | null {
  if (arquivo.type === 'application/pdf' || /\.pdf$/i.test(arquivo.name)) return 'pdf';
  if (arquivo.type.startsWith('image/') || EXTENSOES_FOTO.test(arquivo.name)) return 'foto';
  return null;
}
