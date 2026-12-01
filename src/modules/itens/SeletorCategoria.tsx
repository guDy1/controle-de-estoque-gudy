import { useState } from 'react';
import { useEstado, useEstoque } from '../../app/contexto';
import { campo } from '../../shared/ui/estilos';

const NOVA = '__nova__';

/** Select de categoria com a opção "+ Nova categoria…". */
export function SeletorCategoria({
  valor,
  onMudar,
  onErro,
  className = '',
  id,
}: {
  valor: string;
  onMudar: (id: string) => void;
  onErro: (msg: string) => void;
  className?: string;
  id?: string;
}) {
  const { categorias } = useEstado();
  const estoque = useEstoque();
  const [criando, setCriando] = useState(false);
  const [nome, setNome] = useState('');

  const ordenadas = [...categorias].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

  async function criar() {
    try {
      const c = await estoque.novaCategoria(nome);
      onMudar(c.id);
      setCriando(false);
      setNome('');
    } catch (e) {
      onErro((e as Error).message);
    }
  }

  if (criando) {
    return (
      <div className={`flex gap-1 ${className}`}>
        <input
          autoFocus
          id={id}
          className={`${campo} min-w-0 flex-1`}
          placeholder="Nome da categoria"
          aria-label="Nome da nova categoria"
          value={nome}
          maxLength={40}
          onChange={(e) => setNome(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              e.stopPropagation();
              void criar();
            }
            if (e.key === 'Escape') {
              e.preventDefault();
              e.stopPropagation();
              setCriando(false);
            }
          }}
        />
        <button type="button" className="rounded-lg bg-emerald-600 px-2 text-sm text-white" onClick={() => void criar()}>
          OK
        </button>
      </div>
    );
  }

  return (
    <select
      id={id}
      aria-label="Categoria"
      className={`${campo} w-full ${className}`}
      value={valor}
      onChange={(e) => (e.target.value === NOVA ? setCriando(true) : onMudar(e.target.value))}
    >
      {ordenadas.map((c) => (
        <option key={c.id} value={c.id}>
          {c.nome}
        </option>
      ))}
      <option value={NOVA}>+ Nova categoria…</option>
    </select>
  );
}
