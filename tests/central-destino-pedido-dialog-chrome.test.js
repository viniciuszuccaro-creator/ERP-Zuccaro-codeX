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

test('DestinoPedidoDialog bloqueia pedido sem escopo, cancelado e com fabricacao, e confirma revenda aberta em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar instalado no ambiente');

  const entrySource = `
    import React, { useEffect, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import DestinoPedidoDialog from '@/components/comercial/DestinoPedidoDialog.jsx';

    function Harness() {
      const [etapa, setEtapa] = useState(0);
      const [chamadas, setChamadas] = useState([]);

      const cenarios = [
        {
          id: 'bloqueado',
          permitido: false,
          empresaAtual: { id: 'emp-A' },
          grupoAtual: { id: 'grp-1' },
          pedido: { id: 'ped-1', empresa_id: 'emp-A', group_id: 'grp-1', status: 'EM_ABERTO' },
        },
        {
          id: 'sem-ctx',
          permitido: true,
          empresaAtual: null,
          grupoAtual: { id: 'grp-1' },
          pedido: { id: 'ped-1', status: 'EM_ABERTO' },
        },
        {
          id: 'divergente',
          permitido: true,
          empresaAtual: { id: 'emp-A' },
          grupoAtual: { id: 'grp-1' },
          pedido: { id: 'ped-1', empresa_id: 'emp-B', group_id: 'grp-1', status: 'EM_ABERTO' },
        },
        {
          id: 'sem-escopo',
          permitido: true,
          empresaAtual: { id: 'emp-A' },
          grupoAtual: { id: 'grp-1' },
          pedido: { id: 'ped-sem-escopo', status: 'EM_ABERTO' },
        },
        {
          id: 'cancelado',
          permitido: true,
          empresaAtual: { id: 'emp-A' },
          grupoAtual: { id: 'grp-1' },
          pedido: { id: 'ped-cancelado', empresa_id: 'emp-A', group_id: 'grp-1', status: 'CANCELADO' },
        },
        {
          id: 'fabricacao',
          permitido: true,
          empresaAtual: { id: 'emp-A' },
          grupoAtual: { id: 'grp-1' },
          pedido: {
            id: 'ped-fab',
            empresa_id: 'emp-A',
            group_id: 'grp-1',
            status: 'EM_ABERTO',
            itens_corte_dobra: [{ id: 'cd-1' }],
          },
          clicarProducao: true,
        },
        {
          id: 'fab-reg-cd',
          permitido: true,
          empresaAtual: { id: 'emp-A' },
          grupoAtual: { id: 'grp-1' },
          pedido: {
            id: 'ped-fab-reg-cd',
            empresa_id: 'emp-A',
            group_id: 'grp-1',
            status: 'EM_ABERTO',
            registro: { itens_corte_dobra: [{ id: 'cd-reg-1' }] },
          },
          clicarProducao: true,
        },
        {
          id: 'fab-reg-req',
          permitido: true,
          empresaAtual: { id: 'emp-A' },
          grupoAtual: { id: 'grp-1' },
          pedido: {
            id: 'ped-fab-reg-req',
            empresa_id: 'emp-A',
            group_id: 'grp-1',
            status: 'EM_ABERTO',
            registro: { itens: [{ id: 'it-reg-1', requer_producao: true }] },
          },
          clicarProducao: true,
        },
        {
          id: 'ativo',
          permitido: true,
          empresaAtual: { id: 'emp-A' },
          grupoAtual: { id: 'grp-1' },
          pedido: {
            id: 'ped-ok',
            empresa_id: 'emp-A',
            group_id: 'grp-1',
            status: 'EM_ABERTO',
            itens: [{ id: 'r-1', tipo: 'revenda' }],
          },
        },
      ];
      const atual = cenarios[etapa];

      useEffect(() => {
        const c = cenarios[etapa];
        const t = setTimeout(() => {
          const dlg = document.querySelector('[data-testid="destino-pedido-dialog"]');
          const btnEnt = dlg?.querySelector('[data-testid="destino-pedido-opcao-entrega"]');
          const btnRet = dlg?.querySelector('[data-testid="destino-pedido-opcao-retira"]');
          const btnProd = dlg?.querySelector('[data-testid="destino-pedido-opcao-producao"]');
          document.body.setAttribute('data-disabled-ent-' + c.id, String(Boolean(btnEnt?.disabled)));
          document.body.setAttribute('data-disabled-ret-' + c.id, String(Boolean(btnRet?.disabled)));
          document.body.setAttribute('data-disabled-prod-' + c.id, String(Boolean(btnProd?.disabled)));
          document.body.setAttribute(
            'data-aviso-' + c.id,
            dlg?.querySelector('[data-testid^="destino-pedido-"][role]')?.getAttribute('data-testid') || ''
          );
          btnEnt?.click();
          btnRet?.click();
          if (c.clicarProducao) {
            btnProd?.click();
          } else {
            btnEnt?.click();
          }
          setTimeout(() => {
            if (etapa < cenarios.length - 1) {
              setEtapa(etapa + 1);
            } else {
              document.body.setAttribute('data-harness-ready', 'true');
            }
          }, 90);
        }, 70);
        return () => clearTimeout(t);
      }, [etapa]);

      return (
        <div>
          <DestinoPedidoDialog
            key={atual.id}
            aberto={true}
            numero="PED-100"
            permitido={atual.permitido}
            empresaAtual={atual.empresaAtual}
            grupoAtual={atual.grupoAtual}
            pedido={atual.pedido}
            onConfirmar={async (destinoId, ctx) => {
              setChamadas((prev) => [...prev, { destinoId, ctx }]);
              await new Promise((resolve) => setTimeout(resolve, 60));
            }}
          />
          <span data-testid="chamadas-json">{JSON.stringify(chamadas)}</span>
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
        '--virtual-time-budget=4000',
        '--dump-dom',
        `http://127.0.0.1:${port}/`,
      ],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    );

    assert.match(dom, /data-harness-ready="true"/);
    assert.match(dom, /data-disabled-ent-bloqueado="true"/);
    assert.match(dom, /data-aviso-bloqueado="destino-pedido-bloqueado"/);
    assert.match(dom, /data-disabled-ent-sem-ctx="true"/);
    assert.match(dom, /data-aviso-sem-ctx="destino-pedido-contexto-incompleto"/);
    assert.match(dom, /data-disabled-ent-divergente="true"/);
    assert.match(dom, /data-aviso-divergente="destino-pedido-contexto-divergente"/);
    assert.match(dom, /data-disabled-ent-sem-escopo="true"/);
    assert.match(dom, /data-aviso-sem-escopo="destino-pedido-pedido-sem-escopo"/);
    assert.match(dom, /data-disabled-ent-cancelado="true"/);
    assert.match(dom, /data-aviso-cancelado="destino-pedido-pedido-nao-aberto"/);
    assert.match(dom, /data-disabled-ent-fabricacao="true"/);
    assert.match(dom, /data-disabled-ret-fabricacao="true"/);
    assert.match(dom, /data-disabled-prod-fabricacao="false"/);
    assert.match(dom, /data-disabled-ent-fab-reg-cd="true"/);
    assert.match(dom, /data-disabled-ret-fab-reg-cd="true"/);
    assert.match(dom, /data-disabled-prod-fab-reg-cd="false"/);
    assert.match(dom, /data-disabled-ent-fab-reg-req="true"/);
    assert.match(dom, /data-disabled-ret-fab-reg-req="true"/);
    assert.match(dom, /data-disabled-prod-fab-reg-req="false"/);
    assert.match(dom, /data-disabled-ent-ativo="false"/);
    assert.match(dom, /data-disabled-prod-ativo="true"/);
    assert.match(
      dom,
      /data-testid="chamadas-json">\[\{"destinoId":"producao","ctx":\{"empresa_id":"emp-A","group_id":"grp-1","pedido_id":"ped-fab"\}\},\{"destinoId":"producao","ctx":\{"empresa_id":"emp-A","group_id":"grp-1","pedido_id":"ped-fab-reg-cd"\}\},\{"destinoId":"producao","ctx":\{"empresa_id":"emp-A","group_id":"grp-1","pedido_id":"ped-fab-reg-req"\}\},\{"destinoId":"entrega","ctx":\{"empresa_id":"emp-A","group_id":"grp-1","pedido_id":"ped-ok"\}\}\]<\/span>/
    );
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
