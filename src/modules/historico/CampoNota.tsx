import { useId, useRef } from 'react';
import { TIPOS_NOTA } from '../../domain/tipos';
import { botaoPerigo, botaoSecundario } from '../../shared/ui/estilos';
import { formatarTamanho } from './formatar';

export interface NotaEscolhida {
  nome: string;
  tamanho: number;
}

/** Botão para escolher a foto ou o PDF da nota fiscal. */
export function CampoNota({
  escolhida,
  onEscolher,
  onRemover,
}: {
  escolhida: NotaEscolhida | null;
  onEscolher: (arquivo: File) => void;
  onRemover: () => void;
}) {
  const id = useId();
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div>
      <span className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Nota fiscal (opcional)</span>
      <input
        ref={ref}
        id={id}
        type="file"
        className="sr-only"
        accept={TIPOS_NOTA.join(',')}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onEscolher(f);
          e.target.value = '';
        }}
      />
      {escolhida ? (
        <div className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600">
          <span aria-hidden="true">📄</span>
          <span className="min-w-0 flex-1 truncate">{escolhida.nome}</span>
          {escolhida.tamanho > 0 && <span className="text-slate-500 dark:text-slate-400">{formatarTamanho(escolhida.tamanho)}</span>}
          <button type="button" className={`${botaoSecundario} px-2 py-1`} onClick={() => ref.current?.click()}>
            Trocar
          </button>
          <button type="button" className={`${botaoPerigo} px-2 py-1`} onClick={onRemover}>
            Remover
          </button>
        </div>
      ) : (
        <label
          htmlFor={id}
          className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 px-3 py-3 text-sm text-slate-600 hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-600 dark:text-slate-300 dark:hover:text-emerald-300"
        >
          <span aria-hidden="true">📎</span> Anexar foto ou PDF da nota
        </label>
      )}
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">JPG, PNG, WEBP ou PDF, até 10 MB.</p>
    </div>
  );
}
