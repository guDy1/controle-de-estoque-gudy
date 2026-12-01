import { useState } from 'react';
import { useEstado, useEstoque } from '../../app/contexto';
import type { PropsSecao } from '../../app/secoes';
import { agruparPorCategoria, contarLista, filtrarPorNome } from '../../domain/regras';
import { botaoPrimario } from '../../shared/ui/estilos';
import { BotaoEditar, GruposPorCategoria, Vazio } from '../../shared/ui/GruposPorCategoria';
import { formatarQuantidade } from '../itens/formatar';
import { FinalizarCompra } from './FinalizarCompra';

/** Itens "Precisa comprar", com checkbox e o botão "Finalizar compra". */
export function TelaCompras({ busca, onEditar, onAviso }: PropsSecao) {
  const { itens, categorias } = useEstado();
  const estoque = useEstoque();
  const lista = itens.filter((i) => i.status === 'precisa_comprar');
  const visiveis = filtrarPorNome(lista, busca);
  const { total, noCarrinho } = contarLista(itens);

  const [finalizando, setFinalizando] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-50 px-3 py-2 dark:bg-emerald-950/40">
        <p className="text-sm text-emerald-900 dark:text-emerald-200" aria-live="polite">
          {total === 0 ? 'Nada para comprar' : `${noCarrinho} de ${total} no carrinho`}
        </p>
        <button type="button" className={botaoPrimario} disabled={noCarrinho === 0} onClick={() => setFinalizando(true)}>
          Finalizar compra
        </button>
      </div>
      <FinalizarCompra aberto={finalizando} onFechar={() => setFinalizando(false)} onAviso={onAviso} />

      {lista.length === 0 ? (
        <Vazio>Tudo em casa! Quando algo acabar, clique em "Acabou" no estoque.</Vazio>
      ) : visiveis.length === 0 ? (
        <Vazio>Nenhum item da lista com "{busca}".</Vazio>
      ) : (
        <GruposPorCategoria
          grupos={agruparPorCategoria(visiveis, categorias)}
          linha={(item) => (
            <div className="flex items-center gap-2 px-3 py-2">
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  className="h-5 w-5 shrink-0 accent-emerald-600"
                  checked={item.noCarrinho}
                  onChange={() => void estoque.alternarCarrinho(item.id)}
                />
                <span className={`truncate ${item.noCarrinho ? 'text-slate-400 line-through' : ''}`}>{item.nome}</span>
              </label>
              <span className="text-sm text-slate-500 tabular-nums dark:text-slate-400">{formatarQuantidade(item.quantidadeCompra, item.unidade)}</span>
              <BotaoEditar item={item} onEditar={onEditar} />
            </div>
          )}
        />
      )}
    </div>
  );
}
