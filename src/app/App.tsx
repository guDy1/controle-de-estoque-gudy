import { useRef, useState } from 'react';
import type { Item } from '../domain/tipos';
import { EditarItem } from '../modules/itens/EditarItem';
import { CopiaSeguranca } from '../modules/backup/CopiaSeguranca';
import { ImportarNota } from '../modules/importar/ImportarNota';
import { FormularioAdicionar } from '../modules/itens/FormularioAdicionar';
import { useAtalho } from '../shared/hooks/useAtalho';
import { campo } from '../shared/ui/estilos';
import { useAviso } from '../shared/ui/useAviso';
import { atualizarAgora, procurarAtualizacao, useAtualizacao } from './atualizacao';
import { useEstado } from './contexto';
import { SECOES } from './secoes';
import { useTema } from './tema';

export function App() {
  const estado = useEstado();
  const { tema, alternar } = useTema();
  const { aviso, mostrar } = useAviso();
  const [busca, setBusca] = useState('');
  const [editando, setEditando] = useState<Item | null>(null);
  const [abaAtiva, setAbaAtiva] = useState(SECOES[0].id);
  const [importando, setImportando] = useState(false);
  const [copiando, setCopiando] = useState(false);
  const refBusca = useRef<HTMLInputElement>(null);
  const atualizacao = useAtualizacao();

  async function procurar() {
    if (await procurarAtualizacao()) return;
    const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    mostrar(local ? 'Sem versão nova. No computador, rode o atualizar.bat para baixar a mais nova.' : 'Você já está na versão mais nova.');
  }

  useAtalho('f', () => {
    refBusca.current?.focus();
    refBusca.current?.select();
  });

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-slate-900 dark:text-slate-100">
      <header className="lg:sticky lg:top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-700 dark:bg-slate-900/90">
        <div className="mx-auto max-w-7xl space-y-3 px-4 py-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" className="h-8 w-8" />
            <h1 className="min-w-0 flex-1 basis-0 truncate text-lg font-bold whitespace-nowrap sm:flex-none sm:basis-auto">Estoque da Casa</h1>
            <div className="relative order-last w-full sm:order-none sm:ml-auto sm:max-w-xs">
              <input
                ref={refBusca}
                type="search"
                className={`${campo} w-full pr-14`}
                placeholder="Buscar…"
                aria-label="Buscar item"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                onKeyDown={(e) => e.key === 'Escape' && setBusca('')}
              />
              <kbd className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border border-slate-300 px-1.5 text-xs text-slate-400 md:block dark:border-slate-600">
                Ctrl+F
              </kbd>
            </div>
            <button
              type="button"
              onClick={() => setImportando(true)}
              aria-label="Importar nota fiscal"
              title="Importar itens de uma nota fiscal"
              className="ml-auto shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-100 sm:ml-0 dark:border-slate-600 dark:hover:bg-slate-800"
            >
              🧾 <span className="hidden sm:inline">Importar nota</span><span className="sm:hidden">Nota</span>
            </button>
            <button
              type="button"
              onClick={() => setCopiando(true)}
              aria-label="Cópia de segurança"
              title="Cópia de segurança: levar a lista para outro aparelho"
              className="shrink-0 rounded-lg p-2 text-xl leading-none hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <span aria-hidden="true">💾</span>
            </button>
            <button
              type="button"
              onClick={alternar}
              aria-label={tema === 'escuro' ? 'Usar tema claro' : 'Usar tema escuro'}
              title={tema === 'escuro' ? 'Tema claro' : 'Tema escuro'}
              className="shrink-0 rounded-lg p-2 text-xl leading-none hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <span aria-hidden="true">{tema === 'escuro' ? '☀️' : '🌙'}</span>
            </button>
          </div>
          <FormularioAdicionar onAviso={mostrar} />
        </div>
      </header>

      {/* Abas: só no celular. No computador as seções ficam lado a lado. */}
      <nav className="mx-auto flex max-w-7xl gap-1 px-4 pt-3 lg:hidden" role="tablist" aria-label="Seções">
        {SECOES.map((s) => (
          <button
            key={s.id}
            role="tab"
            aria-selected={abaAtiva === s.id}
            onClick={() => setAbaAtiva(s.id)}
            className={`flex-1 rounded-lg px-2 py-2 text-sm font-medium ${
              abaAtiva === s.id ? 'bg-emerald-600 text-white' : 'bg-white text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {s.tituloCurto ?? s.titulo} {s.contador && <span className="opacity-80">({s.contador(estado)})</span>}
          </button>
        ))}
      </nav>

      {estado.carregado && estado.itens.length === 0 && (
        <aside className="mx-auto mt-3 max-w-7xl px-4">
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
            <p className="font-semibold">A lista está vazia neste endereço ({location.host}).</p>
            <p className="mt-1">
              Cada endereço e cada aparelho guarda a sua própria lista: seus itens <strong>não foram apagados</strong>. Se você já tinha
              itens em outro lugar (por exemplo no computador, em <code>localhost:4173</code>), abra lá, toque em <strong>💾 → Baixar cópia</strong> e
              depois, aqui, em <strong>💾 → Abrir arquivo de cópia</strong>.
            </p>
            <button type="button" onClick={() => setCopiando(true)} className="mt-3 rounded-lg bg-amber-600 px-3 py-2 font-medium text-white hover:bg-amber-700">
              💾 Abrir cópia de segurança
            </button>
          </div>
        </aside>
      )}

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-4 lg:grid-cols-2">
        {!estado.carregado ? (
          <p className="text-sm text-slate-500">Carregando…</p>
        ) : (
          SECOES.map(({ id, titulo, Componente, contador }) => (
            <section key={id} aria-labelledby={`titulo-${id}`} className={`min-w-0 ${abaAtiva === id ? '' : 'hidden lg:block'}`}>
              <h2 id={`titulo-${id}`} className="mb-3 hidden text-xl font-semibold lg:block">
                {titulo}
                {contador && (
                  <span className="ml-2 rounded-full bg-slate-200 px-2 py-0.5 text-sm font-medium text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                    {contador(estado)}
                  </span>
                )}
              </h2>
              <Componente busca={busca} onEditar={setEditando} onAviso={mostrar} />
            </section>
          ))
        )}
      </main>

      <ImportarNota aberto={importando} onFechar={() => setImportando(false)} onAviso={mostrar} />
      <CopiaSeguranca aberto={copiando} onFechar={() => setCopiando(false)} onAviso={mostrar} />
      <footer className="mx-auto max-w-7xl px-4 pt-2 pb-20 text-center text-xs text-slate-400 dark:text-slate-500">
        Estoque da Casa · versão {__VERSAO__} ·{' '}
        <button
          type="button"
          onClick={() => void procurar()}
          disabled={atualizacao === 'procurando'}
          className="underline hover:text-emerald-600 disabled:no-underline"
        >
          {atualizacao === 'procurando' ? 'Procurando…' : 'Procurar atualização'}
        </button>
      </footer>

      {atualizacao === 'disponivel' && (
        <div role="status" className="fixed inset-x-0 bottom-16 z-40 flex justify-center px-4">
          <div className="flex flex-wrap items-center justify-center gap-3 rounded-xl bg-emerald-600 px-4 py-3 text-sm text-white shadow-lg">
            <span>✨ Versão nova disponível.</span>
            <button
              type="button"
              onClick={() => void atualizarAgora()}
              className="rounded-lg bg-white px-3 py-1.5 font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              Atualizar agora
            </button>
          </div>
        </div>
      )}

      <EditarItem item={editando} onFechar={() => setEditando(null)} onAviso={mostrar} />

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
        {aviso && (
          <p key={aviso.n} className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white shadow-lg dark:bg-slate-100 dark:text-slate-900">
            {aviso.texto}
          </p>
        )}
      </div>
    </div>
  );
}
