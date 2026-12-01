import type { ReactNode } from 'react';
import type { Grupo } from '../../domain/regras';
import type { Item } from '../../domain/tipos';

/** Lista de itens agrupados por categoria. Cada tela decide como desenhar a linha. */
export function GruposPorCategoria({ grupos, linha }: { grupos: Grupo[]; linha: (item: Item) => ReactNode }) {
  return (
    <div className="space-y-4">
      {grupos.map((g) => (
        <section key={g.categoria.id} aria-label={g.categoria.nome}>
          <h3 className="mb-1 px-1 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
            {g.categoria.nome} <span className="font-normal">({g.itens.length})</span>
          </h3>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-700/60 dark:border-slate-700 dark:bg-slate-800">
            {g.itens.map((item) => (
              <li key={item.id}>{linha(item)}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function Vazio({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-600 dark:text-slate-400">
      {children}
    </p>
  );
}

export function BotaoEditar({ item, onEditar }: { item: Item; onEditar: (i: Item) => void }) {
  return (
    <button
      type="button"
      onClick={() => onEditar(item)}
      aria-label={`Editar ${item.nome}`}
      title="Editar"
      className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
    >
      <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
        <path d="M13.6 3.3a2 2 0 0 1 2.8 2.8l-8.5 8.5-3.6.8.8-3.6 8.5-8.5Z" />
      </svg>
    </button>
  );
}
