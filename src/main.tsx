import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './app/App';
import { EstoqueProvider } from './app/contexto';
import { criarRepositorio } from './data';
import { Estoque } from './domain/estoque';
import './index.css';

const estoque = new Estoque(criarRepositorio());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <EstoqueProvider estoque={estoque}>
      <App />
    </EstoqueProvider>
  </StrictMode>,
);

registerSW({ immediate: true });
