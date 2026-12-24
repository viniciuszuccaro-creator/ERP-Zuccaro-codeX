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

test('calcularImpostosItem aceita chaves canonicas e legadas sem ignorar regime e tipo_contribuinte', async () => {
  const built = await esbuild.build({
    entryPoints: ['src/components/lib/calculoImpostos.jsx'],
    bundle: true,
    format: 'cjs',
    platform: 'node',
    write: false,
    alias: { '@': path.resolve('src') },
    define: { 'import.meta.env': '{}' },
  });
  const tmpFile = path.join('/tmp', `calculo-impostos-${Date.now()}.cjs`);
  fs.writeFileSync(tmpFile, built.outputFiles[0].text, 'utf8');
  try {
    const mod = await import(tmpFile);
    const { calcularImpostosItem, calcularImpostosNFe } = mod.default || mod;
    const base = {
      valor_unitario: 1000,
      quantidade: 1,
      ncm: '73089090',
      cfop: '6102',
      uf_emitente: 'SP',
      uf_destinatario: 'RJ',
      incluir_ipi: false,
    };

    const resCanonico = await calcularImpostosItem({
      ...base,
      regime_tributario_emitente: 'Lucro Presumido',
      tipo_contribuinte_destinatario: '9 - Não Contribuinte',
    });
    const resLegado = await calcularImpostosItem({
      ...base,
      regime_tributario: 'Lucro Presumido',
      tipo_contribuinte: '9 - Não Contribuinte',
    });
    const resNFe = await calcularImpostosNFe({
      itens: [base],
      empresa_emitente: { regime_tributario: 'Lucro Presumido', estado: 'SP' },
      cliente_destinatario: { estado: 'RJ', tipo_contribuinte: '9 - Não Contribuinte' },
    });

    assert.deepEqual(resLegado, resCanonico);
    const somaParcelas =
      resCanonico.icms.valor +
      resCanonico.ipi.valor +
      resCanonico.pis.valor +
      resCanonico.cofins.valor +
      resCanonico.difal.valor +
      resCanonico.difal.fcp_valor;
    assert.ok(Math.abs(resCanonico.total_impostos - somaParcelas) < 1e-6, 'Total do item deve conciliar com parcelas incluindo FCP');
    assert.ok(Math.abs(resCanonico.total_impostos - resNFe.total_impostos) < 1e-6, 'Total do item deve conciliar com calcularImpostosNFe');

    for (const regime of ['Simples Nacional', 'MEI']) {
      const resRegime = await calcularImpostosItem({
        ...base,
        regime_tributario_emitente: regime,
        tipo_contribuinte_destinatario: '9 - Não Contribuinte',
      });
      assert.equal(resRegime.difal.valor, 0, `${regime} nao pode gerar DIFAL negativo`);
      assert.equal(resRegime.difal.fcp_valor, 0, `${regime} nao pode gerar FCP negativo`);
      assert.ok(resRegime.total_impostos >= 0, `${regime} nao pode ter total de impostos negativo`);
      assert.ok(resRegime.valor_com_impostos >= resRegime.valor_total, `${regime} nao pode gerar desconto indevido`);
    }
  } finally {
    fs.unlinkSync(tmpFile);
  }
});

test('CalculadoraImpostos passa regime_tributario e tipo_contribuinte ao motor em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar instalado no ambiente');

  const entrySource = `
    import React, { useEffect, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { TooltipProvider } from '@/components/ui/tooltip';
    import CalculadoraImpostos from '@/components/fiscal/CalculadoraImpostos.jsx';

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    function Harness() {
      const [calc, setCalc] = useState(null);

      useEffect(() => {
        const t = setTimeout(() => {
          const btn = Array.from(document.querySelectorAll('button')).find((b) =>
            b.textContent?.includes('Calcular Impostos')
          );
          btn?.click();
          setTimeout(() => {
            document.body.setAttribute('data-harness-ready', 'true');
          }, 120);
        }, 120);
        return () => clearTimeout(t);
      }, []);

      return (
        <QueryClientProvider client={queryClient}>
          <UserProvider>
            <TooltipProvider>
              <CalculadoraImpostos
                valorInicial={1000}
                regimeInicial="Lucro Presumido"
                onCalculado={setCalc}
              />
              <span data-testid="calc-json">{JSON.stringify(calc)}</span>
            </TooltipProvider>
          </UserProvider>
        </QueryClientProvider>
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
    const calcMatch = dom.match(/data-testid="calc-json">([^<]*)<\/span>/);
    assert.ok(calcMatch, 'calc-json presente');
    const calc = JSON.parse(calcMatch[1]);
    assert.ok(calc && calc.total_impostos > 0, 'Lucro Presumido deve calcular impostos maiores que zero');
    assert.ok((calc.icms?.valor ?? calc.icms_valor) > 0, 'Lucro Presumido deve calcular ICMS');
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
