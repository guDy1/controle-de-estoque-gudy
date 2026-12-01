import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import type { Estoque } from '../domain/estoque';

const Contexto = createContext<Estoque | null>(null);

export function EstoqueProvider({ estoque, children }: { estoque: Estoque; children: ReactNode }) {
  useEffect(() => {
    void estoque.carregar();
  }, [estoque]);
  return <Contexto.Provider value={estoque}>{children}</Contexto.Provider>;
}

/** Ações (adicionar, acabou, finalizar compra...). */
export function useEstoque(): Estoque {
  const e = useContext(Contexto);
  if (!e) throw new Error('useEstoque precisa estar dentro de EstoqueProvider');
  return e;
}

/** Estado atual (itens e categorias), atualizado automaticamente. */
export function useEstado() {
  const e = useEstoque();
  return useSyncExternalStore(e.subscribe, e.getEstado);
}
