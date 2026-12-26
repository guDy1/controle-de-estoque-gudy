import { useState, type FormEvent, type ReactNode } from 'react';
import { useEstadoSync, useSincronizador } from '../../app/contexto';
import { ErroValidacao } from '../../domain/regras';
import { Modal } from '../../shared/ui/Modal';
import { botaoPerigo, botaoPrimario, botaoSecundario, campo } from '../../shared/ui/estilos';
import { LINK_CRIAR_CHAVE, LINK_CRIAR_REPO, REPO_DADOS } from '../../sync/github';
import { linkParaConectar } from '../../sync/link';
import type { EstadoSync } from '../../sync/sincronizador';
import { QrCode } from './QrCode';

const hora = (ms: number) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export function textoSituacao(e: EstadoSync): string {
  switch (e.situacao) {
    case 'desligada':
      return 'Sincronização desligada';
    case 'sincronizando':
      return 'Sincronizando…';
    case 'em_dia':
      return `Sincronizado às ${hora(e.ultimaVez!)}`;
    case 'aguardando':
      return 'Sem conexão: sincroniza sozinho quando voltar';
    case 'erro':
      return 'A sincronização precisa de atenção';
  }
}

interface Props {
  aberto: boolean;
  onFechar: () => void;
  onAviso: (msg: string) => void;
  /** Chave que veio do QR code, esperando a pessoa confirmar. */
  chaveRecebida: string | null;
}

export function Sincronizar({ aberto, onFechar, onAviso, chaveRecebida }: Props) {
  const sync = useSincronizador();
  const estado = useEstadoSync();
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);

  function fechar() {
    setErro('');
    onFechar();
  }

  async function ligar(chave: string) {
    setErro('');
    setOcupado(true);
    try {
      await sync.ligar(chave);
      onAviso('Pronto! Este aparelho está sincronizando.');
      return true;
    } catch (e) {
      setErro(e instanceof ErroValidacao ? e.message : 'Não consegui falar com o GitHub. Confira a internet e tente de novo.');
      return false;
    } finally {
      setOcupado(false);
    }
  }

  return (
    <Modal aberto={aberto} titulo="Sincronizar PC e celular" onFechar={fechar}>
      <div className="space-y-5 text-sm">
        {chaveRecebida ? (
          <>
            <p>
              Este aparelho vai usar a mesma lista do aparelho que mostrou o QR code. Os itens dos dois se juntam e <strong>nada é apagado</strong>.
            </p>
            <p className="text-slate-600 dark:text-slate-300">Só continue se o QR code veio do seu próprio app.</p>
            <button
              type="button"
              className={`${botaoPrimario} w-full`}
              disabled={ocupado}
              onClick={() => void ligar(chaveRecebida).then((ok) => ok && fechar())}
            >
              {ocupado ? 'Ligando…' : 'Ligar este aparelho'}
            </button>
          </>
        ) : estado.situacao === 'desligada' ? (
          <Configurar ocupado={ocupado} onLigar={ligar} />
        ) : (
          <Ligado estado={estado} onAviso={onAviso} />
        )}

        {erro && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800 dark:bg-red-950 dark:text-red-200">
            {erro}
          </p>
        )}

        <div className="flex justify-end">
          <button type="button" className={botaoSecundario} onClick={fechar}>
            {chaveRecebida ? 'Cancelar' : 'Fechar'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function Configurar({ ocupado, onLigar }: { ocupado: boolean; onLigar: (chave: string) => Promise<boolean> }) {
  const [chave, setChave] = useState('');

  function enviar(e: FormEvent) {
    e.preventDefault();
    void onLigar(chave);
  }

  return (
    <>
      <p className="text-slate-600 dark:text-slate-300">
        A lista fica num espaço <strong>privado</strong> da sua conta do GitHub, e o PC e o celular usam a mesma. Faça estes passos uma vez só, no
        computador. Depois o celular entra com um QR code.
      </p>
      <Passo titulo="1. Crie o espaço da lista">
        <p>
          Entre na sua conta, confira que está marcado <strong>Private</strong> e clique em <strong>Create repository</strong>.
        </p>
        <a className={botaoSecundario} href={LINK_CRIAR_REPO} target="_blank" rel="noreferrer">
          Abrir o GitHub ↗
        </a>
      </Passo>
      <Passo titulo="2. Crie a chave">
        <p>
          Em <strong>Repository access</strong>, marque <strong>Only select repositories</strong> e escolha <strong>{REPO_DADOS}</strong>. No fim da
          página, clique em <strong>Generate token</strong> e copie o código que aparece.
        </p>
        <a className={botaoSecundario} href={LINK_CRIAR_CHAVE} target="_blank" rel="noreferrer">
          Criar a chave ↗
        </a>
      </Passo>
      <Passo titulo="3. Cole a chave aqui">
        <form className="flex gap-2" onSubmit={enviar}>
          <input
            type="password"
            autoComplete="off"
            className={`${campo} min-w-0 flex-1`}
            placeholder="github_pat_…"
            aria-label="Chave do GitHub"
            value={chave}
            onChange={(e) => setChave(e.target.value)}
          />
          <button type="submit" className={botaoPrimario} disabled={ocupado || !chave.trim()}>
            {ocupado ? 'Ligando…' : 'Ligar'}
          </button>
        </form>
        <p className="text-xs text-slate-500 dark:text-slate-400">A chave fica guardada só neste aparelho. Não mande para ninguém.</p>
      </Passo>
    </>
  );
}

function Passo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <h3 className="font-semibold">{titulo}</h3>
      {children}
    </div>
  );
}

