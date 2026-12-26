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
  const tmpDir = await fs.mkdtemp('/tmp/gestao-acessos-gov-chrome-');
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

test('administracao-sistema/gestao-acessos governança (8 painéis) renderizam com RBAC fail-closed no Chrome', async () => {
  const dom = await renderInChrome(`
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import AccessActionPlan from '@/components/administracao-sistema/gestao-acessos/AccessActionPlan';
    import AccessAutomationPanel from '@/components/administracao-sistema/gestao-acessos/AccessAutomationPanel';
    import AccessCoverageMap from '@/components/administracao-sistema/gestao-acessos/AccessCoverageMap';
    import AccessGovernancePanel from '@/components/administracao-sistema/gestao-acessos/AccessGovernancePanel';
    import AccessImprovementChecklist from '@/components/administracao-sistema/gestao-acessos/AccessImprovementChecklist';
    import AccessMaturityRoadmap from '@/components/administracao-sistema/gestao-acessos/AccessMaturityRoadmap';
    import AccessRiskMatrix from '@/components/administracao-sistema/gestao-acessos/AccessRiskMatrix';
    import AccessScopeSummary from '@/components/administracao-sistema/gestao-acessos/AccessScopeSummary';

    const perfis = [{ id: 'p1', nome_perfil: 'Financeiro', ativo: true, permissoes: {} }];
    const usuarios = [{ id: 'u1', email: 'a@zuccaro.com', perfil_acesso_id: 'p1' }];
    const empresas = [{ id: 'e1', nome_fantasia: 'Zuccaro Matriz' }];
    const scope = { contextoValido: true, scopeKey: 'emp-e1', groupId: 'g1', empresaId: 'e1' };

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={qc}>
        <UserProvider>
          <div>
            <AccessScopeSummary accessScope={scope} empresaAtual={empresas[0]} usuarios={usuarios} perfis={perfis} />
            <AccessGovernancePanel perfis={perfis} usuarios={usuarios} empresas={empresas} accessScope={scope} />
            <AccessRiskMatrix perfis={perfis} usuarios={usuarios} auditorias={[]} />
            <AccessCoverageMap perfis={perfis} />
            <AccessImprovementChecklist perfis={perfis} usuarios={usuarios} />
            <AccessMaturityRoadmap perfis={perfis} usuarios={usuarios} />
            <AccessActionPlan perfis={perfis} usuarios={usuarios} />
            <AccessAutomationPanel accessScope={scope} podeExecutar={true} />
            <div data-testid="readonly">
              <AccessAutomationPanel accessScope={scope} podeExecutar={false} />
            </div>
          </div>
        </UserProvider>
      </QueryClientProvider>
    );
  `);

  assert.match(dom, /Escopo de Governança/);
  assert.match(dom, /Zuccaro Matriz/);
  assert.match(dom, /Governança de Acessos/);
  assert.match(dom, /Matriz de Risco de Acessos/);
  assert.match(dom, /100% cobertura/);
  assert.match(dom, /Checklist do Plano de Melhoria/);
  assert.match(dom, /Roadmap de Maturidade de Acessos/);
  assert.match(dom, /Plano de Ação Operacional/);
  assert.match(dom, /Automação Inteligente de Acessos/);
  assert.match(dom, /data-testid="readonly".*disabled=""/s);
});
