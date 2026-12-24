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

test('TimelineCliente subcomponentes filtram, sanitizam anexos e respeitam timezone SP em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel para o teste real');

  const entrySource = `
    import React, { useEffect, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import TimelineFilters from '@/components/cliente/timeline-cliente/TimelineFilters';
    import TimelineEventCard from '@/components/cliente/timeline-cliente/TimelineEventCard';

    const EVENTOS = [
      {
        id: 'ev-1',
        titulo_evento: 'Pedido Aprovado #101',
        modulo_origem: 'Comercial',
        tipo_evento: 'Aprovacao',
        referencia_tipo: 'Pedido',
        referencia_numero: 'PED-101',
        empresa_id: 'emp-A',
        _empresa_label: 'Zuccaro SP',
        data_evento: '2026-12-24T02:30:00Z',
        valor_relacionado: 1500.5,
        anexo_url: 'https://cdn.zuccaro.local/pedido-101.pdf',
        anexo_tipo: 'PDF',
        acao_necessaria: true,
        resolvido: false,
      },
      {
        id: 'ev-2',
        titulo_evento: 'Tentativa XSS Anexo',
        modulo_origem: 'Fiscal',
        tipo_evento: 'Envio',
        data_evento: 'data-invalida',
        anexo_url: 'javascript:alert(1)',
      },
    ];

    function Harness() {
      const [busca, setBusca] = useState('');
      const [filtroModulo, setFiltroModulo] = useState('todos');
      const [filtroTipo, setFiltroTipo] = useState('todos');

      useEffect(() => {
        const t = setTimeout(() => {
          const selectMod = document.querySelector('[data-testid="timeline-modulo-select"]');
          if (selectMod) {
            selectMod.value = 'Comercial';
            selectMod.dispatchEvent(new Event('change', { bubbles: true }));
          }
          setTimeout(() => {
            document.body.setAttribute('data-harness-ready', 'true');
          }, 40);
        }, 60);
        return () => clearTimeout(t);
      }, []);

      const filtrados = EVENTOS.filter((ev) => {
        const mMod = filtroModulo === 'todos' || ev.modulo_origem === filtroModulo;
        const mTipo = filtroTipo === 'todos' || ev.tipo_evento === filtroTipo;
        const mBusca = !busca || ev.titulo_evento.toLowerCase().includes(busca.toLowerCase());
        return mMod && mTipo && mBusca;
      });

      return (
        <div>
          <TimelineFilters
            busca={busca}
            setBusca={setBusca}
            filtroModulo={filtroModulo}
            setFiltroModulo={setFiltroModulo}
            filtroTipo={filtroTipo}
            setFiltroTipo={setFiltroTipo}
          />
          <div data-testid="lista-filtrada">
            {filtrados.map((ev, idx) => (
              <TimelineEventCard key={ev.id} evento={ev} isLast={idx === filtrados.length - 1} />
            ))}
          </div>
          <div data-testid="card-xss-isolado">
            <TimelineEventCard evento={EVENTOS[1]} isLast={true} />
          </div>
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

    const listaDom = dom.match(/data-testid="lista-filtrada">([\s\S]*?)data-testid="card-xss-isolado"/)?.[1] || '';
    assert.match(listaDom, /Pedido Aprovado #101/);
    assert.doesNotMatch(listaDom, /Tentativa XSS Anexo/);
    assert.match(listaDom, /23\/12\/2026.*23:30/);
    assert.match(listaDom, /R\$(?:&nbsp;|\s)*1\.500,50/);
    assert.match(listaDom, /data-testid="timeline-anexo-btn"/);
    assert.match(listaDom, /Ação Necessária/);

    const xssDom = dom.match(/data-testid="card-xss-isolado">([\s\S]*?)<\/body>/)?.[1] || '';
    assert.match(xssDom, /Data indisponível/);
    assert.doesNotMatch(xssDom, /data-testid="timeline-anexo-btn"/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
