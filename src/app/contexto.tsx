import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import type { Estoque } from '../domain/estoque';
import type { Sincronizador } from '../sync/sincronizador';

const Contexto = createContext<Estoque | null>(null);
const ContextoSync = createContext<Sincronizador | null>(null);

export function EstoqueProvider({ estoque, sincronizador, children }: { estoque: Estoque; sincronizador: Sincronizador; children: ReactNode }) {
  useEffect(() => {
    void estoque.carregar();
  }, [estoque]);
  return (
    <Contexto.Provider value={estoque}>
      <ContextoSync.Provider value={sincronizador}>{children}</ContextoSync.Provider>
    </Contexto.Provider>
  );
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

export function useSincronizador(): Sincronizador {
  const s = useContext(ContextoSync);
  if (!s) throw new Error('useSincronizador precisa estar dentro de EstoqueProvider');
  return s;
}

/** Situação da sincronização, atualizada automaticamente. */
export function useEstadoSync() {
  const s = useSincronizador();
  return useSyncExternalStore(s.subscribe, s.getEstado);
}
