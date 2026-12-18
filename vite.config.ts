/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';

// Versão do app: vem do package.json (veja CHANGELOG.md).
const { version } = JSON.parse(readFileSync('package.json', 'utf-8')) as { version: string };

// Leitor de notas (OCR): copia os arquivos do Tesseract para public/tesseract,
// para o app não depender de internet nem de sites de terceiros.
const ARQUIVOS_OCR: [string, string][] = [
  ['node_modules/tesseract.js/dist/worker.min.js', 'worker.min.js'],
  ['node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js'],
  ['node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js', 'tesseract-core-lstm.wasm.js'],
  ['node_modules/@tesseract.js-data/por/4.0.0_best_int/por.traineddata.gz', 'por.traineddata.gz'],
];
mkdirSync('public/tesseract', { recursive: true });
for (const [origem, destino] of ARQUIVOS_OCR) {
  if (!existsSync(`public/tesseract/${destino}`)) copyFileSync(origem, `public/tesseract/${destino}`);
}

export default defineConfig({
  define: { __VERSAO__: JSON.stringify(version) },
  // No computador o app fica em localhost:4173/. No GitHub Pages (para abrir no
  // celular) ele fica numa subpasta; o .github/workflows/pages.yml informa qual.
  base: process.env.BASE_PATH ?? '/',
  // Portas fixas: os dados ficam guardados por endereço (ex.: localhost:4173),
  // então usar sempre a mesma porta mantém a mesma lista.
  server: { port: 5173, strictPort: true },
  // Os leitores de nota (foto e PDF) são grandes, mas só carregam quando usados.
  build: { chunkSizeWarningLimit: 1500 },
  preview: { port: 4173, strictPort: true },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // O app avisa quando há versão nova e a pessoa toca em "Atualizar agora" (src/app/atualizacao.ts).
      registerType: 'prompt',
      workbox: {
        // Guarda também os leitores de nota (foto e PDF), para funcionar offline (~7 MB).
        globPatterns: ['**/*.{js,mjs,css,html,svg,png,webmanifest}', 'tesseract/*.gz'],
        // A versão sem SIMD só é usada em navegadores antigos; não precisa ir para o cache.
        globIgnores: ['tesseract/tesseract-core-lstm.wasm.js'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
      },
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Estoque da Casa',
        short_name: 'Estoque',
        description: 'Controle de estoque da casa e lista de compras do supermercado',
        lang: 'pt-BR',
        theme_color: '#059669',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    environment: 'node',
    setupFiles: ['fake-indexeddb/auto'],
  },
});
