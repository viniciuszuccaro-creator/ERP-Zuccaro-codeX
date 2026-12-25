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
  const tmpDir = await fs.mkdtemp('/tmp/despesa-recorrente-chrome-');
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

test('cadastros/despesa-recorrente renderiza 4 abas e respeita RBAC fail-closed no Chrome', async () => {
  const dom = await renderInChrome(`
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useDespesaRecorrenteForm from '@/components/cadastros/despesa-recorrente/useDespesaRecorrenteForm';
    import DespesaRecorrenteTabGeral from '@/components/cadastros/despesa-recorrente/DespesaRecorrenteTabGeral';
    import DespesaRecorrenteTabRecorrencia from '@/components/cadastros/despesa-recorrente/DespesaRecorrenteTabRecorrencia';
    import DespesaRecorrenteTabRateio from '@/components/cadastros/despesa-recorrente/DespesaRecorrenteTabRateio';
    import DespesaRecorrenteTabAutomacao from '@/components/cadastros/despesa-recorrente/DespesaRecorrenteTabAutomacao';

    const empresas = [
      { id: 'emp-1', nome_fantasia: 'Zuccaro Matriz' },
      { id: 'emp-2', nome_fantasia: 'Zuccaro Filial' },
    ];
    const tiposDespesa = [
      { id: 'td-1', nome: 'Aluguel', categoria: 'Fixa' },
    ];

    function Harness() {
      const { formData, setFormData } = useDespesaRecorrenteForm({
        id: 'dr-1',
        tipo_despesa_id: 'td-1',
        descricao: 'Aluguel Loja Centro',
        valor_base: 4500.5,
        empresa_id: 'emp-1',
        ajuste_inflacao: true,
        indice_ajuste: 'IPCA',
        rateio_automatico: true,
        empresas_rateio: [
          { empresa_id: 'emp-1', empresa_nome: 'Zuccaro Matriz', percentual: 60 },
          { empresa_id: 'emp-2', empresa_nome: 'Zuccaro Filial', percentual: 40 },
        ],
        gerar_automaticamente: true,
        antecedencia_dias: 7,
      });

      return (
        <div>
          <div data-testid="editable">
            <DespesaRecorrenteTabGeral
              formData={formData}
              setFormData={setFormData}
              tiposDespesa={tiposDespesa}
              empresas={empresas}
              podeEditar={true}
            />
            <DespesaRecorrenteTabRecorrencia
              formData={formData}
              setFormData={setFormData}
              podeEditar={true}
            />
            <DespesaRecorrenteTabRateio
              formData={formData}
              setFormData={setFormData}
              empresas={empresas}
              podeEditar={true}
            />
            <DespesaRecorrenteTabAutomacao
              formData={formData}
              setFormData={setFormData}
              podeEditar={true}
            />
          </div>
          <div data-testid="readonly">
            <DespesaRecorrenteTabGeral
              formData={formData}
              setFormData={setFormData}
              tiposDespesa={tiposDespesa}
              empresas={empresas}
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

  assert.match(dom, /Aluguel Loja Centro/);
  assert.match(dom, /R\$(?:&nbsp;|\s)*4\.500,50/);
  assert.match(dom, /Total: 100\.00%/);
  assert.match(dom, /Zuccaro Matriz/);
  assert.match(dom, /Zuccaro Filial/);
  assert.match(dom, /IPCA/);
  assert.match(dom, /Antecedência \(Dias\)/);
  assert.match(dom, /data-testid="readonly".*disabled=""/s);
});
