import { useCallback, useRef, useState } from 'react';

/** Mensagem curta que some sozinha depois de alguns segundos. */
export function useAviso(duracao = 3500) {
  const [aviso, setAviso] = useState<{ texto: string; n: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const mostrar = useCallback(
    (texto: string) => {
      clearTimeout(timer.current);
      setAviso((a) => ({ texto, n: (a?.n ?? 0) + 1 }));
      timer.current = setTimeout(() => setAviso(null), duracao);
    },
    [duracao],
  );
  return { aviso, mostrar };
}
