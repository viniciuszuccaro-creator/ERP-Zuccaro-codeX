import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();

test('forma-pagamento, gateway-pagamento e useTabelaPrecoForm renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cadastros-pag-preco-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useFormaPagamentoForm from '@/components/cadastros/forma-pagamento/useFormaPagamentoForm';
    import FormaPagamentoTabGeral from '@/components/cadastros/forma-pagamento/FormaPagamentoTabGeral';
    import FormaPagamentoTabFinanceiro from '@/components/cadastros/forma-pagamento/FormaPagamentoTabFinanceiro';
    import FormaPagamentoTabParcelamento from '@/components/cadastros/forma-pagamento/FormaPagamentoTabParcelamento';
    import FormaPagamentoTabConfig from '@/components/cadastros/forma-pagamento/FormaPagamentoTabConfig';
    import GatewayConfigTab from '@/components/cadastros/gateway-pagamento/GatewayConfigTab';
    import GatewayTaxasTab from '@/components/cadastros/gateway-pagamento/GatewayTaxasTab';
    import useTabelaPrecoForm from '@/components/cadastros/tabela-preco/useTabelaPrecoForm';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    function App() {
      const fp = useFormaPagamentoForm({
        formaPagamento: { id: 'fp1', codigo: 'FP01', descricao: 'Cartão Crédito', tipo: 'Cartão Crédito', permite_parcelamento: true, maximo_parcelas: 3, configuracao_parcelas_cartao: [{ numero_parcela: 1, dias_vencimento: 30, taxa_percentual: 0 }] }
      });
      const [gw, setGw] = useState({ limites_transacao: { valor_minimo: 10 }, taxas_gateway: { taxa_pix_percentual: 0.99 } });
      const tp = useTabelaPrecoForm({ tabela: { nome: 'Tabela Padrão 2026', tipo: 'Padrão' } });

      return (
        <div className="p-4 space-y-6">
          <div id="tp-nome">{tp.formData.nome}</div>
          <FormaPagamentoTabGeral formData={fp.formData} setFormData={fp.setFormData} podeSalvar={true} />
          <FormaPagamentoTabFinanceiro formData={fp.formData} setFormData={fp.setFormData} />
          <FormaPagamentoTabParcelamento
            formData={fp.formData}
            setFormData={fp.setFormData}
            handleMaxParcelasChange={fp.handleMaxParcelasChange}
            atualizarParcelaIndividual={fp.atualizarParcelaIndividual}
            gerarConfiguracaoParcelas={fp.gerarConfiguracaoParcelas}
          />
          <FormaPagamentoTabConfig formData={fp.formData} setFormData={fp.setFormData} bancos={[]} gateways={[]} contextoAtual="empresa" />
          <GatewayConfigTab formData={gw} setFormData={setGw} />
          <GatewayTaxasTab formData={gw} setFormData={setGw} />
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
  `);

  await esbuild.build({
    entryPoints: [entryPath],
    bundle: true,
    outfile: outJs,
    format: 'esm',
    jsx: 'automatic',
    nodePaths: [path.join(ROOT, 'node_modules')],
    alias: { '@': path.join(ROOT, 'src') },
    loader: { '.png': 'dataurl' },
    define: {
      'process.env.NODE_ENV': '"production"',
      'import.meta.env': JSON.stringify({ MODE: 'test', DEV: false, PROD: true }),
    },
  });

  const jsCode = fs.readFileSync(outJs, 'utf8');
  const server = http.createServer((req, res) => {
    if (req.url === '/bundle.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end(jsCode);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><html><body><div id="root"></div><script type="module" src="/bundle.js"></script></body></html>');
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    const { stdout } = await execFileAsync('/usr/bin/google-chrome', [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ]);
    assert.match(stdout, /Tabela Padrão 2026/);
    assert.match(stdout, /Permite Parcelamento/);
    assert.match(stdout, /Escopo Multiempresa/);
    assert.match(stdout, /Taxa PIX/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
