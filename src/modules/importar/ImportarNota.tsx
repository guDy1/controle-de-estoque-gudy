import { useEffect, useMemo, useState } from 'react';
import { useEstado, useEstoque } from '../../app/contexto';
import { tipoNotaValido } from '../../domain/compras';
import { interpretarNota, sugerirCategoria, sugerirVinculo } from '../../domain/importacao';
import { UNIDADES, type Unidade } from '../../domain/tipos';
import { Modal } from '../../shared/ui/Modal';
import { botaoPrimario, botaoSecundario, campo } from '../../shared/ui/estilos';
import { lerArquivo, lerValor, valorParaTexto } from '../historico/formatar';
import { lerQuantidade, quantidadeParaTexto } from '../itens/formatar';
import { lerTextoDaFoto } from './ocr';

interface Linha {
  chave: number;
  incluir: boolean;
  nome: string;
  quantidade: string;
  unidade: Unidade;
  categoriaId: string;
  itemId: string | null;
}

type Etapa = 'entrada' | 'lendo' | 'conferir';

/**
 * Importar itens de uma nota fiscal: pela foto (lida no navegador) ou colando
 * o texto. Sempre mostra uma tela de conferência antes de salvar.
 */
export function ImportarNota({ aberto, onFechar, onAviso }: { aberto: boolean; onFechar: () => void; onAviso: (m: string) => void }) {
  return (
    <Modal aberto={aberto} titulo="Importar nota fiscal" onFechar={onFechar} largo>
      {aberto && <Conteudo onFechar={onFechar} onAviso={onAviso} />}
    </Modal>
  );
}

