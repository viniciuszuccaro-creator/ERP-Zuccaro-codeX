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
  return [process.env.CHROME_BIN, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']
    .filter(Boolean)
    .find((c) => fs.existsSync(c)) || null;
}

test('configuracao-expedicao redige tokens em auditoria e aplica RBAC fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { useConfigExpedicao, sanitizarConfigExpedicaoAuditoria } from '@/components/expedicao/configuracao-expedicao/useConfigExpedicao';
    import TabTransportadora from '@/components/expedicao/configuracao-expedicao/TabTransportadora';
    import TabWhatsApp from '@/components/expedicao/configuracao-expedicao/TabWhatsApp';
    import TabEmailEGeral from '@/components/expedicao/configuracao-expedicao/TabEmailEGeral';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const sanitizado = sanitizarConfigExpedicaoAuditoria({
      chave: 'expedicao_emp-1',
      integracao_transportadoras: { provider: 'Kangu', api_token: 'secret-transp' },
      integracao_whatsapp: { provider: 'Zenvia', api_token: 'secret-whats' },
    });

    function Probe() {
      const hook = useConfigExpedicao({ empresaId: 'emp-1' });
      return (
        <div>
          <span data-testid="probe">
            {JSON.stringify({
              sanitizado,
              podeEditarTipo: typeof hook.podeEditar,
              temSalvar: typeof hook.salvarMutation?.mutate === 'function',
            })}
          </span>
          <div id="sem-perm">
            <TabTransportadora config={{ provider: 'Kangu' }} />
            <TabWhatsApp config={{ provider: 'Zenvia' }} />
            <TabEmailEGeral configEmail={{}} />
          </div>
          <div id="com-perm">
            <TabTransportadora config={{ provider: 'Kangu' }} podeEditar={true} />
            <TabWhatsApp config={{ provider: 'Zenvia' }} podeEditar={true} />
            <TabEmailEGeral configEmail={{}} podeEditar={true} />
          </div>
        </div>
      );
    }

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <Probe />
        </UserProvider>
      </QueryClientProvider>
    );
  `;

  const built = await esbuild.build({
    stdin: { contents: entry, resolveDir: process.cwd(), loader: 'jsx' },
    bundle: true, format: 'esm', jsx: 'automatic', write: false,
    alias: { '@': path.resolve('src') }, define: { 'import.meta.env': '{}' },
  });
  const js = built.outputFiles[0].text;
  const server = http.createServer((req, res) => {
    if (req.url === '/app.js') { res.writeHead(200, { 'Content-Type': 'application/javascript' }); res.end(js); return; }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>');
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(chromeBin,
      ['--headless', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });

    const data = JSON.parse(dom.match(/data-testid="probe">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(data.sanitizado.integracao_transportadoras.api_token, '[REDACTED]');
    assert.equal(data.sanitizado.integracao_whatsapp.api_token, '[REDACTED]');
    assert.equal(data.podeEditarTipo, 'boolean');
    assert.equal(data.temSalvar, true);

    const [, semPerm, comPerm] = dom.split(/<div id="(?:sem-perm|com-perm)">/);
    const dis = /\sdisabled(?:=""|>)/;
    assert.match(semPerm.match(/<select[^>]*select-transp-provider[^>]*>/)[0], dis);
    assert.match(semPerm.match(/<select[^>]*select-whats-provider[^>]*>/)[0], dis);
    assert.match(semPerm.match(/<input[^>]*checkbox-email-auto[^>]*>/)[0], dis);

    assert.doesNotMatch(comPerm.match(/<select[^>]*select-transp-provider[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<select[^>]*select-whats-provider[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<input[^>]*checkbox-email-auto[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
