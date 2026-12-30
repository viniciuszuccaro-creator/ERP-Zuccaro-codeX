import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);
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

  const jsCode = fs.readFileSync(outJs, 'utf8');
  const server = http.createServer((req, res) => {
    if (req.url === '/bundle.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end(jsCode);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><html><body><div id="root"></div><script type="module" src="/bundle.js"></script></body></html>');
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    const { stdout } = await execFileAsync(process.env.CHROME_BIN || '/usr/bin/google-chrome', [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ]);
    assert.match(stdout, /Exportacao e FluxoPedido OK/);
    assert.match(stdout, /data-csv-ok="true"/);
    assert.match(stdout, /data-file-ok="true"/);
    assert.match(stdout, /data-footer-ok="true"/);
    assert.match(stdout, /data-blocked-ok="true"/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
