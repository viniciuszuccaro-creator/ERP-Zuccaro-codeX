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
    import AccessReviewExplanation from '@/components/administracao-sistema/gestao-acessos/AccessReviewExplanation';
    import { HTTP_CONTEXT_CHANGED, persistErpHttpSession } from '@/api/erpHttpSession';

    const groupId = '11111111-1111-4111-8111-111111111111';
    const actorId = '22222222-2222-4222-8222-222222222222';
    const companyA = '33333333-3333-4333-8333-333333333333';
    const companyB = '44444444-4444-4444-8444-444444444444';

    function ReviewScenario() {
      const [empresaId, setEmpresaId] = React.useState(companyA);
      React.useEffect(() => {
        const originalFetch = window.fetch;
        const scope = document.getElementById('review-fixture');
        const save = empresaId => persistErpHttpSession({
          accessToken: 'synthetic-test-token', groupId, actorId, empresaId,
          empresas: [{ id: empresaId, group_id: groupId, status: 'Ativa' }],
        });
        save(companyA);
        let attemptsInCompanyB = 0;
        let attemptsInCompanyA = 0;
        window.fetch = async (url, options) => {
          if (!String(url).endsWith('/api/v1/ia/revisao-acessos')) return originalFetch(url, options);
          const headers = new Headers(options.headers);
          if (headers.get('x-empresa-id') === companyB) {
            attemptsInCompanyB += 1;
            if (attemptsInCompanyB === 1) {
              return Response.json({ error: { message: 'Detalhe privado do provedor simulado' } }, { status: 503 });
            }
            return Response.json({ data: { resumo: 'Resumo do novo contexto sintético.' } });
          }
          attemptsInCompanyA += 1;
          if (attemptsInCompanyA > 1) {
            return new Promise(resolve => {
              setTimeout(() => {
                const cancel = [...scope.querySelectorAll('button')].find(button => button.textContent.includes('Cancelar explicação'));
                cancel?.click();
                scope.dataset.manualAbort = String(options.signal.aborted);
                resolve(Response.json({ data: { resumo: 'Resumo cancelado sintético.' } }));
              }, 30);
            });
          }
          return new Promise(resolve => {
            setTimeout(() => {
              scope.dataset.loadingAnnouncement = scope.querySelector('p[role="status"]')?.textContent;
              save(companyB);
              window.dispatchEvent(new Event(HTTP_CONTEXT_CHANGED));
              setEmpresaId(companyB);
              scope.dataset.previousAborted = String(options.signal.aborted);
              resolve(Response.json({ data: { resumo: 'Resumo atrasado do contexto anterior.' } }));
              setTimeout(() => {
                scope.querySelector('button').click();
              }, 80);
            }, 50);
          });
        };
        const observeReview = new MutationObserver(() => {
          const alert = scope.querySelector('[role="alert"]');
          if (alert && !scope.dataset.providerErrorSanitized) {
            scope.dataset.providerErrorSanitized = String(
              alert.textContent === 'A explicação por IA está indisponível para este contexto.'
            );
            scope.querySelector('button').click();
          }
          if (scope.textContent.includes('Resumo do novo contexto sintético')) {
            observeReview.disconnect();
            scope.dataset.currentSummarySeen = 'true';
            save(companyA);
            window.dispatchEvent(new Event(HTTP_CONTEXT_CHANGED));
            setEmpresaId(companyA);
            setTimeout(() => scope.querySelector('button').click(), 80);
          }
        });
        observeReview.observe(scope, { childList: true, subtree: true, characterData: true });
        const start = setTimeout(() => scope.querySelector('button').click(), 50);
        return () => {
          observeReview.disconnect();
          clearTimeout(start);
          window.fetch = originalFetch;
        };
      }, []);
      return <div id="review-fixture"><AccessReviewExplanation groupId={groupId} empresaId={empresaId} actorId={actorId} /></div>;
    }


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
            <ReviewScenario />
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
    assert.match(stdout, /<input[^>]+aria-label="Buscar evento de auditoria"/);
    assert.match(stdout, /Automação Inteligente de Acessos/);
    assert.match(stdout, /Mapa de Cobertura RBAC/);
    assert.match(stdout, /Governança de Acessos/);
    assert.match(stdout, /Checklist do Plano de Melhoria/);
    assert.match(stdout, /Roadmap de Maturidade de Acessos/);
    assert.match(stdout, /data-loading-announcement="Gerando explicação por IA…"/);
    assert.match(stdout, /data-previous-aborted="true"/);
    assert.match(stdout, /data-provider-error-sanitized="true"/);
    assert.match(stdout, /data-current-summary-seen="true"/);
    assert.match(stdout, /data-manual-abort="true"/);
    assert.doesNotMatch(stdout, /Resumo cancelado sintético/);
    assert.doesNotMatch(stdout, /Resumo do novo contexto sintético/);
    assert.doesNotMatch(stdout, /Resumo atrasado do contexto anterior/);
    assert.match(stdout, /Matriz de Risco de Acessos/);
    assert.match(stdout, /Cobertura RBAC por Empresa/);
    assert.match(stdout, /IA — Análise de Riscos de Acesso/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
