import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();

async function renderInChrome(entrySource) {
  const tmpDir = await fs.mkdtemp('/tmp/forma-pagamento-chrome-');
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outPath = path.join(tmpDir, 'bundle.js');
  await fs.writeFile(entryPath, entrySource, 'utf8');

  await esbuild.build({
    entryPoints: [entryPath],
    bundle: true,
    outfile: outPath,
    format: 'iife',
    loader: { '.js': 'jsx', '.jsx': 'jsx' },
    nodePaths: [path.join(ROOT, 'node_modules')],
    alias: { '@': path.join(ROOT, 'src') },
    define: {
      'process.env.NODE_ENV': '"production"',
      'import.meta.env': '{}',
    },
  });

  const bundle = await fs.readFile(outPath, 'utf8');
  const html = '<!doctype html><html><head><meta charset="utf-8"/></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>';

  const server = http.createServer((req, res) => {
    if (req.url === '/bundle.js') {
      res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
      res.end(bundle);
      return;
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(html);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const { stdout } = await execFileAsync('/usr/bin/google-chrome', [
      '--headless',
      '--disable-gpu',
      '--no-sandbox',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ]);
    return stdout;
  } finally {
    server.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

test('cadastros/forma-pagamento renderiza 4 abas e respeita RBAC fail-closed no Chrome', async () => {
  const dom = await renderInChrome(`
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useFormaPagamentoForm from '@/components/cadastros/forma-pagamento/useFormaPagamentoForm';
    import FormaPagamentoTabGeral from '@/components/cadastros/forma-pagamento/FormaPagamentoTabGeral';
    import FormaPagamentoTabConfig from '@/components/cadastros/forma-pagamento/FormaPagamentoTabConfig';
    import FormaPagamentoTabParcelamento from '@/components/cadastros/forma-pagamento/FormaPagamentoTabParcelamento';
    import FormaPagamentoTabFinanceiro from '@/components/cadastros/forma-pagamento/FormaPagamentoTabFinanceiro';

    function Harness() {
      const {
        formData,
        setFormData,
        handleMaxParcelasChange,
        atualizarParcelaIndividual,
        gerarConfiguracaoParcelas,
      } = useFormaPagamentoForm({
        formaPagamento: {
          id: 'fp-1',
          codigo: 'FP-CC',
          descricao: 'Cartão Crédito Corporativo',
          tipo: 'Cartão Crédito',
          ativa: true,
          gerar_cobranca_online: true,
          usa_gateway: true,
          gateway_pagamento_id: 'gw-1',
          permite_parcelamento: true,
          maximo_parcelas: 3,
          configuracao_parcelas_cartao: [
            { numero_parcela: 1, dias_vencimento: 30, taxa_percentual: 0 },
            { numero_parcela: 2, dias_vencimento: 60, taxa_percentual: 2.5 },
          ],
          aceita_desconto: true,
          percentual_desconto_padrao: 5,
          aplicar_acrescimo: true,
          percentual_acrescimo_padrao: 1.5,
          prazo_compensacao_dias: 30,
        },
      });

      return (
        <div>
          <div data-testid="editable">
            <FormaPagamentoTabGeral formData={formData} setFormData={setFormData} podeSalvar={true} />
            <FormaPagamentoTabConfig
              formData={formData}
              setFormData={setFormData}
              gateways={[{ id: 'gw-1', nome: 'Pagar.me', provedor: 'pagarme', ambiente: 'producao' }]}
              bancos={[]}
              contextoAtual="empresa"
              podeSalvar={true}
            />
            <FormaPagamentoTabParcelamento
              formData={formData}
              setFormData={setFormData}
              handleMaxParcelasChange={handleMaxParcelasChange}
              atualizarParcelaIndividual={atualizarParcelaIndividual}
              gerarConfiguracaoParcelas={gerarConfiguracaoParcelas}
              podeSalvar={true}
            />
            <FormaPagamentoTabFinanceiro formData={formData} setFormData={setFormData} podeSalvar={true} />
          </div>
          <div data-testid="readonly">
            <FormaPagamentoTabGeral formData={formData} setFormData={setFormData} podeSalvar={false} />
          </div>
        </div>
      );
    }

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={qc}>
        <UserProvider>
          <Harness />
        </UserProvider>
      </QueryClientProvider>
    );
  `);

  assert.match(dom, /Cartão Crédito Corporativo/);
  assert.match(dom, /Pagar\.me/);
  assert.match(dom, /Parcela 2/);
  assert.match(dom, /R\$(?:&nbsp;|\s)*1\.200,00/);
  assert.match(dom, /Prazo de Compensação/);
  assert.match(dom, /data-testid="readonly".*disabled=""/s);
});
