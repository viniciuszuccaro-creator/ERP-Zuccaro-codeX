import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { DESTINOS_PEDIDO, validarDirecionamentoPedido } from '../src/components/comercial/centralDestinoPedidoPolicy.js';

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

test('destinoPedido: sem salto de etapas, RBAC e escopo empresa/grupo', () => {
  assert.equal(DESTINOS_PEDIDO.length, 3);
  assert.equal(validarDirecionamentoPedido({ podeCriar: false, destino: 'entrega', groupId: 'g1', empresaId: 'e1' }).ok, false);
  assert.equal(validarDirecionamentoPedido({ podeCriar: true, destino: 'entrega', groupId: 'g1', empresaId: 'e1', pedido: { empresa_id: 'e2' } }).ok, false);

  const fab = { group_id: 'g1', empresa_id: 'e1', itens_corte_dobra: [{ descricao: 'Estribo' }] };
  const bloqueado = validarDirecionamentoPedido({ podeCriar: true, destino: 'entrega', groupId: 'g1', empresaId: 'e1', pedido: fab });
  assert.equal(bloqueado.ok, false);
  assert.match(bloqueado.motivo, /Produção/);

  const ok = validarDirecionamentoPedido({ podeCriar: true, destino: 'producao', groupId: 'g1', empresaId: 'e1', pedido: fab });
  assert.equal(ok.ok, true);
  assert.equal(ok.etapasIniciaisConcluidas, false);
});

test('Chrome real: AcoesRapidas360 renderiza tema azul-claro, desabilita sem RBAC e dispara ação por clique', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React, { useEffect, useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import AcoesRapidas360 from './src/components/comercial/AcoesRapidas360.jsx';

        function App() {
          const [clicada, setClicada] = useState('nenhuma');
          const acoes = [
            { id: 'novo-orc', label: 'Novo orçamento', destaque: true, onClick: () => setClicada('novo-orc') },
            { id: 'reaproveitar', label: 'Reaproveitar item', onClick: () => setClicada('reaproveitar') },
            { id: 'fechar', label: 'Fechar pedido', disabled: true, title: 'Sem permissão para fechar' },
          ];
          useEffect(() => {
            const btn = document.querySelector('[data-acao-id="reaproveitar"]');
            if (btn) btn.click();
          }, []);
          return (
            <div>
              <AcoesRapidas360 acoes={acoes} />
              <div data-testid="resultado">{clicada}</div>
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

  const js = bundle.outputFiles[0].text;
  const html = `<!doctype html><html><body><div id="root"></div><script type="module">${js}</script></body></html>`;
  const server = createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-acoes360-'));

  try {
    const dom = await new Promise((resolve, reject) => {
      const child = spawn(binary, [
        '--headless=new',
        '--no-sandbox',
        '--disable-gpu',
        `--user-data-dir=${userDataDir}`,
        '--virtual-time-budget=3000',
        '--dump-dom',
        `http://127.0.0.1:${port}/`,
      ]);
      let out = '';
      let err = '';
      child.stdout.on('data', (d) => { out += d; });
      child.stderr.on('data', (d) => { err += d; });
      child.on('error', reject);
      child.on('close', (code) => (code === 0 ? resolve(out) : reject(new Error(err || `exit ${code}`))));
    });

    assert.match(dom, /data-testid="central360-acoes-rapidas"/);
    assert.match(dom, /bg-sky-50/);
    assert.match(dom, /data-acao-id="fechar"[^>]*disabled/);
    assert.match(dom, /<div data-testid="resultado">reaproveitar<\/div>/);
  } finally {
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});
