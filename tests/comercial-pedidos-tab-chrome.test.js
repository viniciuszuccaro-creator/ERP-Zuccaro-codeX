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

test('PedidosAprovacaoStats filtra escopo e desabilita acoes sem permissao em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import PedidosAprovacaoStats, { classificarPedidosAprovacao } from '@/components/comercial/pedidos-tab/PedidosAprovacaoStats';

    const P = [
      { id: 1, group_id: 'g1', empresa_id: 'A', status_aprovacao: 'pendente' },
      { id: 2, group_id: 'g1', empresa_id: 'A', status_aprovacao: 'aprovado' },
      { id: 3, group_id: 'g1', empresa_id: 'A', status_aprovacao: 'negado' },
      { id: 4, group_id: 'g1', empresa_id: 'B', status_aprovacao: 'pendente' },
      { id: 5, group_id: 'g2', empresa_id: 'A', status_aprovacao: 'pendente' },
    ];
    const c = classificarPedidosAprovacao(P, { groupId: 'g1', empresaId: 'A' });
    createRoot(document.getElementById('root')).render(
      <div>
        <PedidosAprovacaoStats {...c} podeAprovar={true} podeNotificar={false} />
        <PedidosAprovacaoStats pendentes={[{id:9}]} aprovados={[]} negados={[]} />
      </div>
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
    res.end('<!doctype html><html><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>');
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  try {
    const { stdout: dom } = await execFileAsync(chromeBin,
      ['--headless', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
    assert.match(dom, /data-testid="kpi-aprovacao-pendentes"[^>]*>1</);
    assert.match(dom, /data-testid="kpi-aprovacao-aprovados"[^>]*>1</);
    assert.match(dom, /data-testid="kpi-aprovacao-negados"[^>]*>1</);
    // 1º bloco: aprovar habilitado; notificar desabilitado
    const [primeiro, segundo] = dom.split('data-testid="kpi-aprovacao-pendentes"');
    assert.doesNotMatch(primeiro.match(/<button[^>]*btn-gerenciar-aprovacoes[^>]*>/)[0], /\sdisabled(?:=""|>)/);
    assert.match(primeiro.match(/<button[^>]*btn-notificar-email[^>]*>/)[0], /\sdisabled(?:=""|>)/);
    // 2º componente: fail-closed por padrao
    assert.match(segundo.match(/<button[^>]*btn-gerenciar-aprovacoes[^>]*>/)[0], /\sdisabled(?:=""|>)/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
