import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { build } from 'esbuild';
import { renderChromeDom } from './helpers/adminChrome.js';

test('Upsell descarta resposta atrasada da empresa anterior', async () => {
  const tmpDir = await mkdtemp(path.join(tmpdir(), 'erp-upsell-'));
  const outfile = path.join(tmpDir, 'bundle.js');
  try {
    await build({
      stdin: {
        resolveDir: process.cwd(),
        loader: 'jsx',
        contents: `
          import React, { useEffect, useState } from 'react';
          import { createRoot } from 'react-dom/client';
          import Upsell from '@/components/comercial/IAUpsellPrecificacao';
          const requests = new Map();
          window.scope = {
            empresaAtual: { id: 'empresa-a' }, grupoAtual: { id: 'grupo' },
            contextoValido: true, isLoading: false,
            filterInContext() {
              const empresa = window.scope.empresaAtual.id;
              return new Promise(resolve => requests.set(empresa, resolve));
            },
          };
          async function waitFor(check) {
            for (let i = 0; i < 100; i++) {
              if (check()) return;
              await new Promise(resolve => setTimeout(resolve, 10));
            }
            throw new Error('Estado esperado ausente');
          }
          function App() {
            const [empresa, setEmpresa] = useState('empresa-a');
            window.scope.empresaAtual = { id: empresa };
            useEffect(() => {
              (async () => {
                await waitFor(() => requests.has('empresa-a'));
                setEmpresa('empresa-b');
                await waitFor(() => requests.has('empresa-b'));
                requests.get('empresa-b')([]);
                await waitFor(() => document.body.textContent.includes('Nenhuma sugestão'));
                requests.get('empresa-a')([{ itens_revenda: [{ produto_id: 'bitola' }] }]);
                setTimeout(() => {
                  document.body.dataset.result = document.body.textContent.includes('Nenhuma sugestão')
                    && !document.body.textContent.includes('Produto Complementar') ? 'ok' : 'falha';
                }, 75);
              })().catch(error => { document.body.dataset.result = error.message; });
            }, []);
            return <Upsell clienteId="cliente-sintetico" />;
          }
          createRoot(document.getElementById('root')).render(<App />);
        `,
      },
      outfile,
      bundle: true,
      format: 'esm',
      jsx: 'automatic',
      define: { 'import.meta.env': JSON.stringify({ MODE: 'test', VITE_LOCAL_ONLY: 'true' }) },
      alias: { '@': path.resolve('src') },
      plugins: [{
        name: 'contexto-sintetico',
        setup(builder) {
          builder.onResolve({ filter: /\/(UserContext|useContextoVisual)$/ }, args => ({
            path: args.path.split('/').pop(), namespace: 'synthetic',
          }));
          builder.onLoad({ filter: /.*/, namespace: 'synthetic' }, args => ({
            contents: args.path === 'UserContext'
              ? "export const useUser = () => ({ user: { id: 'operador-sintetico' } });"
              : 'export const useContextoVisual = () => window.scope;',
          }));
        },
      }],
    });
    const html = await renderChromeDom({
      bundle: await readFile(outfile, 'utf8'), readySelector: 'body[data-result]', tmpDir,
    });
    assert.match(html, /data-result="ok"/);
  } finally {
    await rm(tmpDir, { recursive: true, force: true });
  }
});
