import { useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';

/**
 * Atualização do app pelo próprio app.
 * O navegador baixa a versão nova em segundo plano; quando ela está pronta,
 * o app mostra o aviso "Versão nova disponível" e a pessoa escolhe a hora de atualizar.
 */
type Situacao = 'parado' | 'procurando' | 'disponivel';

let situacao: Situacao = 'parado';
const ouvintes = new Set<() => void>();
let registro: ServiceWorkerRegistration | undefined;
let aplicar: ((recarregar?: boolean) => Promise<void>) | undefined;

function definir(nova: Situacao) {
  situacao = nova;
  ouvintes.forEach((fn) => fn());
}

const UMA_HORA = 60 * 60 * 1000;

export function iniciarAtualizacao() {
  aplicar = registerSW({
    immediate: true,
    onNeedRefresh: () => definir('disponivel'),
    onRegisteredSW: (_url, r) => {
      registro = r;
      if (!r) return;
      // Procura versão nova a cada hora e sempre que o app volta para a tela.
      setInterval(() => void r.update(), UMA_HORA);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void r.update();
      });
    },
  });
}

export function useAtualizacao() {
  return useSyncExternalStore(
    (fn) => {
      ouvintes.add(fn);
      return () => ouvintes.delete(fn);
    },
    () => situacao,
  );
}

/** Troca para a versão nova e recarrega a tela. */
export async function atualizarAgora() {
  if (aplicar) await aplicar(true);
  else location.reload();
}

/** Procura uma versão nova agora. Retorna true se encontrou. */
export async function procurarAtualizacao(): Promise<boolean> {
  if (situacao === 'disponivel') return true;
  if (!registro) return false;
  definir('procurando');
  try {
    await registro.update();
    // A versão nova leva um instante para ficar pronta depois de baixada.
    const r = registro;
    if (r.installing || r.waiting) {
      await new Promise<void>((ok) => {
        const fim = setTimeout(ok, 15000);
        const conferir = () => {
          if (situacao === 'disponivel' || (!r.installing && !r.waiting)) {
            clearTimeout(fim);
            ok();
          } else setTimeout(conferir, 300);
        };
        conferir();
      });
    }
  } catch {
    // Sem internet: segue sem versão nova.
  }
  if (situacao === 'procurando') definir('parado');
  return (situacao as Situacao) === 'disponivel';
}
