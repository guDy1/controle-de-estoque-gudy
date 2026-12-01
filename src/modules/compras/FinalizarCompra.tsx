import { useEstado, useEstoque } from '../../app/contexto';
import { contarLista } from '../../domain/regras';
import { Modal } from '../../shared/ui/Modal';
import { FormularioCompra } from '../historico/FormularioCompra';

/** Janela de "Finalizar compra": mercado, valor e nota fiscal são opcionais. */
export function FinalizarCompra({ aberto, onFechar, onAviso }: { aberto: boolean; onFechar: () => void; onAviso: (msg: string) => void }) {
  const estoque = useEstoque();
  const { itens } = useEstado();
  const { noCarrinho } = contarLista(itens);

  return (
    <Modal aberto={aberto} titulo="Finalizar compra" onFechar={onFechar}>
      <FormularioCompra
        inicial={{ mercado: '', valorTotal: null, nota: null }}
        textoSalvar="Finalizar compra"
        topo={
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {noCarrinho === 1 ? '1 item marcado volta' : `${noCarrinho} itens marcados voltam`} para o estoque, e a compra fica salva no Histórico.
          </p>
        }
        onCancelar={onFechar}
        onSalvar={async ({ mercado, valorTotal, arquivo }) => {
          const compra = await estoque.finalizarCompra({ mercado, valorTotal }, arquivo ?? undefined);
          const n = compra?.itens.length ?? 0;
          onAviso(`${n === 1 ? '1 item voltou' : `${n} itens voltaram`} para o estoque.${compra?.notaId ? ' Nota fiscal salva.' : ''}`);
          onFechar();
        }}
      />
    </Modal>
  );
}
