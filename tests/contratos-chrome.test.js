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

test('contratos KPIs, IAPanel, ViewDialog, HistoryDialog e useContratoActions em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import ContratosKPIs from '@/components/contratos/ContratosKPIs';
    import ContratosIAPanel from '@/components/contratos/ContratosIAPanel';
    import ContratoViewDialog from '@/components/contratos/ContratoViewDialog';
    import ContratoHistoryDialog from '@/components/contratos/ContratoHistoryDialog';
    import { useContratoActions } from '@/components/contratos/useContratoActions';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    function ActionsProbe() {
      const actions = useContratoActions({ contratos: [], empresaAtual: { id: 'e1' }, groupId: 'g1', user: null });
      return (
        <span data-testid="actions-meta">
          {JSON.stringify({
            hasCobranca: typeof actions.gerarCobrancasMutation?.mutate === 'function',
            hasRenovar: typeof actions.renovarContratoMutation?.mutate === 'function',
            hasDelete: typeof actions.deleteMutation?.mutate === 'function',
          })}
        </span>
      );
    }

    function App() {
      const contratos = [
        { id: 'c1', status: 'Vigente', valor_mensal: 2500, renovacao_automatica: false, data_fim: new Date(Date.now() + 15 * 86400000).toISOString() },
        { id: 'c2', status: 'Vencido', valor_mensal: 1000 },
      ];
      const contratoDetalhe = {
        id: 'c1',
        numero_contrato: 'CTR-2026-01',
        status: 'Vigente',
        tipo: 'Fornecimento',
        parte_contratante: 'Construtora Beta',
        objeto: 'Aço CA-50',
        valor_mensal: 2500,
        valor_total: 30000,
        data_inicio: '2026-01-01T12:00:00Z',
        data_fim: '2026-12-31T12:00:00Z',
        vigencia_meses: 12,
        historico_renovacoes: [
          { observacao: 'Renovação 2026', data_renovacao: '2026-01-01T12:00:00Z', usuario: 'Admin', valor_anterior: 2000, valor_novo: 2500, percentual_reajuste: 25, indice_utilizado: 'IGPM' },
        ],
      };

      return (
        <div>
          <ActionsProbe />
          <ContratosKPIs contratos={contratos} />
          <div id="ia-sem-perm">
            <ContratosIAPanel contratos={contratos} podeAnalisar={false} />
          </div>
          <div id="ia-com-perm">
            <ContratosIAPanel contratos={contratos} podeAnalisar={true} />
          </div>
          <ContratoViewDialog contrato={contratoDetalhe} onClose={() => {}} />
          <ContratoHistoryDialog contrato={contratoDetalhe} open={true} onOpenChange={() => {}} />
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

    const meta = JSON.parse(dom.match(/data-testid="actions-meta">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(meta.hasCobranca, true);
    assert.equal(meta.hasRenovar, true);
    assert.equal(meta.hasDelete, true);

    assert.match(dom, /R\$(?:&nbsp;|\s)*2,5k/);
    assert.match(dom, /CTR-2026-01/);
    assert.match(dom, /Construtora Beta/);
    assert.match(dom, /R\$(?:&nbsp;|\s)*30\.000,00/);

    const dis = /\sdisabled(?:=""|>)/;
    const [, semPerm, comPerm] = dom.split(/<div id="(?:ia-sem-perm|ia-com-perm)">/);
    assert.match(semPerm.match(/<button[^>]*btn-analisar-carteira-contratos[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<button[^>]*btn-analisar-carteira-contratos[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
