import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import * as esbuild from 'esbuild';

const execFileAsync = promisify(execFile);

function resolveChromeBinary() {
  const candidates = [
    process.env.CHROME_BIN,
    ...(process.platform === 'win32'
      ? [
          'C:/Program Files/Google/Chrome/Application/chrome.exe',
          'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
        ]
      : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']),
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

test('PainelVendedor renderiza em Chrome real com RBAC fail-closed, traco para indisponivel e salvamento de meta', async (t) => {
  const chromeBin = resolveChromeBinary();
  if (!chromeBin) {
    t.skip('Chrome/Chromium nao disponivel neste ambiente');
    return;
  }

  const entrySource = `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import PainelVendedor from '@/components/comercial/PainelVendedor.jsx';

    function Harness() {
      const [meta, setMeta] = useState(40000);
      const [painelDestino, setPainelDestino] = useState('');
      const [salvos, setSalvos] = useState([]);

      return (
        <div className="space-y-4 p-2">
          <div data-testid="cenario-bloqueado">
            <PainelVendedor />
          </div>

          <div data-testid="cenario-indisponivel">
            <PainelVendedor permitido={true} resumo={null} retornosVencidos={null} />
          </div>

          <div data-testid="cenario-total-mes-indisponivel">
            <PainelVendedor
              permitido={true}
              resumo={{ totalHoje: null, totalMes: null, qtdMes: null, ticket: null, meta: 40000 }}
              retornosVencidos={[]}
            />
          </div>

          <div data-testid="cenario-espacos">
            <PainelVendedor
              permitido={true}
              resumo={{ totalMes: 20000, meta: 40000, atingimento: '   ', aFaltar: '   ' }}
              retornosVencidos={[]}
            />
          </div>

          <div data-testid="cenario-booleans">
            <PainelVendedor
              permitido={true}
              resumo={{ totalMes: 20000, meta: 40000, atingimento: false, aFaltar: false }}
              retornosVencidos={[]}
            />
          </div>

          <div data-testid="cenario-zero-numerico">
            <PainelVendedor
              permitido={true}
              resumo={{ totalHoje: 0, totalMes: 0, qtdMes: 0, ticket: 0, meta: 40000 }}
              retornosVencidos={[]}
            />
          </div>

          <div data-testid="cenario-ativo">
            <PainelVendedor
              permitido={true}
              podeEditar={true}
              resumo={{
                totalHoje: 1250.5,
                totalMes: 20000,
                qtdMes: 8,
                ticket: 2500,
                meta,
              }}
              retornosVencidos={[
                { id: 'r1', cliente_nome: 'Aco Alfa Ltda', data_proxima_acao: '2026-12-22' },
                { id: 'r2', cliente_nome: 'Construtora Beta', data_proxima_acao: '2026-02-31' },
              ]}
              onSalvarMeta={async (valor) => {
                setSalvos((prev) => [...prev, valor]);
                await new Promise((resolve) => setTimeout(resolve, 120));
                setMeta(valor);
              }}
              onIrParaPainel={(id) => setPainelDestino(id)}
            />
            <span data-testid="painel-destino">{painelDestino}</span>
            <span data-testid="salvos-json">{JSON.stringify(salvos)}</span>
          </div>
        </div>
      );
    }

    const root = createRoot(document.getElementById('root'));
    root.render(<Harness />);

    setTimeout(() => {
      const ativo = document.querySelector('[data-testid="cenario-ativo"]');
      const input = ativo?.querySelector('[data-testid="vendedor-meta-input"]');
      const btnSalvar = ativo?.querySelector('[data-testid="vendedor-meta-salvar"]');
      const btnRetornos = ativo?.querySelector('[data-testid="vendedor-ver-retornos"]');

      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
      )?.set;

      if (input && btnSalvar && setter) {
        setter.call(input, '0');
        input.dispatchEvent(new Event('input', { bubbles: true }));
        btnSalvar.click();
      }

      setTimeout(() => {
        const erroInvalido = ativo?.querySelector('[data-testid="vendedor-meta-erro"]')?.textContent || '';
        document.body.setAttribute('data-erro-invalido', erroInvalido);

        if (input && setter) {
          setter.call(input, '50000');
          input.dispatchEvent(new Event('input', { bubbles: true }));
          // Dispara Enter e, com a primeira promessa pendente, pressiona Enter novamente
          input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
          setTimeout(() => {
            input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
          }, 20);
        }
        btnRetornos?.click();
        setTimeout(() => {
          document.body.setAttribute('data-harness-ready', 'true');
        }, 200);
      }, 80);
    }, 120);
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
        '--virtual-time-budget=2000',
        '--dump-dom',
        `http://127.0.0.1:${port}/`,
      ],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    );

    assert.match(dom, /data-harness-ready="true"/);
    assert.match(dom, /data-erro-invalido="Informe um valor de meta maior que zero\."/);

    // 1. Fail-closed RBAC
    assert.match(dom, /data-testid="painel-vendedor-bloqueado"[^>]*>Sem permissão de leitura no módulo Comercial\./);

    // 2. Indisponivel -> traco (nunca 0)
    const indisponivelMatch = dom.match(/data-testid="cenario-indisponivel">([\s\S]*?)data-testid="cenario-total-mes-indisponivel"/);
    assert.ok(indisponivelMatch, 'bloco indisponivel deve existir');
    const indisponivelHtml = indisponivelMatch[1];
    assert.match(indisponivelHtml, /data-testid="vendedor-kpi-hoje"[\s\S]*?>—<\/p>/);
    assert.match(indisponivelHtml, /data-testid="vendedor-kpi-mes"[\s\S]*?>—<\/p>/);
    assert.match(indisponivelHtml, /data-testid="vendedor-kpi-qtd-mes"[\s\S]*?>—<\/p>/);
    assert.match(indisponivelHtml, /data-testid="vendedor-kpi-ticket"[\s\S]*?>—<\/p>/);
    assert.match(indisponivelHtml, /Clientes para retornar \(<!-- -->—<!-- -->\)|Clientes para retornar \(—\)/);
    assert.match(indisponivelHtml, /Retornos indisponíveis no momento\./);

    // 2b. Meta configurada com totalMes null -> atingimento em — (nunca 0.0%)
    const totalMesIndMatch = dom.match(/data-testid="cenario-total-mes-indisponivel">([\s\S]*?)data-testid="cenario-espacos"/);
    assert.ok(totalMesIndMatch, 'bloco totalMes indisponivel deve existir');
    assert.match(totalMesIndMatch[1], /data-testid="vendedor-meta-atingimento"[^>]*>—<\/span>/);
    assert.match(totalMesIndMatch[1], /Aguardando total do mês para calcular atingimento\./);

    // 2c. Espacos em atingimento/aFaltar recalculam pelo totalMes (50.0% e Faltam R$ 20.000,00)
    const espacosMatch = dom.match(/data-testid="cenario-espacos">([\s\S]*?)data-testid="cenario-booleans"/);
    assert.ok(espacosMatch, 'bloco espacos deve existir');
    assert.match(espacosMatch[1], /data-testid="vendedor-meta-atingimento"[^>]*>50\.0%<\/span>/);
    assert.match(espacosMatch[1], /Faltam R\$(?:&nbsp;|\s)*20\.000,00 para a meta\./);

    // 2d. Booleanos false em atingimento/aFaltar recalculam pelo totalMes (50.0% e Faltam R$ 20.000,00)
    const booleansMatch = dom.match(/data-testid="cenario-booleans">([\s\S]*?)data-testid="cenario-zero-numerico"/);
    assert.ok(booleansMatch, 'bloco booleans deve existir');
    assert.match(booleansMatch[1], /data-testid="vendedor-meta-atingimento"[^>]*>50\.0%<\/span>/);
    assert.match(booleansMatch[1], /Faltam R\$(?:&nbsp;|\s)*20\.000,00 para a meta\./);

    // 2e. Zero numerico preservado (0.0% e Faltam R$ 40.000,00)
    const zeroMatch = dom.match(/data-testid="cenario-zero-numerico">([\s\S]*?)data-testid="cenario-ativo"/);
    assert.ok(zeroMatch, 'bloco zero numerico deve existir');
    assert.match(zeroMatch[1], /data-testid="vendedor-kpi-hoje"[\s\S]*?>R\$(?:&nbsp;|\s)*0,00<\/p>/);
    assert.match(zeroMatch[1], /data-testid="vendedor-meta-atingimento"[^>]*>0\.0%<\/span>/);
    assert.match(zeroMatch[1], /Faltam R\$(?:&nbsp;|\s)*40\.000,00 para a meta\./);

    // 3. Cenario ativo + Enter pendente nao duplica chamada ([50000] unico) + meta atualizada (40.0%) + data valida e impossivel
    assert.match(dom, /data-testid="salvos-json">\[50000\]<\/span>/);
    assert.match(dom, /data-testid="painel-destino">retornos<\/span>/);
    assert.match(dom, /data-testid="vendedor-meta-atingimento"[^>]*>40\.0%<\/span>/);
    assert.match(dom, /Aco Alfa Ltda[\s\S]*?22\/12\/2026/);
    assert.match(dom, /Construtora Beta[\s\S]*?>—<\/span>/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
