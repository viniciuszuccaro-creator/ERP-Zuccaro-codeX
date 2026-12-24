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
    const CFG_SIS_A = { empresa_id: 'emp-A', group_id: 'grp-1', integracao_nfe: { tem_api_key: true } };

    function Harness() {
      const [empTroca, setEmpTroca] = useState(EMP_A);
      const [statusLog, setStatusLog] = useState([]);
      const [configClicks, setConfigClicks] = useState([]);

      useEffect(() => {
        const t = setTimeout(() => {
          document.querySelector('[data-testid="cenario-troca"] [data-testid="validacao-nfe-btn-fechar"]')?.click();
          document.querySelector('[data-testid="cenario-pendente"] [data-testid="validacao-nfe-btn-configurar"]')?.click();
          setTimeout(() => {
            setEmpTroca(EMP_B);
            setTimeout(() => {
              document.body.setAttribute('data-harness-ready', 'true');
            }, 60);
          }, 40);
        }, 50);
        return () => clearTimeout(t);
      }, []);

      return (
        <div className="space-y-4 p-2">
          <div data-testid="cenario-bloqueado">
            <ValidacaoCertificadoNFe empresaAtual={EMP_A} grupoAtual={{ id: 'grp-1' }} configFiscal={CFG_FISCAL_A} configSistema={CFG_SIS_A} />
          </div>

          <div data-testid="cenario-sem-ctx">
            <ValidacaoCertificadoNFe permitido={true} empresaAtual={null} grupoAtual={{ id: 'grp-1' }} configFiscal={CFG_FISCAL_A} configSistema={CFG_SIS_A} />
          </div>

          <div data-testid="cenario-indisp">
            <ValidacaoCertificadoNFe permitido={true} empresaAtual={EMP_A} grupoAtual={{ id: 'grp-1' }} erroCarregamento={true} />
          </div>

          <div data-testid="cenario-escopo-div">
            <ValidacaoCertificadoNFe
              permitido={true}
              empresaAtual={EMP_A}
              grupoAtual={{ id: 'grp-1' }}
              configFiscal={{ ...CFG_FISCAL_A, group_id: 'grp-1', grupo_id: 'grp-2' }}
              configSistema={CFG_SIS_A}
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
              onConfigurado={(ok, ctx) => setStatusLog((prev) => [...prev, { ok, ctx }])}
            />
          </div>

          <div data-testid="cenario-troca">
            <ValidacaoCertificadoNFe
              permitido={true}
              empresaAtual={empTroca}
              grupoAtual={{ id: 'grp-1' }}
              configFiscal={CFG_FISCAL_A}
              configSistema={CFG_SIS_A}
            />
          </div>

          <span data-testid="status-json">{JSON.stringify(statusLog)}</span>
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

    const escopoMatch = dom.match(/data-testid="cenario-escopo-div">([\s\S]*?)data-testid="cenario-pendente"/)?.[1] || '';
    assert.match(escopoMatch, /data-testid="validacao-nfe-pendente"/);
    assert.doesNotMatch(escopoMatch, /data-testid="validacao-nfe-ok"/);

    const okMatch = dom.match(/data-testid="cenario-ok">([\s\S]*?)data-testid="cenario-troca"/)?.[1] || '';
    assert.match(okMatch, /data-testid="validacao-nfe-ok"/);
    assert.match(okMatch, /Zuccaro SP/);

    const trocaMatch = dom.match(/data-testid="cenario-troca">([\s\S]*?)data-testid="status-json"/)?.[1] || '';
    assert.match(trocaMatch, /data-testid="validacao-nfe-pendente"/);

    const clicksMatch = dom.match(/data-testid="clicks-json">([^<]*)<\/span>/);
    assert.ok(clicksMatch, 'clicks-json presente');
    assert.deepEqual(JSON.parse(clicksMatch[1]), [{ empresa_id: 'emp-A', group_id: 'grp-1' }]);

    const statusMatch = dom.match(/data-testid="status-json">([^<]*)<\/span>/);
    assert.ok(statusMatch, 'status-json presente');
    const statuses = JSON.parse(statusMatch[1]);
    assert.deepEqual(statuses[statuses.length - 1], { ok: true, ctx: { empresa_id: 'emp-A', group_id: 'grp-1' } });
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
