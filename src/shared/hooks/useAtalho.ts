import { useEffect, useRef } from 'react';

/** Atalho de teclado com Ctrl (ou Cmd no Mac). Ex.: useAtalho('f', focarBusca). */
export function useAtalho(tecla: string, acao: () => void) {
  const ref = useRef(acao);
  ref.current = acao;
  useEffect(() => {
    const ouvir = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === tecla) {
        e.preventDefault();
        ref.current();
      }
    };
    window.addEventListener('keydown', ouvir);
    return () => window.removeEventListener('keydown', ouvir);
  }, [tecla]);
}
