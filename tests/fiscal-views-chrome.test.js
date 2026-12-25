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

test('fiscal views, config-fiscal e hooks renderizam no Chrome real', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'fiscal-views-chrome-'));
  const entryFile = path.join(tmpDir, 'entry.jsx');
  const bundleFile = path.join(tmpDir, 'bundle.js');

  await fs.writeFile(
    entryFile,
    `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import FiscalIAPanel from '@/components/fiscal/FiscalIAPanel';
    import ValidacaoCertificadoNFe from '@/components/fiscal/ValidacaoCertificadoNFe';
    import FiscalTabCertificado from '@/components/fiscal/config-fiscal/FiscalTabCertificado';
    import FiscalTabImpostos from '@/components/fiscal/config-fiscal/FiscalTabImpostos';
    import FiscalTabProvedor from '@/components/fiscal/config-fiscal/FiscalTabProvedor';
    import FiscalTabSeries from '@/components/fiscal/config-fiscal/FiscalTabSeries';
    import useConfigFiscal from '@/components/fiscal/config-fiscal/useConfigFiscal';
    import { useImportarXMLNFe } from '@/components/fiscal/importar-xml/useImportarXMLNFe';

    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() {
        if (this.state.error) return <pre data-error="true">{String(this.state.error.stack || this.state.error)}</pre>;
        return this.props.children;
      }
    }

    function Harness() {
      const { formData, setFormData, certificadoValido, diasRestantes } = useConfigFiscal({
        empresaId: 'emp-1',
        groupId: 'grp-1',
      });
      const { importarMutation } = useImportarXMLNFe({
        arquivo: null,
        dadosNFe: { itensMapeados: [], produtosNaoMapeados: [], duplicatas: [], valores: { total: 0 }, fornecedor: {} },
        opcoes: {},
        empresaId: 'emp-1',
      });
      const [ok] = useState(typeof importarMutation.mutate === 'function');

      return (
        <div id="fiscal-root" data-hook-ok={String(ok)}>
          <FiscalIAPanel
            notas={[
              { id: 'n1', status: 'Autorizada', valor_total: 15000 },
              { id: 'n2', status: 'Rejeitada', valor_total: 2000 },
            ]}
            empresaAtual={{ id: 'emp-1', nome_fantasia: 'Zuccaro Aço' }}
          />
          <ValidacaoCertificadoNFe />
          <FiscalTabProvedor formData={formData} setFormData={setFormData} />
          <FiscalTabSeries formData={formData} setFormData={setFormData} />
          <FiscalTabCertificado
            formData={formData}
            setFormData={setFormData}
            certificadoValido={certificadoValido}
            diasRestantes={diasRestantes}
          />
          <FiscalTabImpostos formData={formData} setFormData={setFormData} />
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
    assert.match(dom, /IA Fiscal/);
    assert.match(dom, /Configuração de NF-e incompleta/);
    assert.match(dom, /Provedor de NF-e/);
    assert.match(dom, /NF-e \(Modelo 55\)/);
    assert.match(dom, /Certificado Digital/);
    assert.match(dom, /CFOP Padrão/);
    assert.match(dom, /data-hook-ok="true"/);
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
