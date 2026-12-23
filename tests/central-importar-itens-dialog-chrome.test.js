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

async function verificarImportacaoEmChrome({ valor, data, dataEsperada, valorEsperado }) {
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
        data_pedido: ${JSON.stringify(data)},
        status: 'ENTREGUE',
        valor_total: ${JSON.stringify(valor)},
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

      const PEDIDOS_T1_INCOMPLETO = [
        {
          numero_pedido: 'PED-301',
          empresa_id: 'emp-A',
          group_id: 'grp-1',
          cliente_id: 'cli-3',
          valor_total: 100,
        },
      ];
      const PEDIDOS_T1_COMPLETO = [
        {
          id: 'ped-301',
          numero_pedido: 'PED-301',
          empresa_id: 'emp-A',
          group_id: 'grp-1',
          cliente_id: 'cli-3',
          valor_total: 100,
        },
      ];
      const PEDIDOS_T2_SO_ID = [
        {
          id: 'ped-302',
          empresa_id: 'emp-A',
          group_id: 'grp-1',
          cliente_id: 'cli-4',
          valor_total: 200,
        },
      ];
      const PEDIDOS_T2_COM_NUM = [
        {
          id: 'ped-302',
          numero_pedido: 'PED-302',
          empresa_id: 'emp-A',
          group_id: 'grp-1',
          cliente_id: 'cli-4',
          valor_total: 200,
        },
      ];

      const cenarios = [
        { id: 'bloqueado', mountKey: 'bloqueado', aberto: true, permitido: false, emp: { id: 'emp-A' }, grp: { id: 'grp-1' }, cli: 'cli-1', pedidos: PEDIDOS },
        { id: 'sem-ctx', mountKey: 'sem-ctx', aberto: true, permitido: true, emp: null, grp: { id: 'grp-1' }, cli: 'cli-1', pedidos: PEDIDOS },
        { id: 'indisp', mountKey: 'indisp', aberto: true, permitido: true, emp: { id: 'emp-A' }, grp: { id: 'grp-1' }, cli: 'cli-1', pedidos: null },
        { id: 'ativo', mountKey: 'montado', aberto: true, permitido: true, emp: { id: 'emp-A' }, grp: { id: 'grp-1' }, cli: 'cli-1', pedidos: PEDIDOS },
        { id: 'ativo-b', mountKey: 'montado', aberto: true, permitido: true, emp: { id: 'emp-A' }, grp: { id: 'grp-1' }, cli: 'cli-2', pedidos: PEDIDOS },
        { id: 'volta-a', mountKey: 'montado', aberto: true, permitido: true, emp: { id: 'emp-A' }, grp: { id: 'grp-1' }, cli: 'cli-1', pedidos: PEDIDOS },
        { id: 'fecha-a', mountKey: 'montado', aberto: false, permitido: true, emp: { id: 'emp-A' }, grp: { id: 'grp-1' }, cli: 'cli-1', pedidos: PEDIDOS },
        { id: 'reabre-a', mountKey: 'montado', aberto: true, permitido: true, emp: { id: 'emp-A' }, grp: { id: 'grp-1' }, cli: 'cli-1', pedidos: PEDIDOS },
        { id: 't1-sem-id', mountKey: 'montado', aberto: true, permitido: true, emp: { id: 'emp-A' }, grp: { id: 'grp-1' }, cli: 'cli-3', pedidos: PEDIDOS_T1_INCOMPLETO },
        { id: 't1-com-id', mountKey: 'montado', aberto: true, permitido: true, emp: { id: 'emp-A' }, grp: { id: 'grp-1' }, cli: 'cli-3', pedidos: PEDIDOS_T1_COMPLETO },
        { id: 't2-so-id', mountKey: 'montado', aberto: true, permitido: true, emp: { id: 'emp-A' }, grp: { id: 'grp-1' }, cli: 'cli-4', pedidos: PEDIDOS_T2_SO_ID },
        { id: 't2-com-num', mountKey: 'montado', aberto: true, permitido: true, emp: { id: 'emp-A' }, grp: { id: 'grp-1' }, cli: 'cli-4', pedidos: PEDIDOS_T2_COM_NUM },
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
            setTimeout(() => setEtapa(etapa + 1), 20);
            return;
          }
          if (c.id === 't1-sem-id') {
            const btnSemId = dlg?.querySelector('[data-testid="importar-pedido-item-0"]');
            document.body.setAttribute('data-t1-sem-id-disabled', String(Boolean(btnSemId?.disabled)));
            btnSemId?.click();
            setTimeout(() => setEtapa(etapa + 1), 20);
            return;
          }
          if (c.id === 't1-com-id') {
            const btnComId = dlg?.querySelector('[data-testid="importar-pedido-item-ped-301"]');
            btnComId?.click();
            btnComId?.click();
            setTimeout(() => setEtapa(etapa + 1), 20);
            return;
          }
          if (c.id === 't2-so-id') {
            const btnSoId = dlg?.querySelector('[data-testid="importar-pedido-item-ped-302"]');
            btnSoId?.click();
            setTimeout(() => setEtapa(etapa + 1), 20);
            return;
          }
          if (c.id === 't2-com-num') {
            const btnComNum = dlg?.querySelector('[data-testid="importar-pedido-item-ped-302"]');
            btnComNum?.click();
            setTimeout(() => {
              document.body.setAttribute('data-harness-ready', 'true');
            }, 260);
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
              const atraso = ped.id === 'ped-ok' || ped.id === 'ped-301' || ped.id === 'ped-302' ? 240 : 80;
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
        '--virtual-time-budget=4000',
        '--dump-dom',
        `http://127.0.0.1:${port}/`,
      ],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    );

    assert.match(dom, /data-harness-ready="true"/);
    assert.match(dom, /data-t1-sem-id-disabled="true"/);
    assert.match(dom, /data-estado-bloqueado="importar-itens-bloqueado"/);
    assert.match(dom, /data-estado-sem-ctx="importar-itens-contexto-incompleto"/);
    assert.match(dom, /data-estado-indisp="importar-itens-indisponivel"/);
    assert.match(dom, /data-itens-ativos="1"/);
    const textoAtivo = dom.match(/data-texto-ativo="([^"]*)"/)?.[1] || '';
    assert.match(textoAtivo, /PED-201/);
    if (dataEsperada === null && valorEsperado === null) {
      assert.equal((textoAtivo.match(/—/g) || []).length, 2);
      assert.doesNotMatch(textoAtivo, /29\/02\/2026|R\$/);
    } else {
      assert.ok(textoAtivo.includes(dataEsperada));
      assert.ok(textoAtivo.replace(/&nbsp;/g, ' ').includes(valorEsperado));
    }
    assert.match(textoAtivo, /2 item\(ns\)/);
    assert.doesNotMatch(textoAtivo, /PED-OUTRO-CLI|PED-OUTRA-EMP|PED-SEM-ESCOPO/);
    const importadosMatch = dom.match(/data-testid="importados-json">([^<]*)<\/span>/);
    assert.ok(importadosMatch, 'importados-json presente');
    const importados = JSON.parse(importadosMatch[1]);
    assert.deepEqual(importados, [
      { id: 'ped-ok', ctx: { empresa_id: 'emp-A', group_id: 'grp-1', cliente_id: 'cli-1' } },
      { id: 'ped-b', ctx: { empresa_id: 'emp-A', group_id: 'grp-1', cliente_id: 'cli-2' } },
      { id: 'ped-301', ctx: { empresa_id: 'emp-A', group_id: 'grp-1', cliente_id: 'cli-3' } },
      { id: 'ped-302', ctx: { empresa_id: 'emp-A', group_id: 'grp-1', cliente_id: 'cli-4' } },
    ]);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
}

const cenarios = [
  { nome: 'data em São Paulo e moeda', data: '2026-12-23T01:30:00Z', valor: 2500, dataEsperada: '22/12/2026', valorEsperado: 'R$ 2.500,00' },
  { nome: 'array e data civil inválidos', data: '2026-02-29', valor: [], dataEsperada: null, valorEsperado: null },
  { nome: 'hexadecimal e data ISO inválidos', data: '2026-02-29T12:00:00Z', valor: '0x10', dataEsperada: null, valorEsperado: null },
  { nome: 'zero e ano bissexto válidos', data: '2024-02-29', valor: 0, dataEsperada: '29/02/2024', valorEsperado: 'R$ 0,00' },
];
for (const cenario of cenarios) {
  test('ImportarItensDialog em Chrome: ' + cenario.nome, () => verificarImportacaoEmChrome(cenario));
}
