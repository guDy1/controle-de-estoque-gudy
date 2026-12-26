import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { iniciarAtualizacao } from './app/atualizacao';
import { EstoqueProvider } from './app/contexto';
import { criarRepositorio } from './data';
import { Estoque } from './domain/estoque';
import './index.css';
import { Sincronizador } from './sync/sincronizador';

const estoque = new Estoque(criarRepositorio());
const sincronizador = new Sincronizador(estoque);
sincronizador.iniciar();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <EstoqueProvider estoque={estoque} sincronizador={sincronizador}>
      <App />
    </EstoqueProvider>
  </StrictMode>,
);

iniciarAtualizacao();

// Pede ao navegador para nunca apagar os dados sozinho (ex.: quando o disco fica cheio).
void navigator.storage?.persist?.().catch(() => {});
