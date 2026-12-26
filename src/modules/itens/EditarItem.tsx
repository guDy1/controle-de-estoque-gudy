import { useState, type FormEvent } from 'react';
import { useEstoque } from '../../app/contexto';
import { UNIDADES, type Item, type Status, type Unidade } from '../../domain/tipos';
import { Modal } from '../../shared/ui/Modal';
import { botaoPerigo, botaoPrimario, botaoSecundario, campo } from '../../shared/ui/estilos';
import { lerQuantidade, quantidadeParaTexto } from './formatar';
import { SeletorCategoria } from './SeletorCategoria';

export function EditarItem({ item, onFechar, onAviso }: { item: Item | null; onFechar: () => void; onAviso: (msg: string) => void }) {
  return (
    <Modal aberto={item !== null} titulo="Editar item" onFechar={onFechar}>
      {item && <Formulario key={item.id} item={item} onFechar={onFechar} onAviso={onAviso} />}
    </Modal>
  );
}

function Formulario({ item, onFechar, onAviso }: { item: Item; onFechar: () => void; onAviso: (msg: string) => void }) {
  const estoque = useEstoque();
  const naLista = item.status === 'precisa_comprar';
  const [nome, setNome] = useState(item.nome);
  const [categoriaId, setCategoriaId] = useState(item.categoriaId);
  const [quantidade, setQuantidade] = useState(quantidadeParaTexto(naLista ? item.quantidadeCompra : item.quantidade));
  const [unidade, setUnidade] = useState<Unidade>(item.unidade);
  const [status, setStatus] = useState<Status>(item.status);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [erro, setErro] = useState('');

  async function salvar(e: FormEvent) {
    e.preventDefault();
    const q = lerQuantidade(quantidade);
    if (Number.isNaN(q)) return setErro('Quantidade inválida. Use números, como 2 ou 1,5.');
    try {
      // Salva a quantidade no campo certo antes de uma possível mudança de status.
      await estoque.editar(item.id, { nome, categoriaId, unidade, ...(naLista ? { quantidadeCompra: q } : { quantidade: q }) });
      if (status !== item.status) await estoque.editar(item.id, { status });
      onAviso(`"${nome.trim()}" atualizado.`);
      onFechar();
    } catch (err) {
      setErro((err as Error).message);
    }
  }

  async function excluir() {
    try {
      await estoque.excluir(item.id);
    } catch {
      // Já tinha sido excluído pelo outro aparelho: o resultado é o mesmo.
    }
    onAviso(`"${item.nome}" excluído.`);
    onFechar();
  }

  const rotulo = 'mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300';

  return (
    <form onSubmit={salvar} className="space-y-3">
      <div>
        <label className={rotulo} htmlFor="editar-nome">Nome</label>
        <input id="editar-nome" className={`${campo} w-full`} value={nome} maxLength={80} onChange={(e) => setNome(e.target.value)} autoFocus />
      </div>
      <div>
        <label className={rotulo} htmlFor="editar-categoria">Categoria</label>
        <SeletorCategoria id="editar-categoria" valor={categoriaId} onMudar={setCategoriaId} onErro={setErro} />
      </div>
      <div className="flex gap-2">
        <div className="flex-1">
          <label className={rotulo} htmlFor="editar-qtd">{naLista ? 'Quantidade a comprar' : 'Quantidade em casa'}</label>
          <input id="editar-qtd" className={`${campo} w-full`} inputMode="decimal" placeholder="Opcional" value={quantidade} onChange={(e) => setQuantidade(e.target.value)} />
        </div>
        <div className="w-28">
          <label className={rotulo} htmlFor="editar-unidade">Unidade</label>
          <select id="editar-unidade" className={`${campo} w-full`} value={unidade} onChange={(e) => setUnidade(e.target.value as Unidade)}>
            {UNIDADES.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className={rotulo} htmlFor="editar-status">Status</label>
        <select id="editar-status" className={`${campo} w-full`} value={status} onChange={(e) => setStatus(e.target.value as Status)}>
          <option value="em_casa">Em casa</option>
          <option value="precisa_comprar">Precisa comprar</option>
        </select>
      </div>
      {erro && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{erro}</p>}
      <div className="flex items-center justify-between gap-2 pt-2">
        {confirmarExclusao ? (
          <span className="flex items-center gap-1 text-sm">
            Excluir?
            <button type="button" className={`${botaoPerigo} font-semibold`} onClick={() => void excluir()}>Sim, excluir</button>
            <button type="button" className={botaoSecundario} onClick={() => setConfirmarExclusao(false)}>Não</button>
          </span>
        ) : (
          <button type="button" className={botaoPerigo} onClick={() => setConfirmarExclusao(true)}>Excluir</button>
        )}
        <span className="flex gap-2">
          <button type="button" className={botaoSecundario} onClick={onFechar}>Cancelar</button>
          <button type="submit" className={botaoPrimario}>Salvar</button>
        </span>
      </div>
    </form>
  );
}
