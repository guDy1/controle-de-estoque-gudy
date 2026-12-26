import type { Estoque } from '../domain/estoque';
import { ErroValidacao } from '../domain/regras';
import { escreverDocumento, lerDocumento, saoIguais } from '../domain/sincronia';
import { conectar, ErroConflito, NuvemGitHub, type Conexao, type Nuvem } from './github';

export interface EstadoSync {
  /** "aguardando" = sem internet ou GitHub fora do ar; tenta de novo sozinho. */
  situacao: 'desligada' | 'sincronizando' | 'em_dia' | 'aguardando' | 'erro';
  dono: string | null;
  ultimaVez: number | null;
  mensagem: string | null;
}

export interface Cofre {
  ler(): Conexao | null;
  guardar(c: Conexao | null): void;
}

const CHAVE_LOCAL = 'sincronizacao';

/** A chave fica só neste navegador. Nunca vai para o código nem para a cópia de segurança. */
export const cofreLocal: Cofre = {
  ler() {
    try {
      const c = JSON.parse(localStorage.getItem(CHAVE_LOCAL) ?? 'null') as Conexao | null;
      return c?.chave && c.dono ? c : null;
    } catch {
      return null;
    }
  },
  guardar(c) {
    if (c) localStorage.setItem(CHAVE_LOCAL, JSON.stringify(c));
    else localStorage.removeItem(CHAVE_LOCAL);
  },
};

const ESPERA_ALTERACAO = 1_500;
const INTERVALO = 20_000;
const TENTATIVAS = 5;

const DESLIGADA: EstadoSync = { situacao: 'desligada', dono: null, ultimaVez: null, mensagem: null };

/** Mantém a lista deste aparelho igual à da nuvem. */
export class Sincronizador {
  private estado: EstadoSync = DESLIGADA;
  private ouvintes = new Set<() => void>();
  private conexao: Conexao | null = null;
  private nuvem: Nuvem | null = null;
  private rodando: Promise<void> | null = null;
  private repetir = false;
  private aplicando = false;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private estoque: Estoque,
    private cofre: Cofre = cofreLocal,
    private criarNuvem: (c: Conexao) => Nuvem = (c) => new NuvemGitHub(c),
    private pausa = 700,
  ) {}

  subscribe = (fn: () => void) => {
    this.ouvintes.add(fn);
    return () => this.ouvintes.delete(fn);
  };
  getEstado = () => this.estado;
  /** Para mostrar o QR code que liga outro aparelho. */
  getChave = () => this.conexao?.chave ?? null;

  private definir(parcial: Partial<EstadoSync>) {
    this.estado = { ...this.estado, ...parcial };
    this.ouvintes.forEach((fn) => fn());
  }

  /** Liga os gatilhos do navegador: alteração na lista, voltar ao app, internet de volta e a cada 20 s. */
  iniciar() {
    this.usar(this.cofre.ler());
    this.estoque.subscribe(() => {
      if (this.aplicando || !this.nuvem) return;
      clearTimeout(this.timer);
      this.timer = setTimeout(() => void this.sincronizar(), ESPERA_ALTERACAO);
    });
    // Ao sair do app também sincroniza, para a última alteração não ficar esperando.
    document.addEventListener('visibilitychange', () => void this.sincronizar());
    window.addEventListener('focus', () => void this.sincronizar());
    window.addEventListener('online', () => void this.sincronizar());
    // Outra janela do app ligou ou desligou a sincronização.
    window.addEventListener('storage', (e) => {
      if (e.key === CHAVE_LOCAL) this.usar(this.cofre.ler());
    });
    setInterval(() => {
      // Com erro (ex.: chave recusada) não insiste sozinho; tenta ao voltar ao app ou mudar um item.
      if (document.visibilityState === 'visible' && this.estado.situacao !== 'erro') void this.sincronizar();
    }, INTERVALO);
  }

  private usar(c: Conexao | null) {
    this.conexao = c;
    this.nuvem = c ? this.criarNuvem(c) : null;
    this.definir(c ? { ...DESLIGADA, situacao: 'sincronizando', dono: c.dono } : DESLIGADA);
    if (c) void this.sincronizar();
  }

  /** Confere a chave e liga a sincronização neste aparelho. */
  async ligar(chave: string): Promise<void> {
    const c = await conectar(chave);
    this.cofre.guardar(c);
    this.usar(c);
    await this.rodando;
  }

  /** Os itens continuam neste aparelho e na nuvem. */
  desligar() {
    clearTimeout(this.timer);
    this.cofre.guardar(null);
    this.usar(null);
  }

  sincronizar(): Promise<void> {
    if (!this.nuvem || !this.estoque.getEstado().carregado) return Promise.resolve();
    if (this.rodando) {
      this.repetir = true;
      return this.rodando;
    }
    this.rodando = this.rodar().finally(() => {
      this.rodando = null;
    });
    return this.rodando;
  }

  private async rodar() {
    do {
      this.repetir = false;
      const nuvem = this.nuvem;
      if (!nuvem) return;
      try {
        await this.umaVez(nuvem);
        if (nuvem === this.nuvem) this.definir({ situacao: 'em_dia', ultimaVez: Date.now(), mensagem: null });
      } catch (e) {
        if (nuvem !== this.nuvem) continue;
        if (e instanceof ErroValidacao) this.definir({ situacao: 'erro', mensagem: e.message });
        else this.definir({ situacao: 'aguardando', mensagem: null });
      }
    } while (this.repetir);
  }

  private async umaVez(nuvem: Nuvem) {
    for (let i = 0; i < TENTATIVAS; i++) {
      const { texto, sha } = await nuvem.ler();
      // Desligou (ou trocou de conta) enquanto lia: não mexe na lista.
      if (nuvem !== this.nuvem) return;
      const remoto = texto === null ? null : lerDocumento(texto);
      this.aplicando = true;
      const gravacao = this.estoque.sincronizarCom(remoto);
      this.aplicando = false;
      const final = await gravacao;
      if (remoto && saoIguais(remoto, final)) return;
      try {
        await nuvem.gravar(escreverDocumento(final, Date.now()), sha);
        return;
      } catch (e) {
        if (!(e instanceof ErroConflito)) throw e;
        await new Promise((r) => setTimeout(r, this.pausa * (i + 1)));
      }
    }
    throw new Error('Muitos conflitos seguidos');
  }
}
