import { useEffect, useState } from 'react';
import type { NotaFiscal } from '../../domain/tipos';
import { tipoNotaValido } from '../../domain/compras';
import { Modal } from '../../shared/ui/Modal';
import { botaoSecundario } from '../../shared/ui/estilos';

/** Mostra a foto ou o PDF da nota dentro do app, com opção de baixar. */
export function VerNota({ nota, onFechar }: { nota: NotaFiscal | null; onFechar: () => void }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    // Só tipos da lista segura chegam aqui; mesmo assim, confere de novo antes de exibir.
    if (!nota || !tipoNotaValido(nota.tipo)) return setUrl(null);
    const u = URL.createObjectURL(new Blob([nota.dados], { type: nota.tipo }));
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [nota]);

  const pdf = nota?.tipo === 'application/pdf';

  return (
    <Modal aberto={nota !== null} titulo="Nota fiscal" onFechar={onFechar} largo>
      {nota && url && (
        <div className="space-y-3">
          {pdf ? (
            <iframe src={url} title={nota.nomeArquivo} className="h-[70vh] w-full rounded-lg border border-slate-200 dark:border-slate-700" />
          ) : (
            <img src={url} alt={`Nota fiscal: ${nota.nomeArquivo}`} className="mx-auto max-h-[70vh] rounded-lg object-contain" />
          )}
          <div className="flex justify-end gap-2">
            <a href={url} download={nota.nomeArquivo} className={botaoSecundario}>
              Baixar
            </a>
            <button type="button" className={botaoSecundario} onClick={onFechar}>
              Fechar
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
