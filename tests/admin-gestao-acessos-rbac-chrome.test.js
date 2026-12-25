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
  const tmpDir = await fs.mkdtemp('/tmp/gestao-acessos-rbac-chrome-');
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

test('administracao-sistema/gestao-acessos painéis RBAC (Stats, Dashboard, Cobertura, IA, Timeline) renderizam no Chrome', async () => {
  const dom = await renderInChrome(`
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import RBACStatsBar from '@/components/administracao-sistema/gestao-acessos/RBACStatsBar';
    import RBACDashboard from '@/components/administracao-sistema/gestao-acessos/RBACDashboard';
    import CoberturaMultiempresa from '@/components/administracao-sistema/gestao-acessos/CoberturaMultiempresa';
    import IAAccessAnalyzer from '@/components/administracao-sistema/gestao-acessos/IAAccessAnalyzer';
    import AccessAuditTimeline from '@/components/administracao-sistema/gestao-acessos/AccessAuditTimeline';

    const perfis = [{ id: 'p1', nome_perfil: 'Gerencial', ativo: true, permissoes: {} }];
    const usuarios = [
      { id: 'u1', email: 'a@zuccaro.com', empresa_id: 'emp-1', perfil_acesso_id: 'p1' },
      { id: 'u2', email: 'b@zuccaro.com', empresa_id: 'emp-1' },
    ];
    const empresas = [{ id: 'emp-1', nome_fantasia: 'Zuccaro Matriz' }];
    const auditorias = [
      { id: 'a1', acao: 'Bloqueio', entidade: 'PerfilAcesso', usuario: 'João', descricao: 'Tentativa não autorizada', empresa_nome: 'Zuccaro Matriz', data_hora: '2026-12-25T12:00:00Z' },
    ];

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={qc}>
        <UserProvider>
          <div>
            <RBACStatsBar perfis={perfis} usuarios={usuarios} usuariosPerfil={[{ usuario_id: 'u1', ativo: true }]} />
            <RBACDashboard />
            <CoberturaMultiempresa usuarios={usuarios} perfis={perfis} empresas={empresas} />
            <IAAccessAnalyzer perfis={perfis} usuarios={usuarios} podeAnalisar={true} />
            <AccessAuditTimeline auditorias={auditorias} />
            <div data-testid="readonly">
              <IAAccessAnalyzer perfis={perfis} usuarios={usuarios} podeAnalisar={false} />
            </div>
          </div>
        </UserProvider>
      </QueryClientProvider>
    );
  `);

  assert.match(dom, /Cobertura RBAC/);
  assert.match(dom, /50%/);
  assert.match(dom, /Mapa de Permissões RBAC/);
  assert.match(dom, /Zuccaro Matriz/);
  assert.match(dom, /1 sem perfil/);
  assert.match(dom, /IA — Análise de Riscos de Acesso/);
  assert.match(dom, /Tentativa não autorizada/);
  assert.match(dom, /data-testid="readonly".*disabled=""/s);
});
