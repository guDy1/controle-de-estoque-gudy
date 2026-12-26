import { ErroValidacao } from '../domain/regras';

/**
 * Guarda a lista num arquivo de um repositório PRIVADO do próprio usuário no GitHub.
 * O histórico de commits desse repositório serve também como cópia de segurança.
 */
export const REPO_DADOS = 'estoque-da-casa-dados';
const ARQUIVO = 'estoque.json';
const API = 'https://api.github.com';

export const LINK_CRIAR_REPO = `https://github.com/new?${new URLSearchParams({
  name: REPO_DADOS,
  description: 'Lista do app Estoque da Casa (não apagar)',
  visibility: 'private',
})}`;

export const LINK_CRIAR_CHAVE = `https://github.com/settings/personal-access-tokens/new?${new URLSearchParams({
  name: 'Estoque da Casa',
  description: 'Sincroniza a lista entre PC e celular',
  expires_in: 'none',
  contents: 'write',
})}`;

export interface Conexao {
  chave: string;
  dono: string;
}

/** Problema que a pessoa precisa resolver (chave errada, repositório público...). */
export class ErroConexao extends ErroValidacao {}
/** Outro aparelho gravou no mesmo instante: é só ler de novo e repetir. */
export class ErroConflito extends Error {}

export interface Leitura {
  /** null = o arquivo ainda não existe. */
  texto: string | null;
  sha: string | null;
}

export interface Nuvem {
  ler(): Promise<Leitura>;
  /** Grava só se a nuvem ainda estiver na versão `sha`. Devolve a versão nova. */
  gravar(texto: string, sha: string | null): Promise<string>;
}

function paraBase64(texto: string): string {
  let binario = '';
  for (const b of new TextEncoder().encode(texto)) binario += String.fromCharCode(b);
  return btoa(binario);
}

function deBase64(b64: string): string {
  return new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
}

async function pedir(chave: string, caminho: string, opcoes: { method?: string; body?: string; etag?: string } = {}): Promise<Response> {
  const headers: Record<string, string> = { Authorization: `Bearer ${chave}`, Accept: 'application/vnd.github+json' };
  if (opcoes.body) headers['Content-Type'] = 'application/json';
  if (opcoes.etag) headers['If-None-Match'] = opcoes.etag;
  const r = await fetch(API + caminho, {
    method: opcoes.method,
    body: opcoes.body,
    headers,
    cache: 'no-store',
    signal: AbortSignal.timeout(20_000),
  });
  if (r.status === 401) throw new ErroConexao('O GitHub não aceitou a chave. Ela pode ter sido apagada ou copiada pela metade. Crie outra e conecte de novo.');
  return r;
}

/** Confere a chave e o repositório antes de ligar a sincronização. */
export async function conectar(chaveDigitada: string): Promise<Conexao> {
  const chave = chaveDigitada.trim();
  if (!/^(github_pat_|ghp_)\w+$/.test(chave)) throw new ErroConexao('Essa chave não parece certa. Ela começa com "github_pat_".');
  const eu = await pedir(chave, '/user');
  if (!eu.ok) throw new Error(`GitHub respondeu ${eu.status}`);
  const { login: dono } = (await eu.json()) as { login: string };

  const r = await pedir(chave, `/repos/${dono}/${REPO_DADOS}`);
  if (r.status === 404 || r.status === 403) {
    throw new ErroConexao(`A chave não alcança o repositório "${REPO_DADOS}". Confira se ele foi criado (passo 1) e escolhido na chave (passo 2).`);
  }
  if (!r.ok) throw new Error(`GitHub respondeu ${r.status}`);
  const repo = (await r.json()) as { private: boolean };
  if (!repo.private) throw new ErroConexao(`O repositório "${REPO_DADOS}" está público. Mude para privado no GitHub, para ninguém ver a sua lista.`);
  return { chave, dono };
}

export class NuvemGitHub implements Nuvem {
  private ultima: { etag: string; leitura: Leitura } | null = null;
  private caminho: string;

  constructor(private conexao: Conexao) {
    this.caminho = `/repos/${encodeURIComponent(conexao.dono)}/${REPO_DADOS}/contents/${ARQUIVO}`;
  }

  async ler(): Promise<Leitura> {
    const r = await pedir(this.conexao.chave, this.caminho, { etag: this.ultima?.etag });
    if (r.status === 304 && this.ultima) return this.ultima.leitura;
    if (r.status === 404) {
      // Arquivo ainda não criado ou repositório sumiu? conectar() diferencia e explica.
      await conectar(this.conexao.chave);
      return { texto: null, sha: null };
    }
    if (!r.ok) throw new Error(`GitHub respondeu ${r.status}`);
    const { content, sha } = (await r.json()) as { content: string; sha: string };
    const leitura = { texto: deBase64(content), sha };
    const etag = r.headers.get('ETag');
    this.ultima = etag ? { etag, leitura } : null;
    return leitura;
  }

  async gravar(texto: string, sha: string | null): Promise<string> {
    const r = await pedir(this.conexao.chave, this.caminho, {
      method: 'PUT',
      body: JSON.stringify({ message: 'Atualiza a lista', content: paraBase64(texto), ...(sha ? { sha } : {}) }),
    });
    if (r.status === 409 || r.status === 422) throw new ErroConflito();
    if (r.status === 404 || (r.status === 403 && r.headers.get('X-RateLimit-Remaining') !== '0' && !r.headers.has('Retry-After'))) {
      throw new ErroConexao('A chave não tem permissão para gravar. Crie outra com "Contents: Read and write" e conecte de novo.');
    }
    if (!r.ok) throw new Error(`GitHub respondeu ${r.status}`);
    this.ultima = null;
    return ((await r.json()) as { content: { sha: string } }).content.sha;
  }
}
