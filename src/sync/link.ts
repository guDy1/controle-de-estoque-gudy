/** Endereço publicado do app: é o que o celular consegue abrir, mesmo quando o PC usa localhost. */
const ENDERECO = 'https://gudy1.github.io/controle-de-estoque-gudy/';
const PREFIXO = '#conectar=';

/** Link do QR code. A chave vai depois do "#", parte que o navegador não envia ao site. */
export const linkParaConectar = (chave: string) => `${ENDERECO}${PREFIXO}${encodeURIComponent(chave)}`;

export function chaveDoLink(hash: string): string | null {
  if (!hash.startsWith(PREFIXO)) return null;
  try {
    return decodeURIComponent(hash.slice(PREFIXO.length)) || null;
  } catch {
    return null;
  }
}
