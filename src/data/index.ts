import type { Repositorio } from '../domain/repositorio';
import { RepositorioIndexedDB } from './indexeddb';
import { RepositorioMemoria } from './memoria';

/**
 * Ponto único onde o app escolhe o armazenamento.
 * Para adicionar criptografia no futuro, basta criar outra classe que
 * implemente Repositorio e trocá-la aqui. A sincronização fica em src/sync.
 */
export function criarRepositorio(): Repositorio {
  if (typeof indexedDB === 'undefined') {
    console.warn('IndexedDB indisponível: os dados não serão salvos.');
    return new RepositorioMemoria();
  }
  return new RepositorioIndexedDB();
}
