import { useCallback, useState } from 'react';

type Tema = 'claro' | 'escuro';

function temaAtual(): Tema {
  return document.documentElement.classList.contains('dark') ? 'escuro' : 'claro';
}

export function useTema() {
  const [tema, setTema] = useState<Tema>(temaAtual);
  const alternar = useCallback(() => {
    const novo: Tema = temaAtual() === 'escuro' ? 'claro' : 'escuro';
    document.documentElement.classList.toggle('dark', novo === 'escuro');
    try {
      localStorage.setItem('tema', novo);
    } catch {
      /* sem localStorage: o tema só não fica salvo */
    }
    setTema(novo);
  }, []);
  return { tema, alternar };
}
