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

test('relatorios core (AgendarDialog, IAInsights, Config e useRelatoriosData) em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import AgendarRelatorioDialog from '@/components/relatorios/AgendarRelatorioDialog';
    import RelatoriosIAInsights from '@/components/relatorios/RelatoriosIAInsights';
    import { relatoriosEstrategicos, buildRelatoriosPredefinidos, COLORS } from '@/components/relatorios/relatoriosConfig';
    import { useRelatoriosData } from '@/components/relatorios/hooks/useRelatoriosData';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    function HookProbe() {
      const hook = useRelatoriosData({ data_inicio: '2026-01-01', data_fim: '2026-12-31' }, () => {});
      const predef = buildRelatoriosPredefinidos([]);
      return (
        <span data-testid="relatorios-meta">
          {JSON.stringify({
            estrategicosCount: relatoriosEstrategicos.length,
            predefCount: predef.length,
            colorsCount: COLORS.length,
            hasExport: typeof hook.exportarParaExcel === 'function',
            hasFiltro: typeof hook.filtrarPorPeriodo === 'function',
          })}
        </span>
      );
    }

    function App() {
      return (
        <div>
          <HookProbe />
          <div id="ia-sem-perm">
            <RelatoriosIAInsights
              pedidos={[{ id: 'p1', status: 'Faturado', valor_total: 12000 }]}
              contas={[{ id: 'c1', status: 'Atrasado' }]}
              empresaAtual={{ nome_fantasia: 'Zuccaro Matriz' }}
              podeAnalisar={false}
            />
          </div>
          <div id="ia-com-perm">
            <RelatoriosIAInsights
              pedidos={[{ id: 'p1', status: 'Faturado', valor_total: 12000 }]}
              contas={[]}
              empresaAtual={{ nome_fantasia: 'Zuccaro Matriz' }}
              podeAnalisar={true}
            />
          </div>
          <div id="agendar-sem-perm">
            <AgendarRelatorioDialog
              open={true}
              onOpenChange={() => {}}
              selectedReport={{ titulo: 'DRE Mensal' }}
              onSubmit={() => {}}
              podeAgendar={false}
            />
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

    const meta = JSON.parse(dom.match(/data-testid="relatorios-meta">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(meta.estrategicosCount, 8);
    assert.equal(meta.predefCount, 1);
    assert.equal(meta.colorsCount, 8);
    assert.equal(meta.hasExport, true);
    assert.equal(meta.hasFiltro, true);

    assert.match(dom, /DRE Mensal/);
    assert.match(dom, /R\$(?:&nbsp;|\s)*12k/);

    const dis = /\sdisabled(?:=""|>)/;
    const [, iaSem, iaCom] = dom.split(/<div id="(?:ia-sem-perm|ia-com-perm)">/);
    assert.match(iaSem.match(/<button[^>]*btn-gerar-analise-relatorios[^>]*>/)[0], dis);
    assert.doesNotMatch(iaCom.match(/<button[^>]*btn-gerar-analise-relatorios[^>]*>/)[0], dis);
    assert.match(dom.match(/<button[^>]*btn-confirmar-agendamento-relatorio[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
