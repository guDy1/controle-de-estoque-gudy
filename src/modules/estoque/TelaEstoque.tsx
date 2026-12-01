import { useEstado, useEstoque } from '../../app/contexto';
import type { PropsSecao } from '../../app/secoes';
import { agruparPorCategoria, filtrarPorNome } from '../../domain/regras';
import { BotaoEditar, GruposPorCategoria, Vazio } from '../../shared/ui/GruposPorCategoria';
import { formatarQuantidade } from '../itens/formatar';

/** Itens "Em casa", agrupados por categoria, com o botão "Acabou". */
export function TelaEstoque({ busca, onEditar, onAviso }: PropsSecao) {
  const { itens, categorias } = useEstado();
  const estoque = useEstoque();
  const emCasa = itens.filter((i) => i.status === 'em_casa');
  const visiveis = filtrarPorNome(emCasa, busca);

  if (emCasa.length === 0) return <Vazio>Nenhum item em casa. Adicione o que você costuma comprar.</Vazio>;
  if (visiveis.length === 0) return <Vazio>Nenhum item do estoque com "{busca}".</Vazio>;

  return (
    <GruposPorCategoria
      grupos={agruparPorCategoria(visiveis, categorias)}
      linha={(item) => (
        <div className="flex items-center gap-2 px-3 py-2">
          <span className="min-w-0 flex-1 truncate">{item.nome}</span>
          <span className="text-sm text-slate-500 tabular-nums dark:text-slate-400">{formatarQuantidade(item.quantidade, item.unidade)}</span>
          <BotaoEditar item={item} onEditar={onEditar} />
          <button
            type="button"
            onClick={async () => {
              await estoque.acabou(item.id);
              onAviso(`"${item.nome}" foi para a lista de compras.`);
            }}
            className="rounded-lg border border-amber-300 px-2.5 py-1 text-sm font-medium text-amber-700 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-300 dark:hover:bg-amber-950"
          >
            Acabou
          </button>
        </div>
      )}
    />
  );
}
