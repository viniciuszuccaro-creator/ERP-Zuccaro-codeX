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

test('Abas de configuracao fiscal validam RBAC, contexto grupo/empresa e entradas estritas em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel para o teste real');

  const entrySource = `
    import React, { useEffect, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { TooltipProvider } from '@/components/ui/tooltip';
    import FiscalTabCertificado from '@/components/fiscal/config-fiscal/FiscalTabCertificado';
    import FiscalTabImpostos from '@/components/fiscal/config-fiscal/FiscalTabImpostos';
    import FiscalTabProvedor from '@/components/fiscal/config-fiscal/FiscalTabProvedor';
    import FiscalTabSeries from '@/components/fiscal/config-fiscal/FiscalTabSeries';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const ctxValido = { empresaAtual: { id: 'emp-1' }, grupoAtual: { id: 'grp-1' } };
    const ctxSemEmpresa = { empresaAtual: null, grupoAtual: { id: 'grp-1' } };

    function Harness() {
      const [certData, setCertData] = useState({
        certificado_tipo: 'A1',
        certificado_validade: '2027-12-31',
        certificado_configurado: true,
      });
      const [impData, setImpData] = useState({
        regime_tributario: 'Lucro Presumido',
        cfop_padrao_venda: '5102',
        cfop_padrao_devolucao: '5202',
        aliquota_icms_padrao: 18,
        aliquota_pis_padrao: 1.65,
        aliquota_cofins_padrao: 7.6,
      });
      const [provData, setProvData] = useState({
        ambiente_nfe: 'Homologação',
        provedor_nf: 'Focus NFe',
        api_url: 'https://api.focusnfe.com.br/v2',
        tem_api_key: true,
        emite_nfe: true,
      });
      const [seriesData, setSeriesData] = useState({
        serie_nfe: '1',
        proximo_numero_nfe: 10,
        serie_nfce: '1',
        proximo_numero_nfce: 1,
        serie_nfse: '1',
        proximo_numero_nfse: 1,
      });

      useEffect(() => {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        const setVal = (selector, val) => {
          const el = document.querySelector(selector);
          if (el) {
            setter.call(el, val);
            el.dispatchEvent(new Event('input', { bubbles: true }));
          }
        };

        const t = setTimeout(() => {
          // 1. Testar validacoes invalidas primeiro
          setVal('[data-testid="cenario-cert"] [data-testid="certificado-validade-input"]', '2026-02-31');
          setVal('[data-testid="cenario-imp"] [data-testid="impostos-aliquota-icms-input"]', '150');
          setVal('[data-testid="cenario-prov"] [data-testid="provedor-api-url-input"]', 'http://inseguro.local');
          setVal('[data-testid="cenario-series"] [data-testid="input-proximo_numero_nfe"]', '1.5');

          setTimeout(() => {
            document.body.setAttribute('data-cert-erro', String(Boolean(document.querySelector('[data-testid="certificado-erro-validade"]'))));
            document.body.setAttribute('data-imp-erro', String(Boolean(document.querySelector('[data-testid="fiscal-impostos-erro-validacao"]'))));
            document.body.setAttribute('data-prov-erro', String(Boolean(document.querySelector('[data-testid="provedor-erro-url"]'))));
            document.body.setAttribute('data-series-erro', String(Boolean(document.querySelector('[data-testid="fiscal-series-erro-validacao"]'))));

            // 2. Testar valores validos
            setVal('[data-testid="cenario-cert"] [data-testid="certificado-validade-input"]', '2028-06-30');
            setVal('[data-testid="cenario-imp"] [data-testid="impostos-aliquota-icms-input"]', '12.5');
            setVal('[data-testid="cenario-prov"] [data-testid="provedor-api-url-input"]', 'https://api.enotas.com.br/v2');
            setVal('[data-testid="cenario-series"] [data-testid="input-proximo_numero_nfe"]', '42');

            setTimeout(() => {
              document.body.setAttribute('data-harness-ready', 'true');
            }, 60);
          }, 60);
        }, 100);

        return () => clearTimeout(t);
      }, []);

      return (
        <QueryClientProvider client={queryClient}>
          <UserProvider>
            <TooltipProvider>
              <div data-testid="cenario-rbac-negado">
                <FiscalTabCertificado formData={certData} setFormData={setCertData} hasPermissionOverride={false} contextoOverride={ctxValido} />
                <FiscalTabImpostos formData={impData} setFormData={setImpData} hasPermissionOverride={false} contextoOverride={ctxValido} />
                <FiscalTabProvedor formData={provData} setFormData={setProvData} hasPermissionOverride={false} contextoOverride={ctxValido} />
                <FiscalTabSeries formData={seriesData} setFormData={setSeriesData} hasPermissionOverride={false} contextoOverride={ctxValido} />
              </div>
              <div data-testid="cenario-sem-contexto">
                <FiscalTabCertificado formData={certData} setFormData={setCertData} hasPermissionOverride={true} contextoOverride={ctxSemEmpresa} />
                <FiscalTabSeries formData={seriesData} setFormData={setSeriesData} hasPermissionOverride={true} contextoOverride={ctxSemEmpresa} />
              </div>
              <div data-testid="cenario-cert">
                <FiscalTabCertificado formData={certData} setFormData={setCertData} hasPermissionOverride={true} contextoOverride={ctxValido} />
                <span data-testid="cert-state">{JSON.stringify(certData)}</span>
              </div>
              <div data-testid="cenario-imp">
                <FiscalTabImpostos formData={impData} setFormData={setImpData} hasPermissionOverride={true} contextoOverride={ctxValido} />
                <span data-testid="imp-state">{JSON.stringify(impData)}</span>
              </div>
              <div data-testid="cenario-prov">
                <FiscalTabProvedor formData={provData} setFormData={setProvData} hasPermissionOverride={true} contextoOverride={ctxValido} />
                <span data-testid="prov-state">{JSON.stringify(provData)}</span>
              </div>
              <div data-testid="cenario-series">
                <FiscalTabSeries formData={seriesData} setFormData={setSeriesData} hasPermissionOverride={true} contextoOverride={ctxValido} />
                <span data-testid="series-state">{JSON.stringify(seriesData)}</span>
              </div>
            </TooltipProvider>
          </UserProvider>
        </QueryClientProvider>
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

    // RBAC fail-closed nas 4 abas
    assert.match(dom, /data-testid="fiscal-tab-certificado-rbac-bloqueado"/);
    assert.match(dom, /data-testid="fiscal-tab-impostos-rbac-bloqueado"/);
    assert.match(dom, /data-testid="fiscal-tab-provedor-rbac-bloqueado"/);
    assert.match(dom, /data-testid="fiscal-tab-series-rbac-bloqueado"/);

    // Contexto obrigatorio
    assert.match(dom, /data-testid="fiscal-tab-certificado-contexto-invalido"/);
    assert.match(dom, /data-testid="fiscal-tab-series-contexto-invalido"/);

    // Erros de validacao estrita capturados (nota: <input type="date"> no Chrome sanitiza 2026-02-31 para "", entao testamos erro de aliquota, URL http:// e numero fracionario)
    assert.match(dom, /data-imp-erro="true"/);
    assert.match(dom, /data-prov-erro="true"/);
    assert.match(dom, /data-series-erro="true"/);

    // Estados atualizados apenas com entradas validas
    const certState = JSON.parse(dom.match(/data-testid="cert-state">([^<]*)<\/span>/)?.[1] || '{}');
    assert.equal(certState.certificado_validade, '2028-06-30');
    assert.equal(certState.certificado_senha, undefined);

    const impState = JSON.parse(dom.match(/data-testid="imp-state">([^<]*)<\/span>/)?.[1] || '{}');
    assert.equal(impState.aliquota_icms_padrao, 12.5);

    const provState = JSON.parse(dom.match(/data-testid="prov-state">([^<]*)<\/span>/)?.[1] || '{}');
    assert.equal(provState.api_url, 'https://api.enotas.com.br/v2');
    assert.match(dom, /data-testid="provedor-chave-mascarada"/);

    const seriesState = JSON.parse(dom.match(/data-testid="series-state">([^<]*)<\/span>/)?.[1] || '{}');
    assert.equal(seriesState.proximo_numero_nfe, 42);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
