import { useRef, useState } from 'react';
import { useEstoque } from '../../app/contexto';
import { lerBackup } from '../../domain/backup';
import { ErroValidacao } from '../../domain/regras';
import { Modal } from '../../shared/ui/Modal';
import { botaoPrimario, botaoSecundario } from '../../shared/ui/estilos';

function arquivoDaCopia(conteudo: string): File {
  const hoje = new Date();
  const data = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
  return new File([conteudo], `estoque-da-casa-${data}.json`, { type: 'application/json' });
}

/** Salvar a lista num arquivo e abrir esse arquivo em outro aparelho (ex.: do PC para o celular). */
export function CopiaSeguranca({ aberto, onFechar, onAviso }: { aberto: boolean; onFechar: () => void; onAviso: (msg: string) => void }) {
  const estoque = useEstoque();
  const refArquivo = useRef<HTMLInputElement>(null);
  const [ocupado, setOcupado] = useState(false);

  const gerar = () => arquivoDaCopia(JSON.stringify(estoque.backup(), null, 2));
  const arquivoTeste = typeof File !== 'undefined' ? arquivoDaCopia('{}') : null;
  const podeEnviar = !!arquivoTeste && typeof navigator !== 'undefined' && !!navigator.canShare?.({ files: [arquivoTeste] });

  function baixar() {
    const arquivo = gerar();
    const url = URL.createObjectURL(arquivo);
    const a = document.createElement('a');
    a.href = url;
    a.download = arquivo.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onAviso('Cópia salva na pasta Downloads.');
  }

  async function enviar() {
    try {
      await navigator.share({ files: [gerar()], title: 'Cópia do Estoque da Casa' });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') onAviso('Não consegui enviar. Use "Baixar cópia".');
    }
  }

  async function restaurar(arquivo: File | undefined) {
    if (!arquivo) return;
    setOcupado(true);
    try {
      const n = await estoque.restaurarBackup(lerBackup(await arquivo.text()));
      onAviso(n === 0 ? 'Nada novo: este aparelho já estava em dia com a cópia.' : `Pronto: ${n} ${n === 1 ? 'item atualizado' : 'itens atualizados'}.`);
      onFechar();
    } catch (e) {
      onAviso(e instanceof ErroValidacao ? e.message : 'Não consegui abrir esse arquivo.');
    } finally {
      setOcupado(false);
      if (refArquivo.current) refArquivo.current.value = '';
    }
  }

  return (
    <Modal aberto={aberto} titulo="Cópia de segurança" onFechar={onFechar}>
      <div className="space-y-5 text-sm">
        <p className="text-slate-600 dark:text-slate-300">
          Cada aparelho (computador ou celular) guarda a sua própria lista. Use a cópia para levar a lista de um para o outro, ou para não
          perder nada se limpar o navegador.
        </p>

        <div className="space-y-2">
          <h3 className="font-semibold">1. Neste aparelho: salvar a cópia</h3>
          <div className="flex flex-wrap gap-2">
            {podeEnviar && (
              <button type="button" className={botaoPrimario} onClick={() => void enviar()}>
                📤 Enviar cópia (WhatsApp, e-mail…)
              </button>
            )}
            <button type="button" className={podeEnviar ? botaoSecundario : botaoPrimario} onClick={baixar}>
              💾 Baixar cópia
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Mande o arquivo para você mesmo (WhatsApp, e-mail, Google Drive) e abra no outro aparelho.
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="font-semibold">2. No outro aparelho: abrir a cópia</h3>
          <button type="button" className={botaoSecundario} disabled={ocupado} onClick={() => refArquivo.current?.click()}>
            📂 {ocupado ? 'Abrindo…' : 'Abrir arquivo de cópia'}
          </button>
          <input
            ref={refArquivo}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => void restaurar(e.target.files?.[0])}
          />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Nada é apagado: os itens da cópia se juntam aos deste aparelho. Se o mesmo item estiver nos dois, fica a alteração mais recente.
          </p>
        </div>

        <div className="flex justify-end">
          <button type="button" className={botaoSecundario} onClick={onFechar}>
            Fechar
          </button>
        </div>
      </div>
    </Modal>
  );
}
