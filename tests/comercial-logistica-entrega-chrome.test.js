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

test('LogisticaEntrega EtapasEntregaCard e FreteCard validam datas SP, alocacao e frete em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel para o teste real');

  const entrySource = `
    import React, { useEffect, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import EtapasEntregaCard from '@/components/comercial/logistica-entrega/EtapasEntregaCard';
    import FreteCard, { calcularDataEntregaSugeridaSP } from '@/components/comercial/logistica-entrega/FreteCard';

    function App() {
      const [formData, setFormData] = useState({
        tipo_frete: 'CIF',
        valor_frete: 120,
        data_prevista_entrega: '2026-12-28',
        itens_armado_padrao: [{ id: 'a1' }],
        endereco_entrega_principal: { horario_inicio: '08:00', horario_fim: '12:00' },
      });

      const sugestaoViradaSP = calcularDataEntregaSugeridaSP(
        { itens_armado_padrao: [{ id: 'a1' }] },
        new Date('2026-12-24T02:30:00Z')
      );

      useEffect(() => {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        const t = setTimeout(() => {
          const inp = document.querySelector('[data-testid="frete-valor-input"]');
          if (inp) {
            setter.call(inp, '-50');
            inp.dispatchEvent(new Event('input', { bubbles: true }));
          }
          setTimeout(() => {
            document.body.setAttribute('data-harness-ready', 'true');
          }, 50);
        }, 70);
        return () => clearTimeout(t);
      }, []);

      return (
        <div>
          <span data-testid="sugestao-sp-json">{JSON.stringify(sugestaoViradaSP)}</span>
          <EtapasEntregaCard
            etapas={[
              {
                id: 'et-1',
                sequencia: 1,
                nome_etapa: 'Entrega Lote 1',
                status_etapa: 'Faturada',
                quantidade_total_itens: 5,
                peso_total_etapa_kg: 320.5,
                valor_total_etapa: 4500.75,
                data_prevista_entrega: '2026-12-24',
              },
            ]}
            totalItens={5}
            totalItensAlocados={5}
            permitido={true}
          />
          <FreteCard
            formData={formData}
            setFormData={setFormData}
            freteGratis={false}
            onCalcularFrete={() => {}}
          />
          <span data-testid="frete-state">{JSON.stringify(formData)}</span>
        </div>
      );
    }

    const root = createRoot(document.getElementById('root'));
    root.render(<App />);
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

    // Em 2026-12-24T02:30:00Z, ainda e 23/12/2026 em SP; +10 dias = 2027-01-02
    const sugestao = JSON.parse(dom.match(/data-testid="sugestao-sp-json">([^<]*)<\/span>/)?.[1] || '{}');
    assert.equal(sugestao.dataIsoSP, '2027-01-02');

    assert.match(dom, /data-testid="etapa-prev-et-1">24\/12\/2026</);
    assert.match(dom, /R\$(?:&nbsp;|\s)*4\.500,75/);
    assert.match(dom, /data-testid="etapas-100-alocado"/);
    assert.match(dom, /data-testid="frete-erro-validacao"/);

    const freteState = JSON.parse(dom.match(/data-testid="frete-state">([^<]*)<\/span>/)?.[1] || '{}');
    assert.equal(freteState.valor_frete, 120);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
