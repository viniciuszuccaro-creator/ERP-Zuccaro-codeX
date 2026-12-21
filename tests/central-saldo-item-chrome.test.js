import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

function resolveChromeBinary() {
  const cache = join(homedir(), '.cache', 'ms-playwright');
  const installed = existsSync(cache)
    ? readdirSync(cache)
      .filter((name) => /^chromium-\d+$/.test(name))
      .flatMap((name) => ['chrome-linux/chrome', 'chrome-linux64/chrome'].map((file) => join(cache, name, file)))
    : [];
  return (
    process.env.CHROME_BIN
    || ['/usr/local/bin/google-chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', ...installed].find(existsSync)
  );
}

test('Chrome real: SaldoItemNegociacao respeita RBAC fail-closed, vínculo nulo e alerta de divergência', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React, { useEffect } from 'react';
        import { createRoot } from 'react-dom/client';
        import SaldoItemNegociacao from './src/components/comercial/SaldoItemNegociacao.jsx';

        const saldo = {
          unidade: 'KG',
          separada: 10,
          conferida: null,
          produzida: 5,
          entregue: 2,
          retirada: 0,
          saldo_atender: 8,
          faturada: 10,
          saldo_faturar: 0,
          valor_faturado: 500,
          cobrado: 250,
          saldo_cobrar: 250,
          divergencia: true,
          divergencias_por_dominio: { financeiro: true },
        };

        function App() {
          useEffect(() => {
            fetch('/resultado', { method: 'POST', body: document.getElementById('root').innerHTML });
          }, []);
          return (
            <div>
              <section id="c-sem-rbac">
                <SaldoItemNegociacao saldo={saldo} />
              </section>
              <section id="c-com-rbac">
                <SaldoItemNegociacao
                  saldo={saldo}
                  fabricacao={true}
                  permissoes={{ separacao: true, producao: true, entregas: true, fiscal: true, financeiro: true }}
                />
              </section>
              <section id="c-so-entregas">
                <SaldoItemNegociacao saldo={{ ...saldo, entregue: '-1', saldo_atender: 'inválido' }}
                  permissoes={{ entregas: true, financeiro: 'false', producao: '0' }} fabricacao={true} />
              </section>
              <section id="c-decimais">
                <SaldoItemNegociacao saldo={{ ...saldo, entregue: '999999999999.999998', saldo_atender: '999999999999.999999' }}
                  permissoes={{ entregas: true }} />
              </section>
              <section id="c-indisponivel">
                <SaldoItemNegociacao saldo={null} />
              </section>
            </div>
          );
        }
        createRoot(document.getElementById('root')).render(<App />);
      `,
    },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'browser',
    jsx: 'automatic',
  });

  const html = `<!doctype html><html><body><div id="root"></div><script type="module">${bundle.outputFiles[0].text}</script></body></html>`;
  let received;
  const server = createServer(async (req, res) => {
    if (req.url === '/resultado' && req.method === 'POST') {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      received = Buffer.concat(chunks).toString('utf8');
      res.writeHead(204).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-saldo-item-'));
  const child = spawn(binary, [
    '--headless=new', '--no-sandbox', '--disable-gpu',
    `--user-data-dir=${userDataDir}`, `http://127.0.0.1:${port}/`,
  ], { stdio: 'ignore' });
  const exited = once(child, 'close').catch(() => null);
  try {
    for (let i = 0; i < 160 && !received && child.exitCode === null; i++) {
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    assert.ok(received, 'Chrome deve devolver as seções renderizadas');
    const section = id => {
      const markup = received.match(new RegExp(`<section id="${id}">([\\s\\S]*?)</section>`))?.[1];
      assert.ok(markup, `Seção ausente: ${id}`);
      return markup;
    };
    const restricted = section('c-sem-rbac');
    const allowed = section('c-com-rbac');
    const delivery = section('c-so-entregas');
    assert.match(restricted, /saldo-item-sem-permissao/);
    for (const markup of [restricted, delivery]) {
      assert.doesNotMatch(markup, /Valor faturado|Cobrado|Saldo a cobrar|Cobrança rateada|saldo-item-divergencia|Produzida/);
    }
    assert.match(allowed, /Sem vínculo verificável/);
    for (const label of ['Valor faturado', 'Cobrado', 'Saldo a cobrar', 'Cobrança rateada', 'saldo-item-divergencia']) {
      assert.ok(allowed.includes(label), `Seção autorizada sem ${label}`);
    }
    assert.equal((delivery.match(/Quantidade indisponível/g) || []).length, 2);
    assert.doesNotMatch(delivery, /-1 KG/);
    const decimals = section('c-decimais');
    assert.match(decimals, /999\.999\.999\.999,999998 KG/);
    assert.match(decimals, /999\.999\.999\.999,999999 KG/);
    assert.match(delivery, /0 KG/);
    assert.doesNotMatch(delivery, /NaN/);
    assert.match(section('c-indisponivel'), /saldo-item-indisponivel/);
  } finally {
    child.kill();
    await exited;
    server.closeAllConnections();
    server.close();
    await rm(userDataDir, { recursive: true, force: true, maxRetries: 3 });
  }
});