function Conteudo({ onFechar, onAviso }: { onFechar: () => void; onAviso: (m: string) => void }) {
  const estoque = useEstoque();
  const { itens, categorias } = useEstado();
  const [etapa, setEtapa] = useState<Etapa>('entrada');
  const [modo, setModo] = useState<'foto' | 'texto'>('foto');
  const [foto, setFoto] = useState<File | null>(null);
  const [texto, setTexto] = useState('');
  const [progresso, setProgresso] = useState(0);
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [mercado, setMercado] = useState('');
  const [valor, setValor] = useState('');
  const [salvarHistorico, setSalvarHistorico] = useState(true);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const urlFoto = useMemo(() => (foto ? URL.createObjectURL(foto) : null), [foto]);
  useEffect(() => () => void (urlFoto && URL.revokeObjectURL(urlFoto)), [urlFoto]);

  const idsCategorias = categorias.map((c) => c.id);
  const categoriasOrdenadas = [...categorias].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const itensOrdenados = [...itens].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const fotoServeDeNota = foto !== null && tipoNotaValido(foto.type);

  function conferir(t: string) {
    const nota = interpretarNota(t);
    setLinhas(
      nota.itens.map((i, n) => {
        const vinculo = sugerirVinculo(i.nome, itens);
        return {
          chave: n,
          incluir: true,
          nome: i.nome,
          quantidade: quantidadeParaTexto(i.quantidade),
          unidade: vinculo?.unidade ?? i.unidade,
          categoriaId: vinculo?.categoriaId ?? sugerirCategoria(i.nome, idsCategorias),
          itemId: vinculo?.id ?? null,
        };
      }),
    );
    setMercado(nota.mercado);
    setValor(valorParaTexto(nota.valorTotal));
    setErro('');
    setEtapa('conferir');
  }

  async function lerFoto() {
    if (!foto) return;
    setEtapa('lendo');
    setProgresso(0);
    try {
      const t = await lerTextoDaFoto(foto, setProgresso);
      setTexto(t);
      conferir(t);
    } catch (e) {
      console.error(e);
      setErro('Não consegui ler a foto. Tente outra foto ou cole o texto da nota.');
      setEtapa('entrada');
    }
  }

  const alterar = (chave: number, mudanca: Partial<Linha>) =>
    setLinhas((ls) => ls.map((l) => (l.chave === chave ? { ...l, ...mudanca } : l)));

  const selecionadas = linhas.filter((l) => l.incluir && l.nome.trim());

  async function salvar() {
    const valorTotal = lerValor(valor);
    if (Number.isNaN(valorTotal)) return setErro('Valor total inválido. Use números, como 152,90.');
    const convertidas = [];
    for (const l of selecionadas) {
      const q = lerQuantidade(l.quantidade);
      if (Number.isNaN(q)) return setErro(`Quantidade inválida em "${l.nome}".`);
      convertidas.push({ nome: l.nome, quantidade: q, unidade: l.unidade, categoriaId: l.categoriaId, itemId: l.itemId });
    }
    setSalvando(true);
    try {
      const arquivo = salvarHistorico && foto && fotoServeDeNota ? await lerArquivo(foto) : undefined;
      const r = await estoque.importarNota(convertidas, { salvarNoHistorico: salvarHistorico, mercado, valorTotal, arquivo });
      onAviso(`${r.itens === 1 ? '1 item adicionado' : `${r.itens} itens adicionados`} ao estoque.${r.compra ? ' Compra salva no Histórico.' : ''}`);
      onFechar();
    } catch (e) {
      setErro((e as Error).message);
      setSalvando(false);
    }
  }

  const rotulo = 'mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300';
  const aba = (valorModo: 'foto' | 'texto', texto: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={modo === valorModo}
      onClick={() => setModo(valorModo)}
      className={`flex-1 rounded-md px-3 py-2 text-sm font-medium ${
        modo === valorModo ? 'bg-white text-emerald-700 shadow-sm dark:bg-slate-700 dark:text-emerald-300' : 'text-slate-600 dark:text-slate-400'
      }`}
    >
      {texto}
    </button>
  );

  if (etapa === 'lendo') {
    return (
      <div className="space-y-3 py-6 text-center" aria-live="polite">
        <p className="text-sm">Lendo a foto… isso pode levar alguns segundos.</p>
        <div className="mx-auto h-2 w-64 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
          <div className="h-full bg-emerald-600 transition-all" style={{ width: `${Math.round(progresso * 100)}%` }} />
        </div>
        <p className="text-xs text-slate-500">{Math.round(progresso * 100)}%</p>
      </div>
    );
  }

  if (etapa === 'entrada') {
    return (
      <div className="space-y-4">
        <div className="flex rounded-lg bg-slate-100 p-1 dark:bg-slate-900" role="tablist" aria-label="Como importar">
          {aba('foto', '📷 Foto da nota')}
          {aba('texto', '📋 Colar texto')}
        </div>

        {modo === 'foto' ? (
          <div className="space-y-3">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 px-3 py-6 text-sm text-slate-600 hover:border-emerald-500 dark:border-slate-600 dark:text-slate-300">
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                aria-label="Escolher foto da nota"
                onChange={(e) => {
                  setFoto(e.target.files?.[0] ?? null);
                  setErro('');
                }}
              />
              {foto ? `📷 ${foto.name} (clique para trocar)` : '📷 Escolher ou tirar foto da nota'}
            </label>
            {urlFoto && <img src={urlFoto} alt="Foto escolhida" className="mx-auto max-h-64 rounded-lg object-contain" />}
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Dica: foto reta, com boa luz e a nota inteira. O leitor erra algumas letras, então você confere tudo na próxima tela.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <textarea
              className={`${campo} h-56 w-full font-mono text-xs`}
              placeholder={'Cole aqui o texto da nota.\nEx.: 001 7896006716112 ARROZ T1 5KG 1 UN X 25,90 25,90'}
              aria-label="Texto da nota"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
            />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Dica: aponte a câmera do celular para o QR code da nota. Abre a página da nota no site da Fazenda; copie o texto dos itens e cole aqui.
            </p>
          </div>
        )}

        {erro && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{erro}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className={botaoSecundario} onClick={onFechar}>Cancelar</button>
          {modo === 'foto' ? (
            <button type="button" className={botaoPrimario} disabled={!foto} onClick={() => void lerFoto()}>Ler a foto</button>
          ) : (
            <button type="button" className={botaoPrimario} disabled={!texto.trim()} onClick={() => conferir(texto)}>Continuar</button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Confira os itens antes de salvar. Corrija nomes, desmarque o que não quer e escolha se o item já existe no estoque.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={rotulo} htmlFor="imp-mercado">Mercado</label>
          <input id="imp-mercado" className={`${campo} w-full`} maxLength={60} value={mercado} onChange={(e) => setMercado(e.target.value)} />
        </div>
        <div>
          <label className={rotulo} htmlFor="imp-valor">Valor total (R$)</label>
          <input id="imp-valor" className={`${campo} w-full`} inputMode="decimal" placeholder="0,00" value={valor} onChange={(e) => setValor(e.target.value)} />
        </div>
      </div>

      {linhas.length === 0 && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
          Não reconheci itens nesse texto. Você pode adicionar as linhas à mão abaixo, ou voltar e tentar outra foto ou colar o texto.
        </p>
      )}

      <ul className="max-h-[50vh] space-y-2 overflow-y-auto pr-1">
        {linhas.map((l) => {
          const vinculado = l.itemId !== null;
          return (
            <li
              key={l.chave}
              className={`grid grid-cols-[auto_1fr] items-center gap-2 rounded-lg border border-slate-200 p-2 md:grid-cols-[auto_1fr_5rem_6rem_9rem_11rem] dark:border-slate-700 ${l.incluir ? '' : 'opacity-50'}`}
            >
              <input
                type="checkbox"
                className="h-5 w-5 accent-emerald-600"
                aria-label={`Importar ${l.nome || 'item'}`}
                checked={l.incluir}
                onChange={(e) => alterar(l.chave, { incluir: e.target.checked })}
              />
              <input
                className={`${campo} w-full`}
                aria-label="Nome do item na nota"
                value={l.nome}
                maxLength={80}
                onChange={(e) => alterar(l.chave, { nome: e.target.value })}
              />
              <div className="col-span-2 grid grid-cols-[5rem_6rem_1fr] gap-2 md:contents">
                <input
                  className={`${campo} w-full`}
                  aria-label="Quantidade"
                  inputMode="decimal"
                  value={l.quantidade}
                  onChange={(e) => alterar(l.chave, { quantidade: e.target.value })}
                />
                <select className={`${campo} w-full`} aria-label="Unidade" value={l.unidade} onChange={(e) => alterar(l.chave, { unidade: e.target.value as Unidade })}>
                  {UNIDADES.map((u) => (
                    <option key={u}>{u}</option>
                  ))}
                </select>
                <select
                  className={`${campo} w-full`}
                  aria-label="Categoria"
                  value={l.categoriaId}
                  disabled={vinculado}
                  title={vinculado ? 'Usa a categoria do item já cadastrado' : undefined}
                  onChange={(e) => alterar(l.chave, { categoriaId: e.target.value })}
                >
                  {categoriasOrdenadas.map((c) => (
                    <option key={c.id} value={c.id}>{c.nome}</option>
                  ))}
                </select>
              </div>
              <select
                className={`${campo} col-span-2 w-full md:col-span-1 ${vinculado ? 'border-emerald-500' : ''}`}
                aria-label="Item no estoque"
                value={l.itemId ?? ''}
                onChange={(e) => {
                  const item = itens.find((i) => i.id === e.target.value);
                  alterar(l.chave, item ? { itemId: item.id, categoriaId: item.categoriaId, unidade: item.unidade } : { itemId: null });
                }}
              >
                <option value="">➕ Cadastrar como novo</option>
                {itensOrdenados.map((i) => (
                  <option key={i.id} value={i.id}>
                    ↻ Atualizar: {i.nome}
                  </option>
                ))}
              </select>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        className={`${botaoSecundario} px-2 py-1`}
        onClick={() =>
          setLinhas((ls) => [
            ...ls,
            { chave: Math.max(0, ...ls.map((x) => x.chave)) + 1, incluir: true, nome: '', quantidade: '1', unidade: 'un', categoriaId: 'alimentos', itemId: null },
          ])
        }
      >
        + Adicionar linha
      </button>

      <details className="text-sm">
        <summary className="cursor-pointer text-slate-600 dark:text-slate-300">Ver o texto lido da nota</summary>
        <textarea className={`${campo} mt-2 h-40 w-full font-mono text-xs`} aria-label="Texto lido" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <button type="button" className={`${botaoSecundario} mt-2 px-2 py-1`} onClick={() => conferir(texto)}>
          Ler o texto de novo
        </button>
      </details>

      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-0.5 h-4 w-4 accent-emerald-600" checked={salvarHistorico} onChange={(e) => setSalvarHistorico(e.target.checked)} />
        <span>
          Salvar esta compra no Histórico
          {fotoServeDeNota && <span className="text-slate-500 dark:text-slate-400"> (a foto fica guardada como nota fiscal)</span>}
        </span>
      </label>

      {erro && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{erro}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className={botaoSecundario} onClick={() => setEtapa('entrada')}>Voltar</button>
        <button type="button" className={botaoPrimario} disabled={selecionadas.length === 0 || salvando} onClick={() => void salvar()}>
          {selecionadas.length === 1 ? 'Adicionar 1 item ao estoque' : `Adicionar ${selecionadas.length} itens ao estoque`}
        </button>
      </div>
    </div>
  );
}
