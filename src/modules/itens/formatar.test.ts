import { describe, expect, it } from 'vitest';
import { formatarQuantidade, lerQuantidade } from './formatar';

describe('quantidade', () => {
  it('lê vírgula ou ponto', () => {
    expect(lerQuantidade('1,5')).toBe(1.5);
    expect(lerQuantidade('2')).toBe(2);
    expect(lerQuantidade(' ')).toBeNull();
    expect(lerQuantidade('abc')).toBeNaN();
  });
  it('formata em pt-BR', () => {
    expect(formatarQuantidade(1.5, 'kg')).toBe('1,5 kg');
    expect(formatarQuantidade(null, 'un')).toBe('');
  });
});
