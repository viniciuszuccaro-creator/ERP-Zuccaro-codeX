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
import { DESTINOS_PEDIDO, validarDirecionamentoPedido } from '../src/components/comercial/centralDestinoPedidoPolicy.js';

function resolveChromeBinary() {
  if (process.env.CHROME_BIN) return process.env.CHROME_BIN;
  if (process.platform === 'win32') {
    return [
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    ].find(existsSync);
  }

  const cache = join(homedir(), '.cache', 'ms-playwright');
  const installed = existsSync(cache)
    ? readdirSync(cache)
      .filter((name) => /^chromium-\d+$/.test(name))
      .flatMap((name) => ['chrome-linux/chrome', 'chrome-linux64/chrome'].map((file) => join(cache, name, file)))
    : [];
  return [
    '/usr/local/bin/google-chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    ...installed,
  ].find(existsSync);
}

test('destinoPedido: sem salto de etapas, RBAC e escopo empresa/grupo', () => {
  assert.equal(DESTINOS_PEDIDO.length, 3);
  assert.equal(validarDirecionamentoPedido({ podeCriar: false, destino: 'entrega', groupId: 'g1', empresaId: 'e1' }).ok, false);
  assert.equal(validarDirecionamentoPedido({ podeCriar: true, destino: 'entrega', groupId: 'g1', empresaId: 'e1', pedido: { empresa_id: 'e2' } }).ok, false);

  const fab = { group_id: 'g1', empresa_id: 'e1', status: 'EM_ABERTO', itens_corte_dobra: [{ descricao: 'Estribo' }] };
  const bloqueado = validarDirecionamentoPedido({ podeCriar: true, destino: 'entrega', groupId: 'g1', empresaId: 'e1', pedido: fab });
  assert.equal(bloqueado.ok, false);
  assert.match(bloqueado.motivo, /Produção/);

  const ok = validarDirecionamentoPedido({ podeCriar: true, destino: 'producao', groupId: 'g1', empresaId: 'e1', pedido: fab });
  assert.equal(ok.ok, true);
  assert.equal(ok.etapasIniciaisConcluidas, false);
  assert.equal(ok.proximaEtapa, 'EM_PRODUCAO');
  assert.equal(ok.tipoOperacaoSugerido, null);

  for (const tipoOperacao of ['ENTREGA', 'RETIRADA']) {
    const pedido = { group_id: 'g1', empresa_id: 'e1', tipo_operacao: tipoOperacao, status: 'EM_ABERTO', itens: [{ requer_producao: true }] };
    const contexto = { podeCriar: true, groupId: 'g1', empresaId: 'e1', pedido };
    for (const destino of ['entrega', 'retira']) {
      assert.equal(validarDirecionamentoPedido({ ...contexto, destino }).ok, false);
    }
    const producao = validarDirecionamentoPedido({ ...contexto, destino: 'producao' });
    assert.equal(producao.proximaEtapa, 'EM_PRODUCAO');
    assert.equal(producao.tipoOperacaoSugerido, tipoOperacao);
    for (const status of ['CANCELADO', 'FINALIZADO', 'EM_PRODUCAO', undefined]) {
      const resultado = validarDirecionamentoPedido({ ...contexto, destino: 'producao', pedido: { ...pedido, status } });
      assert.equal(resultado.ok, false);
      assert.match(resultado.motivo, /em aberto/);
    }
  }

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
          useEffect(() => {
            if (clicada === 'nenhuma') return;
            fetch('/resultado', {
              method: 'POST',
              body: JSON.stringify({
                dom: document.getElementById('root').innerHTML,
                fecharDesabilitado: document.querySelector('[data-acao-id="fechar"]')?.disabled,
              }),
            });
          }, [clicada]);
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
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-acoes360-'));
  const child = spawn(binary, [
    '--headless=new', '--no-sandbox', '--disable-gpu',
    `--user-data-dir=${userDataDir}`, `http://127.0.0.1:${port}/`,
  ], { stdio: 'ignore' });
  const exited = once(child, 'close').catch(() => null);
  try {
    for (let i = 0; i < 160 && !received && child.exitCode === null; i++) {
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    assert.ok(received, 'Chrome deve devolver a tela renderizada');
    const { dom, fecharDesabilitado } = JSON.parse(received);
    assert.match(dom, /data-testid="central360-acoes-rapidas"/);
    assert.match(dom, /bg-sky-50/);
    assert.equal(fecharDesabilitado, true);
    assert.match(dom, /<div data-testid="resultado">reaproveitar<\/div>/);
  } finally {
    child.kill();
    await exited;
    server.closeAllConnections();
    server.close();
    await rm(userDataDir, { recursive: true, force: true, maxRetries: 3 });
  }
});

test('direcionamento recusa Produção para revenda, contexto ausente e permissão não booleana', () => {
  for (const tipo_operacao of ['ENTREGA', 'RETIRADA']) {
    const pedido = { group_id: 'g1', empresa_id: 'e1', tipo_operacao, status: 'EM_ABERTO', itens: [{ requer_producao: false }] };
    const contexto = { groupId: 'g1', empresaId: 'e1', podeCriar: true, pedido };
    const destino = tipo_operacao === 'ENTREGA' ? 'entrega' : 'retira';
    assert.equal(validarDirecionamentoPedido({ ...contexto, destino }).ok, true);
    const destinoOposto = destino === 'entrega' ? 'retira' : 'entrega';
    const troca = validarDirecionamentoPedido({ ...contexto, destino: destinoOposto });
    assert.equal(troca.ok, true);
    assert.equal(troca.tipoOperacaoSugerido, destino === 'entrega' ? 'RETIRADA' : 'ENTREGA');
    for (const status of ['CANCELADO', 'FINALIZADO', 'EM_PRODUCAO', undefined]) {
      const resultado = validarDirecionamentoPedido({ ...contexto, destino: destinoOposto, pedido: { ...pedido, status } });
      assert.equal(resultado.ok, false);
      assert.match(resultado.motivo, /em aberto/);
    }
    assert.equal(validarDirecionamentoPedido({ ...contexto, destino: 'producao' }).ok, false);
    assert.equal(validarDirecionamentoPedido({ ...contexto, destino, podeCriar: 'false' }).ok, false);
    assert.equal(validarDirecionamentoPedido({ ...contexto, destino, pedido: { ...pedido, empresa_id: null } }).ok, false);
    assert.equal(validarDirecionamentoPedido({ ...contexto, destino, pedido: { ...pedido, group_id: null } }).ok, false);
  }
});
