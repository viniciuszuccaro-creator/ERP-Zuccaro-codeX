import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import esbuild from 'esbuild';

import { renderChromeDom } from './helpers/adminChrome.js';
const ROOT = process.cwd();

test('lib/exportacao, lib/exportacao-excel e lib/fluxoPedido funcionam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lib-exp-fluxo-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { converterParaCSV, nomeArquivoComData } from '@/components/lib/exportacao-excel/csvCore';
    import { FOOTER_PADRAO } from '@/components/lib/exportacao/pdfUtils';
    import { validarEAuditarExportacao } from '@/components/lib/exportacao-excel/auditoriaExportacao';
    import { getUsuarioAtual } from '@/components/lib/fluxoPedido/auditHelper';

    const csv = converterParaCSV(
      [{ pedido: 'PED-1', valor: 1500 }],
      [{ key: 'pedido', label: 'Pedido' }, { key: 'valor', label: 'Valor', tipo: 'moeda' }]
    );
    const filename = nomeArquivoComData('pedidos');

    let blocked = false;
    try {
      validarEAuditarExportacao({ enforce: true, allowed: false, module: 'Comercial' }, 'Pedidos', 'Pedidos');
    } catch {
      blocked = true;
    }

    function App() {
      return (
        <div
          data-csv-ok={String(csv.includes('PED-1') && csv.includes('R$ 1.500,00'))}
          data-file-ok={String(filename.startsWith('pedidos_') && filename.endsWith('.csv'))}
          data-footer-ok={String(FOOTER_PADRAO.includes('ERP Zuccaro'))}
          data-blocked-ok={String(blocked && typeof getUsuarioAtual === 'function')}
        >
          Exportacao e FluxoPedido OK
        </div>
      );
    }

    createRoot(document.getElementById('root')).render(<App />);
  `);

  await esbuild.build({
    entryPoints: [entryPath],
    bundle: true,
    outfile: outJs,
    format: 'esm',
    jsx: 'automatic',
    nodePaths: [path.join(ROOT, 'node_modules')],
    alias: { '@': path.join(ROOT, 'src') },
    loader: { '.png': 'dataurl' },
    define: {
      'process.env.NODE_ENV': '"production"',
      'import.meta.env': JSON.stringify({ MODE: 'test', DEV: false, PROD: true }),
    },
  });

  const html = await renderChromeDom({
    bundle: fs.readFileSync(outJs, 'utf8'),
    readyText: "Exportacao e FluxoPedido OK",
    tmpDir,
  });
  assert.match(html, /Exportacao e FluxoPedido OK/);
  assert.match(html, /data-csv-ok="true"/);
  assert.match(html, /data-file-ok="true"/);
  assert.match(html, /data-footer-ok="true"/);
  assert.match(html, /data-blocked-ok="true"/);
});
