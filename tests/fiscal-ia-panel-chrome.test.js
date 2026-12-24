import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);

function resolveChromeBinary() {
  const candidates = [
    process.env.CHROME_BIN,
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);
  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
}

test('FiscalIAPanel valida RBAC, contexto, escopo grupo/empresa, regime/CBS-IBS e resposta tardia em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar instalado no ambiente');

  const entrySource = `
    import React, { useEffect, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import FiscalIAPanel from '@/components/fiscal/FiscalIAPanel.jsx';

    const EMP_A = { id: 'emp-A', regime_tributario: 'Lucro Presumido', regime_vigencia: '01/01/2026 a 31/12/2026' };
    const EMP_B = { id: 'emp-B', regime_tributario: 'Simples Nacional', regime_vigencia: '01/01/2026 a 31/12/2026' };
    const NOTAS = [
      { id: 'n1', status: 'Autorizada', valor_total: 1500, empresa_id: 'emp-A', group_id: 'grp-1', grupo_id: 'grp-1' },
      { id: 'n-fat-a', status: 'Autorizada', valor_total: 200, empresa_faturamento_id: 'emp-A', group_id: 'grp-1' },
      { id: 'n-fat-aa', status: 'Autorizada', valor_total: 300, empresa_id: 'emp-A', empresa_faturamento_id: 'emp-A', group_id: 'grp-1' },
      { id: 'n-fat-ab', status: 'Autorizada', valor_total: 77777, empresa_id: 'emp-A', empresa_faturamento_id: 'emp-B', group_id: 'grp-1' },
      { id: 'n2', status: 'Rejeitada', valor_total: 300, empresa_id: 'emp-A', group_id: 'grp-1', grupo_id: 'grp-1' },
      { id: 'n-outro-grp', status: 'Autorizada', valor_total: 99999, empresa_id: 'emp-A', group_id: 'grp-1', grupo_id: 'grp-2' },
      { id: 'n-outra-emp', status: 'Autorizada', valor_total: 88888, empresa_id: 'emp-B', group_id: 'grp-1' },
    ];

    function Harness() {
      const [empTroca, setEmpTroca] = useState(EMP_A);
      const [resumoTroca, setResumoTroca] = useState({
        empresa_id: 'emp-A',
        group_id: 'grp-1',
        finalidade_operacao: 'Revenda A',
        consumidor_final: false,
        tipo_contribuinte: '1 - Contribuinte',
        cbs_valor: 9.0,
        ibs_valor: 1.0,
      });

      useEffect(() => {
        const t = setTimeout(() => {
          document.querySelector('[data-testid="cenario-ativo"] [data-testid="fiscal-ia-btn-analisar"]')?.click();
          document.querySelector('[data-testid="cenario-troca-tardia"] [data-testid="fiscal-ia-btn-analisar"]')?.click();
          setTimeout(() => {
            setEmpTroca(EMP_B);
            setTimeout(() => {
              const trocaBox = document.querySelector('[data-testid="cenario-troca-tardia"]');
              const temFinalidade = Boolean(trocaBox?.querySelector('[data-testid="fiscal-ia-finalidade"]'));
              const temPendente = Boolean(trocaBox?.querySelector('[data-testid="fiscal-ia-resumo-pendente"]'));
              document.body.setAttribute('data-troca-sem-resumo-b-oculto', String(!temFinalidade && temPendente));
              setTimeout(() => {
                setResumoTroca({
                  empresa_id: 'emp-B',
                  group_id: 'grp-1',
                  finalidade_operacao: 'Uso/Consumo B',
                  consumidor_final: true,
                  tipo_contribuinte: '9 - Não Contribuinte',
                });
                setTimeout(() => {
                  document.body.setAttribute('data-harness-ready', 'true');
                }, 80);
              }, 80);
            }, 30);
          }, 25);
        }, 50);
        return () => clearTimeout(t);
      }, []);

      return (
        <div className="space-y-4 p-2">
          <div data-testid="cenario-bloqueado">
            <FiscalIAPanel empresaAtual={EMP_A} grupoAtual={{ id: 'grp-1' }} notas={NOTAS} />
          </div>

          <div data-testid="cenario-sem-ctx">
            <FiscalIAPanel permitido={true} empresaAtual={null} grupoAtual={{ id: 'grp-1' }} notas={NOTAS} />
          </div>

          <div data-testid="cenario-indisp">
            <FiscalIAPanel permitido={true} empresaAtual={EMP_A} grupoAtual={{ id: 'grp-1' }} notas={null} />
          </div>

          <div data-testid="cenario-invalido">
            <FiscalIAPanel
              permitido={true}
              empresaAtual={EMP_A}
              grupoAtual={{ id: 'grp-1' }}
              notas={[{ id: 'n-inv', status: 'Autorizada', valor_total: '0x10', empresa_id: 'emp-A', group_id: 'grp-1' }]}
              resumoFiscal={{
                empresa_id: 'emp-A',
                group_id: 'grp-1',
                finalidade_operacao: 'Uso/Consumo',
                consumidor_final: true,
                tipo_contribuinte: '9 - Não Contribuinte',
                cbs_ibs_status: 'indisponivel',
              }}
            />
          </div>

          <div data-testid="cenario-resumo-outro-grupo">
            <FiscalIAPanel
              permitido={true}
              empresaAtual={EMP_A}
              grupoAtual={{ id: 'grp-1' }}
              notas={NOTAS}
              resumoFiscal={{
                empresa_id: 'emp-A',
                group_id: 'grp-2',
                finalidade_operacao: 'VAZOU_OUTRO_GRUPO',
                consumidor_final: true,
                tipo_contribuinte: '9 - Não Contribuinte',
                cbs_valor: 5.0,
                ibs_valor: 2.0,
              }}
            />
          </div>

          <div data-testid="cenario-resumo-fat-ab">
            <FiscalIAPanel
              permitido={true}
              empresaAtual={EMP_A}
              grupoAtual={{ id: 'grp-1' }}
              notas={NOTAS}
              resumoFiscal={{
                empresa_id: 'emp-A',
                empresa_faturamento_id: 'emp-B',
                group_id: 'grp-1',
                finalidade_operacao: 'VAZOU_FAT_AB',
                consumidor_final: true,
                tipo_contribuinte: '9 - Não Contribuinte',
              }}
            />
          </div>

          <div data-testid="cenario-ativo">
            <FiscalIAPanel
              permitido={true}
              podeAnalisar={true}
              empresaAtual={EMP_A}
              grupoAtual={{ id: 'grp-1' }}
              notas={NOTAS}
              resumoFiscal={{
                empresa_id: 'emp-A',
                group_id: 'grp-1',
                finalidade_operacao: 'Revenda',
                consumidor_final: false,
                tipo_contribuinte: '1 - Contribuinte',
                cbs_valor: 9.0,
                ibs_valor: 1.0,
              }}
              onAnalisar={async () => ({
                insights: [{ tipo: 'oportunidade', titulo: 'Crédito PIS/COFINS', descricao: 'Operação de revenda validada.' }],
              })}
            />
          </div>

          <div data-testid="cenario-troca-tardia">
            <FiscalIAPanel
              permitido={true}
              podeAnalisar={true}
              empresaAtual={empTroca}
              grupoAtual={{ id: 'grp-1' }}
              notas={NOTAS}
              resumoFiscal={resumoTroca}
              onAnalisar={async () => {
                await new Promise((r) => setTimeout(r, 90));
                return { insights: [{ tipo: 'risco', titulo: 'VAZOU_RESPOSTA_A', descricao: 'Nao deve aparecer em B' }] };
              }}
            />
          </div>
        </div>
      );
    }

    const root = createRoot(document.getElementById('root'));
    root.render(<Harness />);
  `;

  const built = await esbuild.build({
    stdin: {
      contents: entrySource,
      resolveDir: process.cwd(),
      loader: 'jsx',
    },
    bundle: true,
    format: 'esm',
    jsx: 'automatic',
    write: false,
    alias: { '@': path.resolve('src') },
    define: { 'import.meta.env': '{}' },
  });

  const jsBundle = built.outputFiles[0].text;
  const server = http.createServer((req, res) => {
    if (req.url === '/app.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(jsBundle);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>');
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(
      chromeBin,
      [
        '--headless',
        '--disable-gpu',
        '--no-sandbox',
        '--virtual-time-budget=3000',
        '--dump-dom',
        `http://127.0.0.1:${port}/`,
      ],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    );

    assert.match(dom, /data-harness-ready="true"/);
    assert.match(dom, /data-testid="fiscal-ia-bloqueado"/);
    assert.match(dom, /data-testid="fiscal-ia-contexto-incompleto"/);
    assert.match(dom, /data-testid="fiscal-ia-indisponivel"/);

    const invMatch = dom.match(/data-testid="cenario-invalido">([\s\S]*?)data-testid="cenario-resumo-outro-grupo"/)?.[1] || '';
    assert.match(invMatch, /data-testid="fiscal-ia-faturado"[^>]*>—</);
    assert.match(invMatch, /Indisponível/);
    assert.match(invMatch, /Uso\/Consumo/);
    assert.doesNotMatch(invMatch, /0x10|NaN/);

    const outroGrpMatch = dom.match(/data-testid="cenario-resumo-outro-grupo">([\s\S]*?)data-testid="cenario-resumo-fat-ab"/)?.[1] || '';
    assert.match(outroGrpMatch, /data-testid="fiscal-ia-resumo-pendente"/);
    assert.doesNotMatch(outroGrpMatch, /VAZOU_OUTRO_GRUPO|fiscal-ia-finalidade|fiscal-ia-cbs-ibs/);

    const fatAbMatch = dom.match(/data-testid="cenario-resumo-fat-ab">([\s\S]*?)data-testid="cenario-ativo"/)?.[1] || '';
    assert.match(fatAbMatch, /data-testid="fiscal-ia-resumo-pendente"/);
    assert.doesNotMatch(fatAbMatch, /VAZOU_FAT_AB|fiscal-ia-finalidade|fiscal-ia-cbs-ibs/);

    const ativoMatch = dom.match(/data-testid="cenario-ativo">([\s\S]*?)data-testid="cenario-troca-tardia"/)?.[1] || '';
    assert.match(ativoMatch, /Lucro Presumido/);
    assert.match(ativoMatch, /Revenda/);
    assert.match(ativoMatch, /data-testid="fiscal-ia-autorizadas"[^>]*>3</);
    assert.match(ativoMatch, /data-testid="fiscal-ia-rejeitadas"[^>]*>1</);
    assert.match(ativoMatch, /2\.000,00/);
    assert.match(ativoMatch, /9,00.*1,00/);
    assert.match(ativoMatch, /Crédito PIS\/COFINS/);
    assert.doesNotMatch(ativoMatch, /99\.999|88\.888|77\.777/);

    assert.match(dom, /data-troca-sem-resumo-b-oculto="true"/);
    const trocaMatch = dom.match(/data-testid="cenario-troca-tardia">([\s\S]*)$/)?.[1] || '';
    assert.match(trocaMatch, /Simples Nacional/);
    assert.match(trocaMatch, /Uso\/Consumo B/);
    assert.match(trocaMatch, /Ainda não calculado/);
    assert.doesNotMatch(trocaMatch, /VAZOU_RESPOSTA_A|Revenda A/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
