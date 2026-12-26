import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createServer } from 'node:http';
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

test('Chrome real: PainelValidacaoFechamento exibe bloqueios, expande por clique e mostra ações', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React, { useEffect } from 'react';
        import { createRoot } from 'react-dom/client';
        import PainelValidacaoFechamento from './src/components/comercial/PainelValidacaoFechamento.jsx';

        import { validarFechamentoNegociacao } from './src/components/comercial/centralFechamentoValidacao.js';
        const validacao = validarFechamentoNegociacao({
          negociacao: { cliente_id: 'cliente-1', cliente_nome: 'Cliente Sintético',
            condicao_pagamento: 'PIX', origem: 'orcamento', registro: { data_validade: '2027-02-30' },
            itens: [{ descricao: 'Item sintético', quantidade: 1, valor_unitario: 10 }] },
          cliente: { id: 'cliente-1', ativo: false },
          agora: new Date('2027-02-25T15:00:00Z'),
        });

        function App() {
          useEffect(() => {
            const btn = document.querySelector('[data-testid="painel-validacao-toggle"]');
            if (btn) btn.click();
            setTimeout(() => fetch('/resultado', { method: 'POST', body: document.querySelector('#root').innerHTML }), 100);
          }, []);
          return <PainelValidacaoFechamento validacao={validacao} />;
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
  let dom;
  const server = createServer(async (req, res) => {
    if (req.url === '/resultado') {
      const parts = [];
      for await (const chunk of req) parts.push(chunk);
      dom = Buffer.concat(parts).toString('utf8');
      res.writeHead(204).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-painel-val-'));

  const child = spawn(binary, [
    '--headless=new', '--no-sandbox', '--disable-gpu',
    `--user-data-dir=${userDataDir}`, `http://127.0.0.1:${port}/`,
  ], { stdio: 'ignore' });
  try {
    for (let i = 0; i < 160 && !dom; i++) await new Promise(resolve => setTimeout(resolve, 50));
    assert.ok(dom, 'Chrome deve devolver o painel renderizado');
    assert.match(dom, /Fechamento: 2 bloqueio\(s\)/);
    assert.match(dom, /aria-expanded="true"/);
    assert.match(dom, /data-testid="painel-validacao-lista"/);
    assert.match(dom, /data-status="erro"/);
    assert.match(dom, /Selecione um cliente ativo e habilitado/);
    assert.match(dom, /Proposta sem data de validade/);
  } finally {
    const exited = new Promise(resolve => child.once('exit', resolve));
    child.kill();
    await Promise.race([exited, new Promise(resolve => setTimeout(resolve, 1500))]);
    server.closeAllConnections();
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});

test('Chrome real: fluxo de orçamento mostra mestres oficiais e bloqueia vínculo indisponível após troca', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary));
  const ids = {
    groupId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    empresaId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    otherEmpresaId: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    actorId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    clienteId: '11111111-1111-4111-8111-111111111111',
    linkId: '22222222-2222-4222-8222-222222222222',
    condicaoId: '33333333-3333-4333-8333-333333333333',
    orcamentoId: '44444444-4444-4444-8444-444444444444',
  };
  const stubs = {
    '@/api/base44Client': 'export const base44 = { functions: { invoke: async () => ({ data: { allowed: true } }) } };',
    '@/api/erpHttpSession': 'export const readErpHttpSession = () => window.__scope;',
    '@/components/lib/usePermissions': 'export default () => ({ hasPermissionKey: () => true });',
    '@/components/lib/exportacaoPDF': 'export const gerarPDFOrcamento = () => true;',
    './ValidadorEstoquePedido': 'export default () => null; export const conversionStockOkFromAvailability = () => true;',
    './SeletorEnderecoEntregaPedido': 'import React from "react"; export default ({ onSelect }) => React.createElement("button", { "data-action": "escolher-local-sintetico", onClick: () => onSelect({ id: "66666666-6666-4666-8666-666666666666" }) }, "Escolher local");',
    sonner: 'export const toast = { error: message => { window.__toast = message; }, message() {}, success() {}, info() {} };',
  };
  const bundle = await build({
    stdin: { loader: 'jsx', resolveDir: process.cwd(), contents: `
      import React from 'react';
      import { createRoot } from 'react-dom/client';
      import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
      import OrcamentosTab from './src/components/comercial/OrcamentosTab.jsx';
      const ids = ${JSON.stringify(ids)};
      const root = createRoot(document.getElementById('root'));
      const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      window.__renderEmpresa = (empresaId) => {
        window.__scope = { groupId: ids.groupId, empresaId, actorId: ids.actorId, token: 'sessao-sintetica' };
        localStorage.setItem('group_atual_id', ids.groupId);
        localStorage.setItem('empresa_atual_id', empresaId);
        root.render(<QueryClientProvider client={client}>
          <OrcamentosTab {...window.__scope} sessionToken={window.__scope.token} hasPermission={() => true}
            centralLayout selectedCentralId={ids.orcamentoId} />
        </QueryClientProvider>);
      };
      window.__renderEmpresa(ids.empresaId);
    ` },
    bundle: true, write: false, format: 'esm', jsx: 'automatic',
    define: { 'import.meta.env': '{"VITE_ERP_API_SAME_ORIGIN":"true"}' },
    alias: { '@': join(process.cwd(), 'src') },
    plugins: [{ name: 'orcamento-fixture', setup(builder) {
      builder.onResolve({ filter: /.*/ }, ({ path }) => Object.hasOwn(stubs, path) ? { path, namespace: 'fixture' } : null);
      builder.onLoad({ filter: /.*/, namespace: 'fixture' }, ({ path }) => ({ contents: stubs[path], resolveDir: process.cwd() }));
    } }],
  });
  let result;
  const reads = [];
  const writes = [];
  const quote = { id: ids.orcamentoId, cliente_empresa_id: ids.linkId, condicao_pagamento_id: ids.condicaoId,
    numero: 'ORC-SYN', status: 'EM_ABERTO', validade_em: '2099-01-30', itens: [{
      id: 'item-sintetico', produto_id: '55555555-5555-4555-8555-555555555555', descricao: 'Produto sintético', requer_producao: true, quantidade: '1', preco_unitario: '10', total: '10',
    }] };
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/resultado') {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      result = JSON.parse(Buffer.concat(chunks).toString());
      return res.writeHead(204).end();
    }
    if (url.pathname === '/') {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.end(`<!doctype html><div id="root"></div><script type="module">${bundle.outputFiles[0].text}</script><script>
        const sleep = () => new Promise(resolve => setTimeout(resolve, 40));
        const until = async (check) => {
          for (let i = 0; i < 120; i++) { const value = check(); if (value) return value; await sleep(); }
          throw Error('Controle não encontrado: ' + (window.__toast || '') + ' ' + document.body.innerText.slice(-650));
        };
        const action = key => document.querySelector('[data-action="' + key + '"]');
        const panel = () => document.querySelector('[data-testid="painel-validacao-fechamento"]');
        const open = async () => (await until(() => { const button = action('central360-fechar-orcamento'); return button && !button.disabled && button; })).click();
        (async () => {
          try {
            const RealDate = window.Date;
            let instant = '2099-01-31T02:59:59Z';
            window.Date = class extends RealDate {
              constructor(...args) { super(...(args.length ? args : [instant])); }
            };
            await open();
            await until(() => panel()?.textContent.includes('Mestre autorizado'));
            if (!panel().closest('[role=dialog]').textContent.includes('passa por Produção antes da entrega ou retirada')) throw Error('Etapa de Produção ausente no fechamento');
            if (!panel().textContent.includes('Documento informado.')) throw Error('Documento oficial ausente');
            if (!panel().textContent.includes('PIX oficial')) throw Error('Condição canônica ausente');
            if (!panel().textContent.includes('Saldo oficial indisponível')) throw Error('Saldo foi presumido');
            action('escolher-local-sintetico').click();
            const dateInput = panel().closest('[role=dialog]').querySelector('input[type=date]');
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(dateInput, '2099-02-01');
            dateInput.dispatchEvent(new Event('input', { bubbles: true }));
            const confirm = await until(() => {
              const button = action('orcamento-converter-pedido');
              return button && !button.disabled && button;
            });
            instant = '2099-01-31T03:00:01Z';
            confirm.click();
            await until(() => window.__toast?.includes('validade vencida'));
            window.__renderEmpresa(${JSON.stringify(ids.otherEmpresaId)});
            await until(() => !panel());
            await open();
            await until(() => panel()?.querySelector('[role=alert]') && panel().textContent.includes('Selecione um cliente ativo'));
            if (panel().textContent.includes('Mestre autorizado')) throw Error('Mestre do contexto anterior');
            if (!action('orcamento-converter-pedido').disabled) throw Error('Conversão liberada sem vínculo');
            await fetch('/resultado', { method: 'POST', body: JSON.stringify({ ok: true }) });
          } catch (e) { await fetch('/resultado', { method: 'POST', body: JSON.stringify({ error: e.message }) }); }
        })();
      </script>`);
    }
    const send = (data, status = 200) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(data)); };
    if (req.method !== 'GET') { writes.push(url.pathname); return send({}, 400); }
    if (!url.pathname.startsWith('/api/v1/')) return send({}, 404);
    const empresa = req.headers['x-empresa-id'];
    reads.push({ path: url.pathname, empresa, link: url.searchParams.get('cliente_empresa_id') });
    if (req.headers.authorization !== 'Bearer sessao-sintetica') return send({}, 401);
    const page = (data) => ({ data, meta: { total: data.length, limit: Number(url.searchParams.get('limit') || 1), offset: 0, hasMore: false } });
    if (url.pathname === '/api/v1/orcamentos') return send(page([quote]));
    if (url.pathname === '/api/v1/orcamentos/' + ids.orcamentoId) return send({ data: quote });
    if (url.pathname === '/api/v1/condicoes-pagamento') return send(page([{ id: ids.condicaoId, codigo: '001', nome: 'PIX oficial', ativo: true }]));
    if (url.pathname === '/api/v1/clientes' && empresa === ids.empresaId) return send(page([{
      id: ids.clienteId, nome: 'Mestre autorizado', status: 'Prospect', documento: '1', ativo: true, group_id: ids.groupId,
      empresa_operacao: { id: ids.linkId, cliente_id: ids.clienteId, group_id: ids.groupId, empresa_id: empresa,
        ativo: true, situacao_comercial: 'ATIVO', habilitado_operacao: true, bloqueado: false, elegivel_operacao: true },
    }]));
    return send(page([]));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const profile = await mkdtemp(join(tmpdir(), 'chrome-painel-orcamento-'));
  const child = spawn(binary, ['--headless=new', '--no-sandbox', '--disable-gpu',
    `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}/`], { stdio: 'ignore' });
  try {
    for (let i = 0; i < 280 && !result; i++) await new Promise(resolve => setTimeout(resolve, 50));
    assert.ok(result, JSON.stringify(reads));
    assert.equal(result.error, undefined, result.error);
    assert.ok(reads.some(row => row.path === '/api/v1/clientes' && row.empresa === ids.empresaId && row.link === ids.linkId));
    assert.ok(reads.some(row => row.path === '/api/v1/clientes' && row.empresa === ids.otherEmpresaId && row.link === ids.linkId));
    assert.deepEqual(writes, []);
  } finally {
    const exited = new Promise(resolve => child.once('exit', resolve));
    child.kill();
    await Promise.race([exited, new Promise(resolve => setTimeout(resolve, 1500))]);
    server.closeAllConnections();
    server.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});