function Ligado({ estado, onAviso }: { estado: EstadoSync; onAviso: (msg: string) => void }) {
  const sync = useSincronizador();
  const [mostrarQr, setMostrarQr] = useState(false);
  const chave = sync.getChave();

  async function copiar() {
    try {
      await navigator.clipboard.writeText(chave!);
      onAviso('Chave copiada.');
    } catch {
      onAviso('Não consegui copiar a chave.');
    }
  }

  return (
    <>
      <div className="space-y-1">
        <p className="font-semibold">{textoSituacao(estado)}</p>
        {estado.mensagem && <p className="text-red-700 dark:text-red-300">{estado.mensagem}</p>}
        <p className="text-slate-600 dark:text-slate-300">
          O que você muda aqui aparece no outro aparelho em até uns 30 segundos, com o app aberto e internet. Sem internet, o app funciona normal e
          sincroniza depois.
        </p>
      </div>

      <div className="space-y-2">
        <h3 className="font-semibold">Ligar outro aparelho</h3>
        {mostrarQr && chave ? (
          <>
            <p>Aponte a câmera do celular para o código e abra o link no Chrome.</p>
            <QrCode texto={linkParaConectar(chave)} titulo="QR code para ligar o celular" />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Quem ler este código consegue ver e mudar a sua lista. Não tire foto nem compartilhe. Para ligar outro navegador no computador, copie a
              chave e cole no passo 3 de lá.
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={botaoSecundario} onClick={() => void copiar()}>
                Copiar chave
              </button>
              <button type="button" className={botaoSecundario} onClick={() => setMostrarQr(false)}>
                Esconder código
              </button>
            </div>
          </>
        ) : (
          <button type="button" className={botaoPrimario} onClick={() => setMostrarQr(true)}>
            📱 Mostrar QR code
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" className={botaoSecundario} onClick={() => void sync.sincronizar()}>
          Sincronizar agora
        </button>
        <button
          type="button"
          className={botaoPerigo}
          onClick={() => {
            sync.desligar();
            onAviso('Sincronização desligada. Seus itens continuam aqui.');
          }}
        >
          Desligar neste aparelho
        </button>
      </div>
    </>
  );
}
