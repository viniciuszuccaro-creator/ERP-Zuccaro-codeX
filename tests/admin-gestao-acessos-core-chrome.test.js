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
  const tmpDir = await fs.mkdtemp('/tmp/gestao-acessos-core-chrome-');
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

test('administracao-sistema/gestao-acessos core (PerfilCard, PerfilFormModal, PermissoesAccordion) renderizam com RBAC fail-closed no Chrome', async () => {
  const dom = await renderInChrome(`
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import PerfilCard from '@/components/administracao-sistema/gestao-acessos/PerfilCard';
    import PerfilFormModal from '@/components/administracao-sistema/gestao-acessos/PerfilFormModal';
    import { ESTRUTURA_SISTEMA, ACOES } from '@/components/administracao-sistema/gestao-acessos/permissionsConfig';
    import { getAccessScope } from '@/components/administracao-sistema/gestao-acessos/accessScope';

    function Harness() {
      const [formPerfil, setFormPerfil] = useState({
        nome_perfil: 'Supervisor Financeiro',
        nivel_perfil: 'Gerencial',
        ativo: true,
        descricao: 'Aprova pagamentos e visualiza relatórios',
        permissoes: {
          financeiro: { contas_pagar: ['visualizar', 'aprovar'] },
        },
      });
      const scope = getAccessScope({ contexto: 'empresa', empresaAtual: { id: 'emp-1', group_id: 'grp-1' } });

      return (
        <div>
          <div data-testid="scope-check">{JSON.stringify({ valid: scope.contextoValido, modCount: Object.keys(ESTRUTURA_SISTEMA).length, acoes: ACOES.length })}</div>
          <PerfilCard
            perfil={formPerfil}
            usuariosCount={3}
            canEdit={true}
            canDelete={true}
            onEdit={() => {}}
            onDelete={() => {}}
          />
          <PerfilFormModal
            perfilAberto={{ novo: false, nome_perfil: 'Supervisor Financeiro' }}
            formPerfil={formPerfil}
            setFormPerfil={setFormPerfil}
            onClose={() => {}}
            onSubmit={() => {}}
            canManage={true}
          />
          <div data-testid="readonly">
            <PerfilCard perfil={formPerfil} usuariosCount={0} canEdit={false} canDelete={false} />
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

  assert.match(dom, /"valid":true/);
  assert.match(dom, /"modCount":16/);
  assert.match(dom, /"acoes":30/);
  assert.match(dom, /Supervisor Financeiro/);
  assert.match(dom, /3 usuários/);
  assert.match(dom, /2 permissões selecionadas em 1 módulos/);
  assert.match(dom, /data-testid="readonly".*disabled=""/s);
});
