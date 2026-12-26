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
  const tmpDir = await fs.mkdtemp('/tmp/produto-chrome-');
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

test('cadastros/produto abas e hook renderizam e respeitam RBAC fail-closed no Chrome', async () => {
  const dom = await renderInChrome(`
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useProdutoForm from '@/components/cadastros/produto/useProdutoForm';
    import DadosGeraisTab from '@/components/cadastros/produto/DadosGeraisTab';
    import ConversoesTab from '@/components/cadastros/produto/ConversoesTab';
    import EcommerceTab from '@/components/cadastros/produto/EcommerceTab';

    function Harness() {
      const {
        formData,
        setFormData,
        toggleUnidadeSecundaria,
        calculoConversao,
      } = useProdutoForm({
        produto: {
          id: 'prod-1',
          codigo: '0042',
          descricao: 'Vergalhão CA-50 8mm 12m',
          setor_atividade_id: 'set-1',
          setor_atividade_nome: 'Aço Construção',
          grupo_produto_id: 'grp-1',
          grupo_produto_nome: 'Bitolas',
          marca_id: 'mrc-1',
          marca_nome: 'Gerdau',
          eh_bitola: true,
          bitola_diametro_mm: 8,
          peso_teorico_kg_m: 0.395,
          comprimento_barra_padrao_m: 12,
          unidade_principal: 'KG',
          unidades_secundarias: ['PÇ', 'KG', 'MT'],
          exibir_no_site: true,
          slug_site: 'vergalhao-ca50-8mm',
        },
      });

      return (
        <div>
          <div data-testid="editable">
            <DadosGeraisTab
              formData={formData}
              setFormData={setFormData}
              produto={{ id: 'prod-1' }}
              setores={[{ id: 'set-1', nome: 'Aço Construção' }]}
              grupos={[{ id: 'grp-1', nome_grupo: 'Bitolas', codigo: 'BIT' }]}
              marcas={[{ id: 'mrc-1', nome_marca: 'Gerdau' }]}
              calculoConversao={calculoConversao}
              podeEditar={true}
            />
            <ConversoesTab
              formData={formData}
              setFormData={setFormData}
              toggleUnidadeSecundaria={toggleUnidadeSecundaria}
              calculoConversao={calculoConversao}
              podeEditar={true}
            />
            <EcommerceTab
              formData={formData}
              setFormData={setFormData}
              podeEditar={true}
            />
          </div>
          <div data-testid="readonly">
            <EcommerceTab
              formData={formData}
              setFormData={setFormData}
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

  assert.match(dom, /Vergalhão CA-50 8mm 12m/);
  assert.match(dom, /Aço Construção → Bitolas → Gerdau/);
  assert.match(dom, /1 PÇ = <strong>4\.74 KG<\/strong>/);
  assert.match(dom, /Unidades e Conversões/);
  assert.match(dom, /vergalhao-ca50-8mm/);
  assert.match(dom, /data-testid="readonly".*disabled=""/s);
});
