import { describe, expect, it } from 'vitest';
import { tipoDoArquivo } from './tipoArquivo';

describe('tipoDoArquivo', () => {
  it('reconhece foto pelo tipo ou pela extensão', () => {
    expect(tipoDoArquivo({ name: '20261217_214929.jpg', type: 'image/jpeg' })).toBe('foto');
    expect(tipoDoArquivo({ name: 'nota.PNG', type: '' })).toBe('foto');
    expect(tipoDoArquivo({ name: 'IMG_1.heic', type: '' })).toBe('foto');
  });

  it('reconhece PDF pelo tipo ou pela extensão', () => {
    expect(tipoDoArquivo({ name: 'nota', type: 'application/pdf' })).toBe('pdf');
    expect(tipoDoArquivo({ name: 'NFCe.PDF', type: '' })).toBe('pdf');
  });

  it('recusa outros arquivos', () => {
    expect(tipoDoArquivo({ name: 'planilha.xlsx', type: 'application/vnd.ms-excel' })).toBeNull();
  });
});
