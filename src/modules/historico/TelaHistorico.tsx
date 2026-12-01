import { useState } from 'react';
import { useEstado, useEstoque } from '../../app/contexto';
import type { PropsSecao } from '../../app/secoes';
import { filtrarCompras, ordenarCompras } from '../../domain/compras';
import type { Compra, NotaFiscal } from '../../domain/tipos';
import { botaoPerigo, botaoSecundario } from '../../shared/ui/estilos';
import { Vazio } from '../../shared/ui/GruposPorCategoria';
import { Modal } from '../../shared/ui/Modal';
import { formatarQuantidade } from '../itens/formatar';
import { formatarData, formatarReais } from './formatar';
import { FormularioCompra } from './FormularioCompra';
import { VerNota } from './VerNota';

/** Compras finalizadas, das mais recentes para as mais antigas, com a nota fiscal. */
export function TelaHistorico({ busca, onAviso }: PropsSecao) {
  const { compras } = useEstado();
  const estoque = useEstoque();
  const [editando, setEditando] = useState<Compra | null>(null);
  const [nota, setNota] = useState<NotaFiscal | null>(null);
  const [excluindo, setExcluindo] = useState<string | null>(null);

  const visiveis = ordenarCompras(filtrarCompras(compras, busca));

  async function verNota(c: Compra) {
    const n = await estoque.obterNota(c.id);
    if (n) setNota(n);
    else onAviso('Não encontrei a nota desta compra.');
  }

  if (compras.length === 0) {
    return <Vazio>Nenhuma compra ainda. Ao clicar em "Finalizar compra", ela aparece aqui.</Vazio>;
  }

  return (
    <>
      {visiveis.length === 0 ? (
        <Vazio>Nenhuma compra com "{busca}".</Vazio>
      ) : (
        <ul className="space-y-3">
          {visiveis.map((c) => (
            <li key={c.id} className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{c.mercado || 'Compra'}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{formatarData(c.data)}</p>
                </div>
                {c.valorTotal !== null && <p className="font-semibold tabular-nums">{formatarReais(c.valorTotal)}</p>}
              </div>

              <details className="mt-2 text-sm">
                <summary className="cursor-pointer text-slate-600 select-none dark:text-slate-300">
                  {c.itens.length === 1 ? '1 item' : `${c.itens.length} itens`}
                </summary>
                <ul className="mt-1 space-y-0.5 pl-4">
                  {c.itens.map((i) => (
                    <li key={i.itemId} className="flex justify-between gap-2">
                      <span className="truncate">{i.nome}</span>
                      <span className="text-slate-500 tabular-nums dark:text-slate-400">{formatarQuantidade(i.quantidade, i.unidade)}</span>
                    </li>
                  ))}
                </ul>
              </details>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {c.notaId ? (
                  <button type="button" className={`${botaoSecundario} px-2 py-1`} onClick={() => void verNota(c)}>
                    📄 Ver nota
                  </button>
                ) : (
                  <button type="button" className={`${botaoSecundario} px-2 py-1`} onClick={() => setEditando(c)}>
                    📎 Anexar nota
                  </button>
                )}
                <button type="button" className={`${botaoSecundario} px-2 py-1`} onClick={() => setEditando(c)}>
                  Editar
                </button>
                {excluindo === c.id ? (
                  <span className="ml-auto flex items-center gap-1 text-sm">
                    Excluir?
                    <button
                      type="button"
                      className={`${botaoPerigo} px-2 py-1 font-semibold`}
                      onClick={async () => {
                        await estoque.excluirCompra(c.id);
                        setExcluindo(null);
                        onAviso('Compra excluída do histórico.');
                      }}
                    >
                      Sim
                    </button>
                    <button type="button" className={`${botaoSecundario} px-2 py-1`} onClick={() => setExcluindo(null)}>
                      Não
                    </button>
                  </span>
                ) : (
                  <button type="button" className={`${botaoPerigo} ml-auto px-2 py-1`} onClick={() => setExcluindo(c.id)}>
                    Excluir
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal aberto={editando !== null} titulo="Editar compra" onFechar={() => setEditando(null)}>
        {editando && (
          <FormularioCompra
            key={editando.id}
            inicial={{
              mercado: editando.mercado,
              valorTotal: editando.valorTotal,
              nota: editando.notaId ? { nome: 'Nota anexada', tamanho: 0 } : null,
            }}
            textoSalvar="Salvar"
            onCancelar={() => setEditando(null)}
            onSalvar={async ({ mercado, valorTotal, arquivo }) => {
              await estoque.editarCompra(editando.id, { mercado, valorTotal });
              if (arquivo !== undefined) await estoque.anexarNota(editando.id, arquivo);
              onAviso('Compra atualizada.');
              setEditando(null);
            }}
          />
        )}
      </Modal>

      <VerNota nota={nota} onFechar={() => setNota(null)} />
    </>
  );
}
