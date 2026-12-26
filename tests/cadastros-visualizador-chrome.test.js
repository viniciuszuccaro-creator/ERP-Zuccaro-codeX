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
  const tmpDir = await fs.mkdtemp('/tmp/visualizador-chrome-');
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

test('cadastros/Visualizador* renderiza tabela, toolbar, modal e RBAC no Chrome', async () => {
  const dom = await renderInChrome(`
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import VisualizadorBody from '@/components/cadastros/VisualizadorBody';

    function DummyForm() {
      return <div>Formulário Modal Ativo</div>;
    }

    const columns = [
      { field: 'codigo', label: 'Código' },
      { field: 'nome', label: 'Nome' },
      { field: 'valor', label: 'Valor', type: 'currency' },
      { field: 'status', label: 'Status', type: 'badge' },
    ];

    const items = [
      { id: '1', codigo: '001', nome: 'Cliente Alpha', valor: 1500.75, status: 'Ativo' },
    ];

    createRoot(document.getElementById('root')).render(
      <VisualizadorBody
        ENTITY="Cliente"
        TITULO="Clientes"
        COLUMNS={columns}
        totalCount={12}
        items={items}
        page={1}
        pageSize={20}
        sortField="updated_date"
        sortDir="desc"
        contextoValido={true}
        canCreateCadastro={true}
        canEditCadastro={true}
        canDeleteCadastro={false}
        FormComponent={DummyForm}
        formProps={{ isOpen: true }}
        formKey={1}
        editItem={{ id: '1' }}
        onClose={() => {}}
      />
    );
  `);

  assert.match(dom, /Clientes:/);
  assert.match(dom, /Cliente Alpha/);
  assert.match(dom, /R\$(?:&nbsp;|\s)*1\.500,75/);
  assert.match(dom, /Editar Clientes/);
  assert.match(dom, /Formulário Modal Ativo/);
});
