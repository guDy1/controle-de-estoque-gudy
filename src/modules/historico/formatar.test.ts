import { describe, expect, it } from 'vitest';
import { formatarTamanho, lerValor, valorParaTexto } from './formatar';

describe('valores em reais', () => {
  it('lê os jeitos comuns de digitar', () => {
    expect(lerValor('152,90')).toBe(152.9);
    expect(lerValor('R$ 1.234,56')).toBe(1234.56);
    expect(lerValor('10.5')).toBe(10.5);
    expect(lerValor('  ')).toBeNull();
    expect(lerValor('dez')).toBeNaN();
  });
  it('mostra com vírgula', () => {
    expect(valorParaTexto(12.5)).toBe('12,50');
    expect(valorParaTexto(null)).toBe('');
  });
  it('tamanho do arquivo', () => {
    expect(formatarTamanho(500)).toBe('500 B');
    expect(formatarTamanho(2048)).toBe('2 KB');
    expect(formatarTamanho(1.5 * 1024 * 1024)).toBe('1,5 MB');
  });
});
