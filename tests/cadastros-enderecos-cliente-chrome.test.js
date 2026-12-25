import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);

function resolveChromeBinary() {
  return [process.env.CHROME_BIN, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']
    .filter(Boolean)
    .find((c) => fs.existsSync(c)) || null;
}

test('cadastros/enderecos-cliente sanitiza URLs, preserva principal e aplica RBAC fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { MemoryRouter } from 'react-router-dom';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import EnderecosLista from '@/components/cadastros/enderecos-cliente/EnderecosLista';
    import EnderecoFormDialog from '@/components/cadastros/enderecos-cliente/EnderecoFormDialog';
    import { useGerenciarEnderecos } from '@/components/cadastros/enderecos-cliente/useGerenciarEnderecos';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    function HookProbe() {
      const hook = useGerenciarEnderecos({ enderecos: [], onChange: () => {} });
      return (
        <span data-testid="end-meta">
          {JSON.stringify({
            hasSalvar: typeof hook.handleSalvarEndereco === 'function',
            hasAbrirNovo: typeof hook.abrirNovo === 'function',
          })}
        </span>
      );
    }

    function App() {
      const lista = [
        {
          apelido: 'Obra Centro',
          logradouro: 'Av Paulista',
          numero: '1000',
          bairro: 'Bela Vista',
          cidade: 'Sao Paulo',
          estado: 'SP',
          principal: true,
          mapa_url: 'javascript:alert(1)',
        },
        {
          apelido: 'Filial Sul',
          logradouro: 'Rua Vergueiro',
          numero: '500',
          bairro: 'Vila Mariana',
          cidade: 'Sao Paulo',
          estado: 'SP',
          mapa_url: 'https://www.google.com/maps?q=-23.5,-46.6',
        },
      ];

      return (
        <MemoryRouter>
          <HookProbe />
          <div id="sem-perm">
            <EnderecosLista enderecos={lista} podeEditar={false} />
            <EnderecoFormDialog dialogAberto={true} novoEndereco={lista[1]} podeEditar={false} />
          </div>
          <div id="com-perm">
            <EnderecosLista enderecos={lista} podeEditar={true} />
          </div>
        </MemoryRouter>
      );
    }

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <App />
        </UserProvider>
      </QueryClientProvider>
    );
  `;

  const built = await esbuild.build({
    stdin: { contents: entry, resolveDir: process.cwd(), loader: 'jsx' },
    bundle: true,
    write: false,
    format: 'esm',
    alias: { '@': path.resolve(process.cwd(), 'src') },
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' },
  });
  const js = built.outputFiles[0].text;

  const server = http.createServer((req, res) => {
    if (req.url === '/app.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end(js);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>');
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(
      chromeBin,
      ['--headless', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    );

    const meta = JSON.parse(dom.match(/data-testid="end-meta">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(meta.hasSalvar, true);
    assert.equal(meta.hasAbrirNovo, true);

    assert.match(dom, /Obra Centro/);
    assert.match(dom, /https:\/\/www\.google\.com\/maps/);
    assert.doesNotMatch(dom, /javascript:alert/);

    const dis = /\sdisabled(?:=""|>)/;
    const [, semPerm, comPerm] = dom.split(/<div id="(?:sem-perm|com-perm)">/);
    assert.match(semPerm.match(/<button[^>]*btn-editar-endereco-0[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<button[^>]*btn-editar-endereco-0[^>]*>/)[0], dis);
    assert.match(dom.match(/<button[^>]*btn-salvar-endereco-cliente[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
