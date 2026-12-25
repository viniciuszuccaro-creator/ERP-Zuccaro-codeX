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

test('producao views, tabs, apontamento e formulario-op renderizam no Chrome real', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'producao-views-chrome-'));
  const entryFile = path.join(tmpDir, 'entry.jsx');
  const bundleFile = path.join(tmpDir, 'bundle.js');

  await fs.writeFile(
    entryFile,
    `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { WindowProvider } from '@/components/lib/WindowManager';
    import OrdensProducaoListagem from '@/components/producao/OrdensProducaoListagem';
    import ProducaoIAPanel from '@/components/producao/ProducaoIAPanel';
    import ProducaoTabAutomacao from '@/components/producao/ProducaoTabAutomacao';
    import ProducaoTabEstoque from '@/components/producao/ProducaoTabEstoque';
    import ProducaoTabPerdas from '@/components/producao/ProducaoTabPerdas';
    import useConfigProducao from '@/components/producao/useConfigProducao';
    import ApontamentoHistorico from '@/components/producao/apontamento-simples/ApontamentoHistorico';
    import ApontamentoSimplesForm from '@/components/producao/apontamento-simples/ApontamentoSimplesForm';
    import useApontamentoSimples from '@/components/producao/apontamento-simples/useApontamentoSimples';
    import OPTabGeral from '@/components/producao/formulario-op/OPTabGeral';
    import OPTabMateriaPrima from '@/components/producao/formulario-op/OPTabMateriaPrima';
    import useFormularioOP from '@/components/producao/formulario-op/useFormularioOP';

    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() {
        if (this.state.error) return <pre data-error="true">{String(this.state.error.stack || this.state.error)}</pre>;
        return this.props.children;
      }
    }

    function Harness() {
      const cfg = useConfigProducao({ empresaId: 'emp-1' });
      const opMock = { id: 'op-1', numero_op: 'OP-2026-01', status: 'Em Corte', empresa_id: 'emp-1', group_id: 'grp-1', itens_producao: [{ elemento: 'P1', tipo_peca: 'Pilar', apontado: false }] };
      const apt = useApontamentoSimples('op-1', opMock);
      const formOp = useFormularioOP(null);

      return (
        <div id="producao-root">
          <OrdensProducaoListagem />
          <ProducaoIAPanel ordensProducao={[opMock]} />
          <ProducaoTabAutomacao formData={cfg.formData} setFormData={cfg.setFormData} isDisabled={false} />
          <ProducaoTabEstoque formData={cfg.formData} setFormData={cfg.setFormData} isDisabled={false} produtos={[]} />
          <ProducaoTabPerdas formData={cfg.formData} setFormData={cfg.setFormData} isDisabled={false} />
          <ApontamentoSimplesForm
            form={apt.formApontamento}
            setForm={apt.setFormApontamento}
            itensDisponiveis={apt.itensDisponiveis}
            onSubmit={(e) => e.preventDefault()}
            isPending={false}
          />
          <ApontamentoHistorico
            apontamentos={[{ item_elemento: 'P1', setor: 'Em Corte', quantidade_produzida: 10, peso_produzido_kg: 120, data_hora: '2026-12-25T14:00:00Z' }]}
          />
          <OPTabGeral
            formData={formOp.formData}
            setFormData={formOp.setFormData}
            pedidos={[]}
            empresas={[]}
            onGerarIA={formOp.handleGerarIA}
          />
          <OPTabMateriaPrima
            formData={formOp.formData}
            produtosProducao={[]}
            produtosInsuficientes={[]}
            seletorProdutoAberto={false}
            setSeletorProdutoAberto={formOp.setSeletorProdutoAberto}
            adicionarProduto={formOp.adicionarProduto}
            atualizarQuantidadeItem={formOp.atualizarQuantidadeItem}
            removerItem={formOp.removerItem}
          />
        </div>
      );
    }

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });
    createRoot(document.getElementById('root')).render(
      <ErrorBoundary>
        <QueryClientProvider client={qc}>
          <UserProvider>
            <WindowProvider>
              <Harness />
            </WindowProvider>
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
    assert.match(dom, /Ordens de Produção/);
    assert.match(dom, /IA Produção/);
    assert.match(dom, /Geração Automática de OP/);
    assert.match(dom, /Integração com Estoque/);
    assert.match(dom, /Perdas de Material/);
    assert.match(dom, /Apontar Produção/);
    assert.match(dom, /Histórico de Apontamentos/);
    assert.match(dom, /Seleção de Matéria-Prima/);
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
