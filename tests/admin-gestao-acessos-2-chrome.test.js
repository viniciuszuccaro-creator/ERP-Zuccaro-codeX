import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { renderChromeDom } from './helpers/adminChrome.js';
import esbuild from 'esbuild';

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

  const dom = await renderChromeDom({
    bundle: fs.readFileSync(outJs, 'utf8'),
    readySelector: '#root',
    readyText: 'IA — Análise de Riscos de Acesso',
    tmpDir,
  });
  assert.match(dom, /Plano de Ação Operacional/);
  assert.match(dom, /Auditoria de Acessos/);
  assert.match(dom, /Automação Inteligente de Acessos/);
  assert.match(dom, /Mapa de Cobertura RBAC/);
  assert.match(dom, /Governança de Acessos/);
  assert.match(dom, /Checklist do Plano de Melhoria/);
  assert.match(dom, /Roadmap de Maturidade de Acessos/);
  assert.match(dom, /Matriz de Risco de Acessos/);
  assert.match(dom, /Cobertura RBAC por Empresa/);
  assert.match(dom, /IA — Análise de Riscos de Acesso/);
});
