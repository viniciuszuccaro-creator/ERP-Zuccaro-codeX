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

test('ValidacaoCertificadoNFe valida RBAC, contexto, escopo grupo/empresa, troca de empresa e callback em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar instalado no ambiente');

  const entrySource = `
    import React, { useEffect, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import ValidacaoCertificadoNFe from '@/components/fiscal/ValidacaoCertificadoNFe.jsx';

    const EMP_A = { id: 'emp-A', nome_fantasia: 'Zuccaro SP' };
    const EMP_B = { id: 'emp-B', nome_fantasia: 'Zuccaro RJ' };
    const CFG_FISCAL_A = { empresa_id: 'emp-A', group_id: 'grp-1', cnpj_emitente: '12345678000199', serie_nfe: '1' };
    const CFG_SIS_A = { empresa_id: 'emp-A', group_id: 'grp-1', integracao_nfe: { ativo: true, tem_api_key: true } };
    const CERT_A1_A = { empresa_id: 'emp-A', group_id: 'grp-1', status: 'ativo', valido: true, expires_at: '2027-12-31T23:59:59Z' };

    function Harness() {
      const [empTroca, setEmpTroca] = useState(EMP_A);
      const [permPerda, setPermPerda] = useState(true);
      const [loadPerda, setLoadPerda] = useState(false);
      const [statusLog, setStatusLog] = useState([]);
      const [statusPerdaLog, setStatusPerdaLog] = useState([]);
      const [configClicks, setConfigClicks] = useState([]);

      useEffect(() => {
        const t = setTimeout(() => {
          document.querySelector('[data-testid="cenario-troca"] [data-testid="validacao-nfe-btn-fechar"]')?.click();
          document.querySelector('[data-testid="cenario-pendente"] [data-testid="validacao-nfe-btn-configurar"]')?.click();
          setTimeout(() => {
            setEmpTroca(EMP_B);
            setPermPerda(false);
            setTimeout(() => {
              setPermPerda(true);
              setLoadPerda(true);
              setTimeout(() => {
                document.body.setAttribute('data-harness-ready', 'true');
              }, 60);
            }, 40);
          }, 40);
        }, 50);
        return () => clearTimeout(t);
      }, []);

      return (
        <div className="space-y-4 p-2">
          <div data-testid="cenario-bloqueado">
            <ValidacaoCertificadoNFe empresaAtual={EMP_A} grupoAtual={{ id: 'grp-1' }} configFiscal={CFG_FISCAL_A} configSistema={CFG_SIS_A} certificadoA1={CERT_A1_A} />
          </div>

          <div data-testid="cenario-sem-ctx">
            <ValidacaoCertificadoNFe permitido={true} empresaAtual={null} grupoAtual={{ id: 'grp-1' }} configFiscal={CFG_FISCAL_A} configSistema={CFG_SIS_A} certificadoA1={CERT_A1_A} />
          </div>

          <div data-testid="cenario-indisp">
            <ValidacaoCertificadoNFe permitido={true} empresaAtual={EMP_A} grupoAtual={{ id: 'grp-1' }} erroCarregamento={true} />
          </div>

          <div data-testid="cenario-inativo">
            <ValidacaoCertificadoNFe
              permitido={true}
              empresaAtual={EMP_A}
              grupoAtual={{ id: 'grp-1' }}
              configFiscal={CFG_FISCAL_A}
              configSistema={{ empresa_id: 'emp-A', group_id: 'grp-1', integracao_nfe: { ativo: false, tem_api_key: true } }}
              certificadoA1={CERT_A1_A}
            />
          </div>

          <div data-testid="cenario-sem-a1">
            <ValidacaoCertificadoNFe
              permitido={true}
              empresaAtual={EMP_A}
              grupoAtual={{ id: 'grp-1' }}
              configFiscal={CFG_FISCAL_A}
              configSistema={CFG_SIS_A}
              certificadoA1={null}
            />
          </div>

          <div data-testid="cenario-escopo-div">
            <ValidacaoCertificadoNFe
              permitido={true}
              empresaAtual={EMP_A}
              grupoAtual={{ id: 'grp-1' }}
              configFiscal={{ ...CFG_FISCAL_A, group_id: 'grp-1', grupo_id: 'grp-2' }}
              configSistema={CFG_SIS_A}
              certificadoA1={CERT_A1_A}
            />
          </div>

          <div data-testid="cenario-pendente">
            <ValidacaoCertificadoNFe
              permitido={true}
              podeConfigurar={true}
              empresaAtual={EMP_A}
              grupoAtual={{ id: 'grp-1' }}
              configFiscal={{ empresa_id: 'emp-A', group_id: 'grp-1', cnpj_emitente: '12345678000199' }}
              configSistema={null}
              onConfigurar={(ctx) => setConfigClicks((prev) => [...prev, ctx])}
            />
          </div>

          <div data-testid="cenario-ok">
            <ValidacaoCertificadoNFe
              permitido={true}
              empresaAtual={EMP_A}
              grupoAtual={{ id: 'grp-1' }}
              configFiscal={CFG_FISCAL_A}
              configSistema={CFG_SIS_A}
              certificadoA1={CERT_A1_A}
              onConfigurado={(ok, ctx) => setStatusLog((prev) => [...prev, { ok, ctx }])}
            />
          </div>

          <div data-testid="cenario-perda-validacao">
            <ValidacaoCertificadoNFe
              permitido={permPerda}
              isLoading={loadPerda}
              empresaAtual={EMP_A}
              grupoAtual={{ id: 'grp-1' }}
              configFiscal={CFG_FISCAL_A}
              configSistema={CFG_SIS_A}
              certificadoA1={CERT_A1_A}
              onConfigurado={(ok) => setStatusPerdaLog((prev) => [...prev, ok])}
            />
          </div>

          <div data-testid="cenario-troca">
            <ValidacaoCertificadoNFe
              permitido={true}
              empresaAtual={empTroca}
              grupoAtual={{ id: 'grp-1' }}
              configFiscal={CFG_FISCAL_A}
              configSistema={CFG_SIS_A}
              certificadoA1={CERT_A1_A}
            />
          </div>

          <div data-testid="cenario-cofre-ok">
            <ValidacaoCertificadoNFe
              permitido={true}
              empresaAtual={EMP_A}
              grupoAtual={{ id: 'grp-1' }}
              configFiscal={CFG_FISCAL_A}
              configSistema={CFG_SIS_A}
              certificadoA1={{
                id: '11111111-1111-4111-8111-111111111111',
                fingerprint: 'a'.repeat(64),
                state: 'ACTIVE',
                validFrom: '2025-01-01T00:00:00Z',
                validTo: '2029-12-31T23:59:59Z',
                revision: '1',
                trustStoreVersion: 'v1',
              }}
            />
          </div>

          <div data-testid="cenario-cofre-vencido">
            <ValidacaoCertificadoNFe
              permitido={true}
              empresaAtual={EMP_A}
              grupoAtual={{ id: 'grp-1' }}
              configFiscal={CFG_FISCAL_A}
              configSistema={CFG_SIS_A}
              certificadoA1={{
                id: '22222222-2222-4222-8222-222222222222',
                fingerprint: 'b'.repeat(64),
                state: 'ACTIVE',
                validFrom: '2023-01-01T00:00:00Z',
                validTo: '2024-01-01T00:00:00Z',
                revision: '1',
                trustStoreVersion: 'v1',
              }}
            />
          </div>

          <div data-testid="cenario-registro-outro-escopo">
            <ValidacaoCertificadoNFe
              permitido={true}
              empresaAtual={EMP_A}
              grupoAtual={{ id: 'grp-1' }}
              configFiscal={CFG_FISCAL_A}
              configSistema={CFG_SIS_A}
              certificadoA1={{
                configurado: true,
                registro: { empresa_id: 'emp-B', group_id: 'grp-2' },
              }}
            />
          </div>

          <span data-testid="status-json">{JSON.stringify(statusLog)}</span>
          <span data-testid="status-perda-json">{JSON.stringify(statusPerdaLog)}</span>
          <span data-testid="clicks-json">{JSON.stringify(configClicks)}</span>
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
    assert.match(dom, /data-testid="validacao-nfe-bloqueado"/);
    assert.match(dom, /data-testid="validacao-nfe-contexto-incompleto"/);
    assert.match(dom, /data-testid="validacao-nfe-indisponivel"/);

    const inativoMatch = dom.match(/data-testid="cenario-inativo">([\s\S]*?)data-testid="cenario-sem-a1"/)?.[1] || '';
    assert.match(inativoMatch, /data-testid="validacao-nfe-pendente"/);
    assert.doesNotMatch(inativoMatch, /data-testid="validacao-nfe-ok"/);

    const semA1Match = dom.match(/data-testid="cenario-sem-a1">([\s\S]*?)data-testid="cenario-escopo-div"/)?.[1] || '';
    assert.match(semA1Match, /data-testid="validacao-nfe-pendente"/);
    assert.doesNotMatch(semA1Match, /data-testid="validacao-nfe-ok"/);

    const escopoMatch = dom.match(/data-testid="cenario-escopo-div">([\s\S]*?)data-testid="cenario-pendente"/)?.[1] || '';
    assert.match(escopoMatch, /data-testid="validacao-nfe-pendente"/);
    assert.doesNotMatch(escopoMatch, /data-testid="validacao-nfe-ok"/);

    const okMatch = dom.match(/data-testid="cenario-ok">([\s\S]*?)data-testid="cenario-perda-validacao"/)?.[1] || '';
    assert.match(okMatch, /data-testid="validacao-nfe-ok"/);
    assert.match(okMatch, /Zuccaro SP/);

    const trocaMatch = dom.match(/data-testid="cenario-troca">([\s\S]*?)data-testid="cenario-cofre-ok"/)?.[1] || '';
    assert.match(trocaMatch, /data-testid="validacao-nfe-pendente"/);

    const cofreOkMatch = dom.match(/data-testid="cenario-cofre-ok">([\s\S]*?)data-testid="cenario-cofre-vencido"/)?.[1] || '';
    assert.match(cofreOkMatch, /data-testid="validacao-nfe-ok"/);

    const cofreVencidoMatch = dom.match(/data-testid="cenario-cofre-vencido">([\s\S]*?)data-testid="cenario-registro-outro-escopo"/)?.[1] || '';
    assert.match(cofreVencidoMatch, /data-testid="validacao-nfe-pendente"/);
    assert.doesNotMatch(cofreVencidoMatch, /data-testid="validacao-nfe-ok"/);

    const regOutroEscopoMatch = dom.match(/data-testid="cenario-registro-outro-escopo">([\s\S]*?)data-testid="status-json"/)?.[1] || '';
    assert.match(regOutroEscopoMatch, /data-testid="validacao-nfe-pendente"/);
    assert.doesNotMatch(regOutroEscopoMatch, /data-testid="validacao-nfe-ok"/);

    const clicksMatch = dom.match(/data-testid="clicks-json">([^<]*)<\/span>/);
    assert.ok(clicksMatch, 'clicks-json presente');
    assert.deepEqual(JSON.parse(clicksMatch[1]), [{ empresa_id: 'emp-A', group_id: 'grp-1' }]);

    const statusMatch = dom.match(/data-testid="status-json">([^<]*)<\/span>/);
    assert.ok(statusMatch, 'status-json presente');
    const statuses = JSON.parse(statusMatch[1]);
    assert.deepEqual(statuses[statuses.length - 1], { ok: true, ctx: { empresa_id: 'emp-A', group_id: 'grp-1' } });

    const perdaMatch = dom.match(/data-testid="status-perda-json">([^<]*)<\/span>/);
    assert.ok(perdaMatch, 'status-perda-json presente');
    const perdas = JSON.parse(perdaMatch[1]);
    assert.equal(perdas[0], true);
    assert.equal(perdas[perdas.length - 1], false);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
