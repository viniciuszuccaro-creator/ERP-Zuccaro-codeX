import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { build } from 'esbuild';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve('.');
const CHROME_BIN = '/usr/bin/google-chrome';

test('financeiro core, contas-receber e conciliacao renderizam no Chrome real', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'financeiro-core-chrome-'));
  const entryFile = path.join(tmpDir, 'entry.jsx');
  const bundleFile = path.join(tmpDir, 'bundle.js');

  await fs.writeFile(
    entryFile,
    `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { FINANCEIRO_LIST_LIMIT } from '@/components/financeiro/config/financeiroQueryConfig';
    import { formatMoneyShort, isPendingStatus } from '@/components/financeiro/utils/financeiroSafeData';
    import WizardGatewayPagamento from '@/components/financeiro/WizardGatewayPagamento';
    import BaixaContaPagarDialog from '@/components/financeiro/BaixaContaPagarDialog';
    import BaixaTituloDialog from '@/components/financeiro/contas-receber/BaixaTituloDialog';
    import useContasReceber from '@/components/financeiro/contas-receber/useContasReceber';
    import ConciliacaoManualModal from '@/components/financeiro/conciliacao/ConciliacaoManualModal';
    import ConciliacaoTabConciliados from '@/components/financeiro/conciliacao/ConciliacaoTabConciliados';
    import ConciliacaoTabDivergencias from '@/components/financeiro/conciliacao/ConciliacaoTabDivergencias';
    import ConciliacaoTabPendentes from '@/components/financeiro/conciliacao/ConciliacaoTabPendentes';
    import useConciliacaoForm from '@/components/financeiro/conciliacao/useConciliacaoForm';

    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() {
        if (this.state.error) return <pre data-error="true">{String(this.state.error.stack || this.state.error)}</pre>;
        return this.props.children;
      }
    }

    function Harness() {
      const [dadosPagar, setDadosPagar] = useState({ data_pagamento: '2026-12-25', forma_pagamento: 'PIX', juros: 0, multa: 0, desconto: 0 });
      const crHook = useContasReceber({ contasList: [] });
      const concHook = useConciliacaoForm();

      return (
        <div
          id="fin-core-root"
          data-limit={String(FINANCEIRO_LIST_LIMIT)}
          data-short={formatMoneyShort(25000)}
          data-pend={String(isPendingStatus('Pendente'))}
        >
          <WizardGatewayPagamento tipo="PIX" />
          <BaixaContaPagarDialog
            open={false}
            onOpenChange={() => {}}
            contaAtual={{ id: 'cp1', fornecedor: 'Gerdau', valor: 1500 }}
            dadosBaixa={dadosPagar}
            setDadosBaixa={setDadosPagar}
            formasPagamento={[{ id: 'f1', descricao: 'PIX' }]}
            onSubmit={(e) => e.preventDefault()}
          />
          <BaixaTituloDialog
            open={false}
            onOpenChange={() => {}}
            contaAtual={{ id: 'cr1', cliente: 'Construtora Alpha', valor: 3500 }}
            dadosBaixa={crHook.dadosBaixa}
            setDadosBaixa={crHook.setDadosBaixa}
            formasPagamento={[{ id: 'f1', descricao: 'PIX' }]}
            onSubmit={crHook.handleSubmitBaixa}
          />
          <ConciliacaoManualModal
            movimento={null}
            onConfirm={() => {}}
            onClose={() => {}}
            isPending={false}
          />
          <ConciliacaoTabPendentes
            extratosPendentes={[{ id: 'ex1', descricao: 'TED Recebida Alpha', valor: 3500, tipo: 'entrada', data_movimento: '2026-12-25' }]}
            onConciliar={() => {}}
            podeEditar={true}
          />
          <ConciliacaoTabConciliados
            extratosConciliados={[{ id: 'ex2', descricao: 'PIX Liquidado Beta', valor: 1200, data_movimento: '2026-12-24' }]}
          />
          <ConciliacaoTabDivergencias
            divergencias={[{ id: 'div1', descricao: 'Taxa Bancária Divergente', valor_diferenca: 15.5, tipo_divergencia: 'Tarifa', data_conciliacao: '2026-12-25' }]}
            onResolver={concHook.resolverDivergencia.mutate}
            podeEditar={true}
          />
        </div>
      );
    }

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });
    createRoot(document.getElementById('root')).render(
      <ErrorBoundary>
        <QueryClientProvider client={qc}>
          <UserProvider>
            <Harness />
          </UserProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    );
    `,
    'utf8'
  );

  await build({
    entryPoints: [entryFile],
    bundle: true,
    outfile: bundleFile,
    format: 'iife',
    loader: { '.js': 'jsx', '.jsx': 'jsx' },
    nodePaths: [path.join(ROOT, 'node_modules')],
    alias: { '@': path.join(ROOT, 'src') },
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' },
  });

  const bundleCode = await fs.readFile(bundleFile, 'utf8');
  const html = '<!doctype html><html><head><meta charset="utf-8"/></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>';

  const server = http.createServer((req, res) => {
    if (req.url === '/bundle.js') {
      res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
      res.end(bundleCode);
      return;
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(html);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(
      CHROME_BIN,
      ['--headless', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { maxBuffer: 10 * 1024 * 1024, timeout: 25000 }
    );
    assert.doesNotMatch(dom, /data-error="true"/);
    assert.match(dom, /Gateway de pagamento não configurado/);
    assert.match(dom, /TED Recebida Alpha/);
    assert.match(dom, /PIX Liquidado Beta/);
    assert.match(dom, /Taxa Bancária Divergente/);
    assert.match(dom, /data-limit="100"/);
    assert.match(dom, /data-short="R\$ 25k"/);
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
