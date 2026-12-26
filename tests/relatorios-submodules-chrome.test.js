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

test('relatorios submodulos (inadimplencia, rentabilidade-cliente, relatorio-personalizado) em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useInadimplencia from '@/components/relatorios/inadimplencia/useInadimplencia';
    import useRentabilidadeCliente from '@/components/relatorios/rentabilidade-cliente/useRentabilidadeCliente';
    import RelatorioConfigPanel from '@/components/relatorios/relatorio-personalizado/RelatorioConfigPanel';
    import RelatorioVisualizacao from '@/components/relatorios/relatorio-personalizado/RelatorioVisualizacao';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    function HooksProbe() {
      const inad = useInadimplencia(
        [{ id: 'cr1', cliente_id: 'c1', cliente: 'Construtora A', valor: 5000, status: 'Pendente', data_vencimento: '2026-01-01', numero_documento: 'NF-1' }],
        [{ id: 'c1', nome: 'Construtora A', classificacao_abc: 'A', condicao_comercial: { limite_credito: 10000 } }],
        null
      );
      const rent = useRentabilidadeCliente({ periodo: 12 });
      return (
        <span data-testid="submodules-meta">
          {JSON.stringify({
            inadClientes: inad.dados.length,
            totalVencido: inad.totais.totalVencido,
            hasRentTop20: Array.isArray(rent.top20),
          })}
        </span>
      );
    }

    function App() {
      return (
        <div>
          <HooksProbe />
          <div id="cfg-sem-perm">
            <RelatorioConfigPanel
              config={{ entidade: 'Pedido', tipo_visualizacao: 'tabela', campos: ['valor_total'] }}
              entidadeAtual={{ campos: ['valor_total', 'status'] }}
              entidadesDisponiveis={[{ value: 'Pedido', label: 'Pedidos' }]}
              podeGerar={false}
            />
          </div>
          <div id="cfg-com-perm">
            <RelatorioConfigPanel
              config={{ entidade: 'Pedido', tipo_visualizacao: 'tabela', campos: ['valor_total'] }}
              entidadeAtual={{ campos: ['valor_total', 'status'] }}
              entidadesDisponiveis={[{ value: 'Pedido', label: 'Pedidos' }]}
              podeGerar={true}
            />
          </div>
          <RelatorioVisualizacao
            tipo="tabela"
            dados={[{ id: '1', valor_total: 1250.75, status: 'Faturado' }]}
            camposExibir={['valor_total', 'status']}
          />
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

    const meta = JSON.parse(dom.match(/data-testid="submodules-meta">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(meta.inadClientes, 1);
    assert.equal(meta.totalVencido, 5000);
    assert.equal(meta.hasRentTop20, true);

    assert.match(dom, /R\$(?:&nbsp;|\s)*1\.250,75/);
    assert.match(dom, /Faturado/);

    const dis = /\sdisabled(?:=""|>)/;
    const [, semPerm, comPerm] = dom.split(/<div id="(?:cfg-sem-perm|cfg-com-perm)">/);
    assert.match(semPerm.match(/<button[^>]*btn-gerar-relatorio-personalizado[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<button[^>]*btn-gerar-relatorio-personalizado[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
