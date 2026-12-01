import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useEstado, useEstoque } from '../../app/contexto';
import { sugerir } from '../../domain/regras';
import { UNIDADES, type Item, type Status, type Unidade } from '../../domain/tipos';
import { botaoPrimario, campo } from '../../shared/ui/estilos';
import { lerQuantidade } from './formatar';
import { SeletorCategoria } from './SeletorCategoria';

/**
 * Barra para adicionar itens. Enter adiciona. Enquanto digita, sugere
 * itens já cadastrados para não criar duplicados.
 */
export function FormularioAdicionar({ onAviso }: { onAviso: (msg: string) => void }) {
  const estoque = useEstoque();
  const { itens } = useEstado();
  const [nome, setNome] = useState('');
  const [categoriaId, setCategoriaId] = useState('alimentos');
  const [quantidade, setQuantidade] = useState('');
  const [unidade, setUnidade] = useState<Unidade>('un');
  const [destino, setDestino] = useState<Status>('em_casa');
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(-1);
  const idLista = useId();
  const timerFechar = useRef<ReturnType<typeof setTimeout>>(undefined);

  const sugestoes = aberto ? sugerir(itens, nome) : [];

  function limpar() {
    setNome('');
    setQuantidade('');
    setAtivo(-1);
    setAberto(false);
  }

  async function adicionar(e?: FormEvent) {
    e?.preventDefault();
    const q = lerQuantidade(quantidade);
    if (Number.isNaN(q)) return onAviso('Quantidade inválida. Use números, como 2 ou 1,5.');
    try {
      const r = await estoque.adicionar({ nome, categoriaId, quantidade: q, unidade, status: destino });
      onAviso(r.mensagem);
      if (r.tipo !== 'existente') limpar();
    } catch (err) {
      onAviso((err as Error).message);
    }
  }

  async function escolher(item: Item) {
    limpar();
    if (destino === 'precisa_comprar' && item.status === 'em_casa') {
      await estoque.acabou(item.id);
      onAviso(`"${item.nome}" foi para a lista de compras.`);
    } else {
      const onde = item.status === 'em_casa' ? 'no estoque' : 'na lista de compras';
      onAviso(`"${item.nome}" já está ${onde}.`);
    }
  }

  function teclas(e: KeyboardEvent<HTMLInputElement>) {
    if (!sugestoes.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setAtivo((a) => (a + 1) % sugestoes.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setAtivo((a) => (a <= 0 ? sugestoes.length - 1 : a - 1));
    } else if (e.key === 'Enter' && ativo >= 0) {
      e.preventDefault();
      void escolher(sugestoes[ativo]);
    } else if (e.key === 'Escape') {
      setAberto(false);
    }
  }

  const opcaoDestino = (valor: Status, rotulo: string) => (
    <button
      type="button"
      aria-pressed={destino === valor}
      onClick={() => setDestino(valor)}
      className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
        destino === valor ? 'bg-white text-emerald-700 shadow-sm dark:bg-slate-700 dark:text-emerald-300' : 'text-slate-600 dark:text-slate-400'
      }`}
    >
      {rotulo}
    </button>
  );

  return (
    <form onSubmit={adicionar} className="flex flex-col gap-2 md:flex-row md:items-center" aria-label="Adicionar item">
      <div className="relative min-w-0 md:flex-1">
        <input
          className={`${campo} w-full`}
          placeholder="Adicionar item (ex.: arroz, detergente…)"
          aria-label="Nome do item"
          role="combobox"
          aria-expanded={sugestoes.length > 0}
          aria-controls={idLista}
          aria-autocomplete="list"
          aria-activedescendant={ativo >= 0 ? `${idLista}-${ativo}` : undefined}
          autoComplete="off"
          maxLength={80}
          value={nome}
          onChange={(e) => {
            setNome(e.target.value);
            setAberto(true);
            setAtivo(-1);
          }}
          onKeyDown={teclas}
          onFocus={() => clearTimeout(timerFechar.current)}
          onBlur={() => {
            timerFechar.current = setTimeout(() => setAberto(false), 150);
          }}
        />
        {sugestoes.length > 0 && (
          <ul
            id={idLista}
            role="listbox"
            className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-600 dark:bg-slate-800"
          >
            <li className="px-3 py-1 text-xs text-slate-500 dark:text-slate-400">Já cadastrados</li>
            {sugestoes.map((s, i) => (
              <li
                key={s.id}
                id={`${idLista}-${i}`}
                role="option"
                aria-selected={i === ativo}
                onMouseDown={(e) => {
                  e.preventDefault();
                  void escolher(s);
                }}
                className={`flex cursor-pointer justify-between px-3 py-2 text-sm ${i === ativo ? 'bg-emerald-50 dark:bg-slate-700' : 'hover:bg-slate-50 dark:hover:bg-slate-700'}`}
              >
                <span>{s.nome}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">{s.status === 'em_casa' ? 'Em casa' : 'Precisa comprar'}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex gap-2">
        <div className="min-w-0 flex-1 md:flex-none">
          <SeletorCategoria valor={categoriaId} onMudar={setCategoriaId} onErro={onAviso} className="w-full min-w-0 md:w-40" />
        </div>
        <input
          className={`${campo} w-20`}
          placeholder="Qtd."
          aria-label="Quantidade (opcional)"
          inputMode="decimal"
          value={quantidade}
          onChange={(e) => setQuantidade(e.target.value)}
        />
        <select aria-label="Unidade" className={`${campo} w-24`} value={unidade} onChange={(e) => setUnidade(e.target.value as Unidade)}>
          {UNIDADES.map((u) => (
            <option key={u}>{u}</option>
          ))}
        </select>
      </div>
      <div className="flex gap-2">
        <div className="flex flex-1 rounded-lg bg-slate-100 p-1 md:flex-none dark:bg-slate-900" role="group" aria-label="Adicionar em">
          {opcaoDestino('em_casa', 'No estoque')}
          {opcaoDestino('precisa_comprar', 'Na lista')}
        </div>
        <button type="submit" className={botaoPrimario} disabled={!nome.trim()}>
          Adicionar
        </button>
      </div>
    </form>
  );
}
