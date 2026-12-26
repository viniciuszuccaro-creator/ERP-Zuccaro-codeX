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

test('cadastros/fornecedor renderiza abas, avaliacoes SP e aplica RBAC fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import FornecedorTabAvaliacoes from '@/components/cadastros/fornecedor/FornecedorTabAvaliacoes';
    import FornecedorTabContato from '@/components/cadastros/fornecedor/FornecedorTabContato';
    import FornecedorTabDadosGerais from '@/components/cadastros/fornecedor/FornecedorTabDadosGerais';
    import useFornecedorForm from '@/components/cadastros/fornecedor/useFornecedorForm';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    function HookProbe() {
      const hook = useFornecedorForm({ fornecedor: { id: 'f1', nome: 'Aco Brasil SA' } });
      return (
        <span data-testid="forn-meta">
          {JSON.stringify({
            hasSave: typeof hook.handleSave === 'function',
            hasExcluir: typeof hook.handleExcluir === 'function',
            nome: hook.formData.nome,
          })}
        </span>
      );
    }

    function App() {
      const formData = {
        nome: 'Aco Brasil SA',
        cnpj: '11.222.333/0001-81',
        categoria: 'Matéria Prima',
        nota_media: 4.5,
        ultima_compra: '2026-12-25T15:30:00Z',
        avaliacoes: [{ nota: 5, data: '2026-12-25T15:30:00Z', comentario: 'Entrega pontual', avaliador: 'Compras' }],
      };

      return (
        <div>
          <HookProbe />
          <div id="sem-perm">
            <FornecedorTabDadosGerais formData={formData} fornecedor={{ id: 'f1' }} podeEditar={false} />
            <FornecedorTabContato formData={formData} podeEditar={false} />
          </div>
          <div id="com-perm">
            <FornecedorTabDadosGerais formData={formData} fornecedor={{ id: 'f1' }} podeEditar={true} />
          </div>
          <FornecedorTabAvaliacoes formData={formData} fornecedor={{ id: 'f1' }} />
        </div>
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

    const meta = JSON.parse(dom.match(/data-testid="forn-meta">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(meta.hasSave, true);
    assert.equal(meta.hasExcluir, true);
    assert.equal(meta.nome, 'Aco Brasil SA');

    assert.match(dom, /Entrega pontual/);
    assert.match(dom, /25\/12\/2026/);

    const dis = /\sdisabled(?:=""|>)/;
    const [, semPerm, comPerm] = dom.split(/<div id="(?:sem-perm|com-perm)">/);
    assert.match(semPerm.match(/<input[^>]*id="nome"[^>]*>/)[0], dis);
    assert.match(semPerm.match(/<input[^>]*id="email"[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<input[^>]*id="nome"[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
