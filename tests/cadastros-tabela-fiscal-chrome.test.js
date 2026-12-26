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
  const tmpDir = await fs.mkdtemp('/tmp/tabela-fiscal-chrome-');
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

test('cadastros/tabela-fiscal renderiza abas, sugestao IA e respeita RBAC fail-closed no Chrome', async () => {
  const dom = await renderInChrome(`
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useTabelaFiscalIA from '@/components/cadastros/tabela-fiscal/useTabelaFiscalIA';
    import TabelaFiscalSugestaoIA from '@/components/cadastros/tabela-fiscal/TabelaFiscalSugestaoIA';
    import TabelaFiscalTabConfig from '@/components/cadastros/tabela-fiscal/TabelaFiscalTabConfig';
    import TabelaFiscalTabTributos from '@/components/cadastros/tabela-fiscal/TabelaFiscalTabTributos';
    import TabelaFiscalTabValidacao from '@/components/cadastros/tabela-fiscal/TabelaFiscalTabValidacao';

    function Harness() {
      const [formData, setFormData] = useState({
        nome_regra: 'Venda Simples Nacional SP',
        regime_tributario: 'Simples Nacional',
        cenario_operacao: 'Venda Consumidor Final',
        ncm: '72142000',
        cfop: '5102',
        destino_operacao: 'Dentro do Estado',
        tipo_cliente: 'Pessoa Física',
        icms_cst_csosn: '102',
        icms_aliquota: 18,
        pis_cst: '01',
        pis_aliquota: 1.65,
        cofins_cst: '01',
        cofins_aliquota: 7.6,
        validado_ia: true,
        confianca_ia: 92,
        ultima_validacao_ia: '2026-12-25T12:00:00Z',
        prioridade: 150,
      });

      const { validandoIA } = useTabelaFiscalIA(true, true);

      return (
        <div>
          <div data-testid="editable">
            <TabelaFiscalSugestaoIA
              sugestaoIA={{
                recomendacao: 'Manter CSOSN 102 para Simples Nacional',
                alertas: ['Verificar DIFAL se interestadual'],
                legislacao: 'LC 123/2006',
              }}
              onAplicar={() => {}}
              podeSalvar={true}
            />
            <TabelaFiscalTabConfig formData={formData} setFormData={setFormData} podeEditar={true} />
            <TabelaFiscalTabTributos formData={formData} setFormData={setFormData} podeEditar={true} />
            <TabelaFiscalTabValidacao
              formData={formData}
              setFormData={setFormData}
              validandoIA={validandoIA}
              onValidarIA={() => {}}
              podeUsarIA={true}
              podeEditar={true}
            />
          </div>
          <div data-testid="readonly">
            <TabelaFiscalTabValidacao
              formData={formData}
              setFormData={setFormData}
              validandoIA={false}
              onValidarIA={() => {}}
              podeUsarIA={false}
              podeEditar={false}
            />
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

  assert.match(dom, /Manter CSOSN 102/);
  assert.match(dom, /LC 123\/2006/);
  assert.match(dom, /Venda Simples Nacional SP/);
  assert.match(dom, /72142000/);
  assert.match(dom, /5102/);
  assert.match(dom, /Confiança: 92%/);
  assert.match(dom, /data-testid="readonly".*disabled=""/s);
});
