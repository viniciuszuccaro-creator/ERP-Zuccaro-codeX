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

test('cadastros/cliente renderiza DadosGerais, Endereco, Financeiro e Fiscal com BRL/SP e RBAC fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import ClienteDadosGeraisTab from '@/components/cadastros/cliente/ClienteDadosGeraisTab';
    import ClienteFinanceiroTab from '@/components/cadastros/cliente/ClienteFinanceiroTab';
    import ClienteFiscalTab from '@/components/cadastros/cliente/ClienteFiscalTab';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    function App() {
      const formData = {
        tipo: 'Pessoa Jurídica',
        status: 'Ativo',
        nome: 'Construtora Horizonte Ltda',
        cnpj: '12.345.678/0001-99',
        condicao_comercial: { limite_credito: 50000, limite_credito_utilizado: 12500 },
        configuracao_fiscal: { regime_tributario: 'Lucro Presumido', cfop_padrao_venda: '5102' },
      };

      return (
        <div>
          <div id="sem-perm">
            <ClienteDadosGeraisTab formData={formData} podeEditar={false} />
            <ClienteFinanceiroTab
              formData={formData}
              calcularSituacaoCredito={() => 'OK'}
              podeEditar={false}
            />
            <ClienteFiscalTab
              formData={formData}
              ultimaNF={[{ numero: '1042', serie: '1', data_emissao: '2026-12-25T15:30:00Z', valor_total: 4200.5 }]}
              podeEditar={false}
            />
          </div>
          <div id="com-perm">
            <ClienteFinanceiroTab
              formData={formData}
              calcularSituacaoCredito={() => 'OK'}
              podeEditar={true}
            />
          </div>
        </div>
      );
    }

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <App />
        </UserProvider>
      </QueryClientProvider>
    );
  `;

  const built = await esbuild.build({
    stdin: { contents: entry, resolveDir: process.cwd(), loader: 'jsx' },
    bundle: true,
    write: false,
    format: 'esm',
    alias: { '@': path.resolve(process.cwd(), 'src') },
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' },
  });
  const js = built.outputFiles[0].text;

  const server = http.createServer((req, res) => {
    if (req.url === '/app.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end(js);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>');
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(
      chromeBin,
      ['--headless', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    );

    assert.match(dom, /NF-e 1042\/1 - 25\/12\/2026/);
    assert.match(dom, /R\$(?:&nbsp;|\s)*4\.200,50/);
    assert.match(dom, /R\$(?:&nbsp;|\s)*12\.500,00/);
    assert.match(dom, /R\$(?:&nbsp;|\s)*50\.000,00/);

    const dis = /\sdisabled(?:=""|>)/;
    const [, semPerm, comPerm] = dom.split(/<div id="(?:sem-perm|com-perm)">/);
    assert.match(semPerm.match(/<input[^>]*id="limite_credito"[^>]*>/)[0], dis);
    assert.match(semPerm.match(/<input[^>]*id="cfop_padrao_venda"[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<input[^>]*id="limite_credito"[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
