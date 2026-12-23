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

test('ImportarItensDialog renderiza em Chrome real com RBAC, isolamento de escopo/cliente e anti-duplo-clique', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar instalado no ambiente');

  const entrySource = `
    import React, { useEffect, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import ImportarItensDialog from '@/components/comercial/ImportarItensDialog.jsx';

    const PEDIDOS = [
      {
        id: 'ped-ok',
        numero_pedido: 'PED-201',
        group_id: 'grp-1',
        empresa_id: 'emp-A',
        cliente_id: 'cli-1',
        data_pedido: '2026-12-23T01:30:00Z',
        status: 'ENTREGUE',
        valor_total: 2500,
        itens_revenda: [{ id: 'r1' }],
        itens_corte_dobra: [{ id: 'cd1' }],
      },
      {
        id: 'ped-outro-cli',
        numero_pedido: 'PED-OUTRO-CLI',
        group_id: 'grp-1',
        empresa_id: 'emp-A',
        cliente_id: 'cli-2',
        valor_total: 900,
      },
      {
        id: 'ped-b',
        numero_pedido: 'PED-202',
        group_id: 'grp-1',
        empresa_id: 'emp-A',
        cliente_id: 'cli-2',
        data_pedido: '2026-12-23T12:00:00Z',
        status: 'ENTREGUE',
        valor_total: 1200,
        itens_revenda: [{ id: 'r2' }],
      },
      {
        id: 'ped-outra-emp',
        numero_pedido: 'PED-OUTRA-EMP',
        group_id: 'grp-1',
        empresa_id: 'emp-A',
        empresaId: 'emp-B',
        cliente_id: 'cli-1',
        valor_total: 800,
      },
      {
        id: 'ped-sem-escopo',
        numero_pedido: 'PED-SEM-ESCOPO',
        cliente_id: 'cli-1',
        valor_total: 700,
      },
    ];

    function Harness() {
      const [etapa, setEtapa] = useState(0);
      const [importados, setImportados] = useState([]);

      const cenarios = [
        { id: 'bloqueado', mountKey: 'bloqueado', aberto: true, permitido: false, emp: { id: 'emp-A' }, grp: { id: 'grp-1' }, cli: 'cli-1', pedidos: PEDIDOS },
        { id: 'sem-ctx', mountKey: 'sem-ctx', aberto: true, permitido: true, emp: null, grp: { id: 'grp-1' }, cli: 'cli-1', pedidos: PEDIDOS },
        { id: 'indisp', mountKey: 'indisp', aberto: true, permitido: true, emp: { id: 'emp-A' }, grp: { id: 'grp-1' }, cli: 'cli-1', pedidos: null },
        { id: 'ativo', mountKey: 'montado', aberto: true, permitido: true, emp: { id: 'emp-A' }, grp: { id: 'grp-1' }, cli: 'cli-1', pedidos: PEDIDOS },
        { id: 'ativo-b', mountKey: 'montado', aberto: true, permitido: true, emp: { id: 'emp-A' }, grp: { id: 'grp-1' }, cli: 'cli-2', pedidos: PEDIDOS },
        { id: 'volta-a', mountKey: 'montado', aberto: true, permitido: true, emp: { id: 'emp-A' }, grp: { id: 'grp-1' }, cli: 'cli-1', pedidos: PEDIDOS },
        { id: 'fecha-a', mountKey: 'montado', aberto: false, permitido: true, emp: { id: 'emp-A' }, grp: { id: 'grp-1' }, cli: 'cli-1', pedidos: PEDIDOS },
        { id: 'reabre-a', mountKey: 'montado', aberto: true, permitido: true, emp: { id: 'emp-A' }, grp: { id: 'grp-1' }, cli: 'cli-1', pedidos: PEDIDOS },
      ];
      const atual = cenarios[etapa];

      useEffect(() => {
        const c = cenarios[etapa];
        const t = setTimeout(() => {
          const dlg = document.querySelector('[data-testid="importar-itens-dialog"]');
          document.body.setAttribute(
            'data-estado-' + c.id,
            dlg?.querySelector('[data-testid^="importar-itens-"]:not([data-testid="importar-itens-dialog"])')?.getAttribute('data-testid') || ''
          );
          if (c.id === 'ativo') {
            document.body.setAttribute('data-itens-ativos', String(dlg?.querySelectorAll('[data-testid^="importar-pedido-item-"]')?.length || 0));
            document.body.setAttribute('data-texto-ativo', dlg?.textContent || '');
            const btn = dlg?.querySelector('[data-testid="importar-pedido-item-ped-ok"]');
            btn?.click();
            btn?.click();
            setTimeout(() => setEtapa(etapa + 1), 20);
            return;
          }
          if (c.id === 'ativo-b') {
            const btnB = dlg?.querySelector('[data-testid="importar-pedido-item-ped-b"]');
            btnB?.click();
            btnB?.click();
            setTimeout(() => setEtapa(etapa + 1), 20);
            return;
          }
          if (c.id === 'volta-a') {
            dlg?.querySelector('[data-testid="importar-pedido-item-ped-ok"]')?.click();
            setTimeout(() => setEtapa(etapa + 1), 20);
            return;
          }
          if (c.id === 'fecha-a') {
            setTimeout(() => setEtapa(etapa + 1), 20);
            return;
          }
          if (c.id === 'reabre-a') {
            dlg?.querySelector('[data-testid="importar-pedido-item-ped-ok"]')?.click();
            setTimeout(() => {
              document.body.setAttribute('data-harness-ready', 'true');
            }, 220);
            return;
          }
          setTimeout(() => {
            setEtapa(etapa + 1);
          }, 40);
        }, 35);
        return () => clearTimeout(t);
      }, [etapa]);

      return (
        <div>
          <ImportarItensDialog
            key={atual.mountKey}
            aberto={atual.aberto}
            permitido={atual.permitido}
            empresaAtual={atual.emp}
            grupoAtual={atual.grp}
            clienteId={atual.cli}
            pedidos={atual.pedidos}
            onImportar={async (ped, ctx) => {
              setImportados((prev) => [...prev, { id: ped.id, ctx }]);
              const atraso = ped.id === 'ped-ok' ? 240 : 80;
              await new Promise((resolve) => setTimeout(resolve, atraso));
            }}
          />
          <span data-testid="importados-json">{JSON.stringify(importados)}</span>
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
    assert.match(dom, /data-estado-bloqueado="importar-itens-bloqueado"/);
    assert.match(dom, /data-estado-sem-ctx="importar-itens-contexto-incompleto"/);
    assert.match(dom, /data-estado-indisp="importar-itens-indisponivel"/);
    assert.match(dom, /data-itens-ativos="1"/);
    const textoAtivo = dom.match(/data-texto-ativo="([^"]*)"/)?.[1] || '';
    assert.match(textoAtivo, /PED-201/);
    assert.match(textoAtivo, /22\/12\/2026/);
    assert.match(textoAtivo, /2 item\(ns\)/);
    assert.doesNotMatch(textoAtivo, /PED-OUTRO-CLI|PED-OUTRA-EMP|PED-SEM-ESCOPO/);
    assert.match(
      dom,
      /data-testid="importados-json">\[\{"id":"ped-ok","ctx":\{"empresa_id":"emp-A","group_id":"grp-1","cliente_id":"cli-1"\}\},\{"id":"ped-b","ctx":\{"empresa_id":"emp-A","group_id":"grp-1","cliente_id":"cli-2"\}\}\]<\/span>/
    );
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
