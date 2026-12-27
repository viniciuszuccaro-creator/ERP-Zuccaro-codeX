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

test('gestao-acessos parte 2 renderiza em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'admin-ga2-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import AccessActionPlan from '@/components/administracao-sistema/gestao-acessos/AccessActionPlan';
    import AccessAuditTimeline from '@/components/administracao-sistema/gestao-acessos/AccessAuditTimeline';
    import AccessAutomationPanel from '@/components/administracao-sistema/gestao-acessos/AccessAutomationPanel';
    import AccessCoverageMap from '@/components/administracao-sistema/gestao-acessos/AccessCoverageMap';
    import AccessGovernancePanel from '@/components/administracao-sistema/gestao-acessos/AccessGovernancePanel';
    import AccessImprovementChecklist from '@/components/administracao-sistema/gestao-acessos/AccessImprovementChecklist';
    import AccessMaturityRoadmap from '@/components/administracao-sistema/gestao-acessos/AccessMaturityRoadmap';
    import AccessRiskMatrix from '@/components/administracao-sistema/gestao-acessos/AccessRiskMatrix';
    import CoberturaMultiempresa from '@/components/administracao-sistema/gestao-acessos/CoberturaMultiempresa';
    import IAAccessAnalyzer from '@/components/administracao-sistema/gestao-acessos/IAAccessAnalyzer';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });
    const perfis = [{ id: 'p1', nome_perfil: 'Gerente', nivel_perfil: 'Gerencial', ativo: true, permissoes: { Comercial: ['ver', 'aprovar'] } }];
    const usuarios = [{ id: 'u1', email: 'g@z.com', perfil_acesso_id: 'p1', empresa_id: 'e1' }];
    const empresas = [{ id: 'e1', nome_fantasia: 'Zuccaro Matriz' }];
    const auditorias = [{ id: 'a1', acao: 'Criação', entidade: 'PerfilAcesso', usuario: 'Admin', descricao: 'Criou perfil' }];
    const accessScope = { scope: 'empresa', scopeKey: 'e1', contextoValido: true, groupId: 'g1', empresaId: 'e1' };

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <div className="p-4 space-y-6">
            <AccessActionPlan perfis={perfis} usuarios={usuarios} />
            <AccessAuditTimeline auditorias={auditorias} />
            <AccessAutomationPanel accessScope={accessScope} />
            <AccessCoverageMap perfis={perfis} />
            <AccessGovernancePanel perfis={perfis} usuarios={usuarios} empresas={empresas} accessScope={accessScope} />
            <AccessImprovementChecklist perfis={perfis} usuarios={usuarios} />
            <AccessMaturityRoadmap perfis={perfis} usuarios={usuarios} />
            <AccessRiskMatrix perfis={perfis} usuarios={usuarios} auditorias={auditorias} />
            <CoberturaMultiempresa perfis={perfis} usuarios={usuarios} empresas={empresas} />
            <IAAccessAnalyzer perfis={perfis} usuarios={usuarios} />
          </div>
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
    const { stdout } = await execFileAsync(process.env.CHROME_BIN || '/usr/bin/google-chrome', [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ], { timeout: 15_000 });
    assert.match(stdout, /Plano de Ação Operacional/);
    assert.match(stdout, /Auditoria de Acessos/);
    assert.match(stdout, /Automação Inteligente de Acessos/);
    assert.match(stdout, /Mapa de Cobertura RBAC/);
    assert.match(stdout, /Governança de Acessos/);
    assert.match(stdout, /Checklist do Plano de Melhoria/);
    assert.match(stdout, /Roadmap de Maturidade de Acessos/);
    assert.match(stdout, /Matriz de Risco de Acessos/);
    assert.match(stdout, /Cobertura RBAC por Empresa/);
    assert.match(stdout, /IA — Análise de Riscos de Acesso/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
