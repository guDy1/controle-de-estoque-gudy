import { useEffect, useRef, type ReactNode } from 'react';

/** Janela modal usando o <dialog> nativo (Esc fecha e o foco fica preso dentro). */
export function Modal({
  aberto,
  titulo,
  onFechar,
  children,
  largo = false,
}: {
  aberto: boolean;
  titulo: string;
  onFechar: () => void;
  children: ReactNode;
  largo?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);
  return (
    <dialog
      ref={ref}
      onClose={onFechar}
      onClick={(e) => e.target === ref.current && onFechar()}
      aria-label={titulo}
      className={`m-auto ${largo ? 'w-[min(56rem,calc(100vw-2rem))]' : 'w-[min(28rem,calc(100vw-2rem))]'} rounded-2xl bg-white p-0 text-slate-900 shadow-xl dark:bg-slate-800 dark:text-slate-100`}
    >
      {aberto && (
        <div className="p-5">
          <h2 className="mb-4 text-lg font-semibold">{titulo}</h2>
          {children}
        </div>
      )}
    </dialog>
  );
}
