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

test('cadastros/representante renderiza abas, hook, BRL/SP e aplica RBAC fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import RepresentanteTabClientes from '@/components/cadastros/representante/RepresentanteTabClientes';
    import RepresentanteTabComissao from '@/components/cadastros/representante/RepresentanteTabComissao';
    import RepresentanteTabDadosGerais from '@/components/cadastros/representante/RepresentanteTabDadosGerais';
    import RepresentanteTabPagamento from '@/components/cadastros/representante/RepresentanteTabPagamento';
    import RepresentanteTabPerformance from '@/components/cadastros/representante/RepresentanteTabPerformance';
    import useRepresentanteForm from '@/components/cadastros/representante/useRepresentanteForm';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    function HookProbe() {
      const hook = useRepresentanteForm({ representante: { id: 'r1', nome: 'Carlos Rep' } });
      return (
        <span data-testid="rep-meta">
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
        nome: 'Carlos Rep',
        tipo_pessoa: 'Pessoa Física',
        tipo_representante: 'Representante Comercial',
        tipo_comissao: 'Percentual',
        percentual_comissao: 5,
        dados_bancarios: { pix_chave: '11122233344', tipo_pix: 'CPF' },
        total_vendas_indicadas: 20000,
      };
      const clientes = [{ id: 'c1', nome: 'Obra Alpha', status: 'Ativo', data_primeira_compra: '2026-12-25T15:30:00Z' }];

      return (
        <div>
          <HookProbe />
          <RepresentanteTabClientes clientesIndicados={clientes} />
          <RepresentanteTabPerformance
            clientesIndicados={clientes}
            totais={{ totalVendas: 20000, totalComissao: 1000, quantidadePedidos: 4 }}
            formData={formData}
            representante={{ id: 'r1' }}
          />
          <div id="sem-perm">
            <RepresentanteTabDadosGerais formData={formData} podeEditar={false} />
            <RepresentanteTabComissao formData={formData} podeEditar={false} />
            <RepresentanteTabPagamento formData={formData} podeEditar={false} />
          </div>
          <div id="com-perm">
            <RepresentanteTabPagamento formData={formData} podeEditar={true} />
          </div>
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

    const meta = JSON.parse(dom.match(/data-testid="rep-meta">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(meta.hasSave, true);
    assert.equal(meta.hasExcluir, true);
    assert.equal(meta.nome, 'Carlos Rep');

    assert.match(dom, /Obra Alpha/);
    assert.match(dom, /25\/12\/2026/);
    assert.match(dom, /R\$(?:&nbsp;|\s)*20\.000,00/);

    const dis = /\sdisabled(?:=""|>)/;
    const [, semPerm, comPerm] = dom.split(/<div id="(?:sem-perm|com-perm)">/);
    assert.match(semPerm.match(/<input[^>]*input-rep-pix-chave[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<input[^>]*input-rep-pix-chave[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
