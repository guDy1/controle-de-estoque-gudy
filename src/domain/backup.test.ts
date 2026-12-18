import { describe, expect, it } from 'vitest';
import { RepositorioMemoria } from '../data/memoria';
import { gerarBackup, lerBackup, mesclarBackup } from './backup';
import { Estoque } from './estoque';
import { criarItem } from './regras';
import { CATEGORIAS_PADRAO } from './tipos';

const item = (id: string, nome: string, quando: number, extra = {}) => ({ ...criarItem({ nome }, id, quando), ...extra });

describe('cópia de segurança', () => {
  it('gera e lê de volta o mesmo conteúdo', () => {
    const b = gerarBackup([item('a', 'Arroz', 1)], CATEGORIAS_PADRAO, 5);
    const lido = lerBackup(JSON.stringify(b));
    expect(lido.itens.map((i) => i.nome)).toEqual(['Arroz']);
    expect(lido.categorias).toHaveLength(5);
  });

  it('recusa arquivo que não é cópia do app', () => {
    expect(() => lerBackup('oi')).toThrow('não é uma cópia');
    expect(() => lerBackup('{"itens":[]}')).toThrow('não é uma cópia');
  });

  it('junta sem apagar: fica a alteração mais recente, por id ou por nome', () => {
    const locais = [item('a', 'Arroz', 10), item('c', 'Café', 1), item('s', 'Sabão', 1)];
    const copia = gerarBackup(
      [
        item('a', 'Arroz', 5, { status: 'precisa_comprar' }), // mais antigo: ignora
        item('x', 'cafe', 20, { status: 'precisa_comprar' }), // mesmo nome, mais novo: substitui
        item('n', 'Leite', 3), // novo
      ],
      [...CATEGORIAS_PADRAO, { id: 'pet', nome: 'Pet', padrao: false }],
      30,
    );
    const r = mesclarBackup(locais, CATEGORIAS_PADRAO, copia);
    expect(r.salvar.map((i) => i.id).sort()).toEqual(['n', 'x']);
    expect(r.excluir).toEqual(['c']);
    expect(r.categoriasNovas.map((c) => c.id)).toEqual(['pet']);
  });

  it('item de categoria desconhecida vai para Outros', () => {
    const copia = gerarBackup([item('a', 'Ração', 1, { categoriaId: 'sumiu' })], [], 2);
    expect(mesclarBackup([], CATEGORIAS_PADRAO, copia).salvar[0].categoriaId).toBe('outros');
  });

  it('restaurar grava no repositório do outro aparelho', async () => {
    const pc = new Estoque(new RepositorioMemoria(), { gerarId: () => 'id1', agora: () => 1 });
    await pc.carregar();
    await pc.adicionar({ nome: 'Feijão', status: 'precisa_comprar' });
    const arquivo = JSON.stringify(pc.backup());

    const repoCel = new RepositorioMemoria();
    const celular = new Estoque(repoCel, { agora: () => 2 });
    await celular.carregar();
    expect(await celular.restaurarBackup(lerBackup(arquivo))).toBe(1);
    expect((await repoCel.listarItens())[0]).toMatchObject({ nome: 'Feijão', status: 'precisa_comprar' });
    // Abrir a mesma cópia de novo não muda nada.
    expect(await celular.restaurarBackup(lerBackup(arquivo))).toBe(0);
  });
});
