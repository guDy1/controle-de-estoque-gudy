import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { useEstado } from '../../app/contexto';
import type { ArquivoNota } from '../../domain/compras';
import { botaoPrimario, botaoSecundario, campo } from '../../shared/ui/estilos';
import { CampoNota, type NotaEscolhida } from './CampoNota';
import { lerArquivo, lerValor, valorParaTexto } from './formatar';

export interface DadosFormularioCompra {
  mercado: string;
  valorTotal: number | null;
  /** undefined = nota não mudou; null = nota removida. */
  arquivo: ArquivoNota | null | undefined;
}

/** Campos de uma compra: mercado, valor total e nota fiscal. Usado ao finalizar e ao editar. */
export function FormularioCompra({
  inicial,
  textoSalvar,
  topo,
  onSalvar,
  onCancelar,
}: {
  inicial: { mercado: string; valorTotal: number | null; nota: NotaEscolhida | null };
  textoSalvar: string;
  topo?: ReactNode;
  onSalvar: (dados: DadosFormularioCompra) => Promise<void>;
  onCancelar: () => void;
}) {
  const { compras } = useEstado();
  const idMercados = useId();
  const [mercado, setMercado] = useState(inicial.mercado);
  const [valor, setValor] = useState(valorParaTexto(inicial.valorTotal));
  const [nota, setNota] = useState<NotaEscolhida | null>(inicial.nota);
  const [arquivo, setArquivo] = useState<File | null | undefined>(undefined);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const mercados = [...new Set(compras.map((c) => c.mercado).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const rotulo = 'mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300';

  async function salvar(e: FormEvent) {
    e.preventDefault();
    const valorTotal = lerValor(valor);
    if (Number.isNaN(valorTotal)) return setErro('Valor inválido. Use números, como 152,90.');
    setSalvando(true);
    try {
      await onSalvar({ mercado, valorTotal, arquivo: arquivo ? await lerArquivo(arquivo) : arquivo });
    } catch (err) {
      setErro((err as Error).message);
      setSalvando(false);
    }
  }

  return (
    <form onSubmit={salvar} className="space-y-3">
      {topo}
      <div>
        <label className={rotulo} htmlFor={`${idMercados}-mercado`}>Mercado (opcional)</label>
        <input
          id={`${idMercados}-mercado`}
          className={`${campo} w-full`}
          list={idMercados}
          maxLength={60}
          placeholder="Ex.: Atacadão"
          value={mercado}
          onChange={(e) => setMercado(e.target.value)}
        />
        <datalist id={idMercados}>
          {mercados.map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>
      </div>
      <div>
        <label className={rotulo} htmlFor={`${idMercados}-valor`}>Valor total (opcional)</label>
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-slate-500">R$</span>
          <input
            id={`${idMercados}-valor`}
            className={`${campo} w-full pl-9`}
            inputMode="decimal"
            placeholder="0,00"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
          />
        </div>
      </div>
      <CampoNota
        escolhida={nota}
        onEscolher={(f) => {
          setErro('');
          setArquivo(f);
          setNota({ nome: f.name, tamanho: f.size });
        }}
        onRemover={() => {
          setArquivo(null);
          setNota(null);
        }}
      />
      {erro && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{erro}</p>}
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className={botaoSecundario} onClick={onCancelar}>Cancelar</button>
        <button type="submit" className={botaoPrimario} disabled={salvando}>{textoSalvar}</button>
      </div>
    </form>
  );
}
