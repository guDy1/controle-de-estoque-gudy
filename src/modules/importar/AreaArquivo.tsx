import { useState, type DragEvent } from 'react';
import { tipoDoArquivo, type TipoArquivo } from './tipoArquivo';

/**
 * Caixa para escolher um arquivo clicando ou arrastando e soltando.
 * Aceita foto ou PDF em qualquer aba: avisa qual tipo chegou para a tela trocar de aba.
 */
export function AreaArquivo({
  accept,
  rotulo,
  texto,
  onArquivo,
  onInvalido,
}: {
  accept: string;
  rotulo: string;
  texto: string;
  onArquivo: (arquivo: File, tipo: TipoArquivo) => void;
  onInvalido: () => void;
}) {
  const [arrastando, setArrastando] = useState(false);

  function soltar(e: DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setArrastando(false);
    const arquivo = e.dataTransfer.files?.[0];
    if (!arquivo) return;
    const tipo = tipoDoArquivo(arquivo);
    if (tipo) onArquivo(arquivo, tipo);
    else onInvalido();
  }

  return (
    <label
      onDragEnter={(e) => {
        e.preventDefault();
        setArrastando(true);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        if (!arrastando) setArrastando(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setArrastando(false);
      }}
      onDrop={soltar}
      className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed px-3 py-6 text-center text-sm hover:border-emerald-500 ${
        arrastando
          ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
          : 'border-slate-300 text-slate-600 dark:border-slate-600 dark:text-slate-300'
      }`}
    >
      <input
        type="file"
        accept={accept}
        className="sr-only"
        aria-label={rotulo}
        onChange={(e) => {
          const arquivo = e.target.files?.[0];
          if (!arquivo) return;
          const tipo = tipoDoArquivo(arquivo);
          if (tipo) onArquivo(arquivo, tipo);
          else onInvalido();
        }}
      />
      {arrastando ? '⬇️ Solte o arquivo aqui' : texto}
    </label>
  );
}
