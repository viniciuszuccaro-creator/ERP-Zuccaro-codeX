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

    const resMeioCentavo = await calcularImpostosItem({
      valor_unitario: 13.25,
      quantidade: 1,
      ncm: '73089090',
      cfop: '5102',
      uf_emitente: 'SP',
      uf_destinatario: 'SP',
      regime_tributario_emitente: 'Lucro Presumido',
      tipo_contribuinte_destinatario: '1 - Contribuinte',
      incluir_ipi: false,
    });
    assert.equal(resMeioCentavo.icms.valor, 2.39);
    const resSemDuplaAproximacao = await calcularImpostosItem({
      valor_unitario: 13.2449999,
      quantidade: 1,
      ncm: '73089090',
      cfop: '5102',
      uf_emitente: 'SP',
      uf_destinatario: 'SP',
      regime_tributario_emitente: 'Lucro Presumido',
      tipo_contribuinte_destinatario: '1 - Contribuinte',
      incluir_ipi: false,
    });
    assert.equal(resSemDuplaAproximacao.valor_total, 13.24);
    const resMeioCentavoAlto = await calcularImpostosItem({
      valor_unitario: 45515.75,
      quantidade: 1,
      ncm: '73089090',
      cfop: '5102',
      uf_emitente: 'SP',
      uf_destinatario: 'SP',
      regime_tributario_emitente: 'Lucro Presumido',
      tipo_contribuinte_destinatario: '1 - Contribuinte',
      incluir_ipi: false,
    });
    assert.equal(resMeioCentavoAlto.icms.valor, 8192.84);
    const somaMeioCentavo =
      resMeioCentavo.icms.valor +
      resMeioCentavo.ipi.valor +
      resMeioCentavo.pis.valor +
      resMeioCentavo.cofins.valor +
      resMeioCentavo.difal.valor +
      resMeioCentavo.difal.fcp_valor;
    assert.equal(resMeioCentavo.total_impostos, Number(somaMeioCentavo.toFixed(2)));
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
      const [calcLP, setCalcLP] = useState(null);
      const [qtdCalls, setQtdCalls] = useState([]);
      const [valorCalls, setValorCalls] = useState([]);

      useEffect(() => {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        const t = setTimeout(() => {
          ['cenario-simples', 'cenario-mei', 'cenario-lp-30'].forEach((id) => {
            const btn = Array.from(document.querySelectorAll('[data-testid="' + id + '"] button')).find((b) =>
              b.textContent?.includes('Calcular Impostos')
            );
            btn?.click();
          });

          const qtdBox = document.querySelector('[data-testid="cenario-qtd-validacao"]');
          const qtdInput = qtdBox?.querySelector('[data-testid="calc-input-quantidade"]');
          const qtdBtn = Array.from(qtdBox?.querySelectorAll('button') || []).find((b) =>
            b.textContent?.includes('Calcular Impostos')
          );

          const valorBox = document.querySelector('[data-testid="cenario-valor-validacao"]');
          const valorInput = valorBox?.querySelector('[data-testid="calc-input-valor"]');
          const valorBtn = Array.from(valorBox?.querySelectorAll('button') || []).find((b) =>
            b.textContent?.includes('Calcular Impostos')
          );

          const setInput = (input, val) => {
            if (input) {
              setter.call(input, val);
              input.dispatchEvent(new Event('input', { bubbles: true }));
            }
          };

          setInput(qtdInput, '1.5');
          setTimeout(() => {
            qtdBtn?.click();
            setTimeout(() => {
              document.body.setAttribute('data-qtd-15-alerta', String(Boolean(qtdBox?.textContent?.includes('Cálculo indisponível'))));
              setInput(qtdInput, '1e2');
              setTimeout(() => {
                qtdBtn?.click();
                setTimeout(() => {
                  document.body.setAttribute('data-qtd-1e2-alerta', String(Boolean(qtdBox?.textContent?.includes('Cálculo indisponível'))));
                  setInput(qtdInput, '2');
                  setTimeout(() => {
                    qtdBtn?.click();
                    setTimeout(() => {
                      setInput(valorInput, '13.2449999');
                      setTimeout(() => {
                        valorBtn?.click();
                        setTimeout(() => {
                          document.body.setAttribute('data-valor-132449999-alerta', String(Boolean(valorBox?.textContent?.includes('Cálculo indisponível'))));
                          setInput(valorInput, '0.001');
                          setTimeout(() => {
                            valorBtn?.click();
                            setTimeout(() => {
                              document.body.setAttribute('data-valor-0001-alerta', String(Boolean(valorBox?.textContent?.includes('Cálculo indisponível'))));
                              setInput(valorInput, '13.25');
                              setTimeout(() => {
                                valorBtn?.click();
                                setTimeout(() => {
                                  setInput(valorInput, '150000.14');
                                  setTimeout(() => {
                                    valorBtn?.click();
                                    setTimeout(() => {
                                      setInput(valorInput, '45515.75');
                                      setTimeout(() => {
                                        valorBtn?.click();
                                        setTimeout(() => {
                                          document.body.setAttribute('data-harness-ready', 'true');
                                        }, 80);
                                      }, 30);
                                    }, 40);
                                  }, 30);
                                }, 40);
                              }, 30);
                            }, 40);
                          }, 30);
                        }, 40);
                      }, 30);
                    }, 40);
                  }, 30);
                }, 40);
              }, 30);
            }, 40);
          }, 30);
        }, 120);
        return () => clearTimeout(t);
      }, []);

      return (
        <QueryClientProvider client={queryClient}>
          <UserProvider>
            <TooltipProvider>
              <div data-testid="cenario-simples">
                <CalculadoraImpostos
                  valorInicial={1000}
                  regimeInicial="Simples Nacional"
                  ufDestinatarioInicial="RJ"
                  tipoContribuinteInicial="9 - Não Contribuinte"
                />
              </div>
              <div data-testid="cenario-mei">
                <CalculadoraImpostos
                  valorInicial={1000}
                  regimeInicial="MEI"
                  ufDestinatarioInicial="RJ"
                  tipoContribuinteInicial="9 - Não Contribuinte"
                />
              </div>
              <div data-testid="cenario-lp-30">
                <CalculadoraImpostos
                  valorInicial={30}
                  regimeInicial="Lucro Presumido"
                  ufDestinatarioInicial="RJ"
                  tipoContribuinteInicial="9 - Não Contribuinte"
                  onCalculado={setCalcLP}
                />
                <span data-testid="calc-json">{JSON.stringify(calcLP)}</span>
              </div>
              <div data-testid="cenario-qtd-validacao">
                <CalculadoraImpostos
                  valorInicial={100}
                  regimeInicial="Lucro Presumido"
                  onCalculado={(c) => setQtdCalls((prev) => [...prev, c.valor_total])}
                />
                <span data-testid="qtd-calls-json">{JSON.stringify(qtdCalls)}</span>
              </div>
              <div data-testid="cenario-valor-validacao">
                <CalculadoraImpostos
                  valorInicial={100}
                  regimeInicial="Lucro Presumido"
                  onCalculado={(c) => setValorCalls((prev) => [...prev, c.valor_total])}
                />
                <span data-testid="valor-calls-json">{JSON.stringify(valorCalls)}</span>
              </div>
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

  const parseBrlToCents = (brl) => {
    const clean = brl.replace(/[^\d,]/g, '').replace(',', '.');
    return Math.round(Number(clean) * 100);
  };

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

    const simplesMatch = dom.match(/data-testid="cenario-simples">([\s\S]*?)data-testid="cenario-mei"/)?.[1] || '';
    assert.match(simplesMatch, /Resultado do Cálculo/);
    assert.doesNotMatch(simplesMatch, /DIFAL Aplicável/);

    const meiMatch = dom.match(/data-testid="cenario-mei">([\s\S]*?)data-testid="cenario-lp-30"/)?.[1] || '';
    assert.match(meiMatch, /Resultado do Cálculo/);
    assert.doesNotMatch(meiMatch, /DIFAL Aplicável/);

    const lpMatch = dom.match(/data-testid="cenario-lp-30">([\s\S]*?)data-testid="cenario-qtd-validacao"/)?.[1] || '';
    assert.match(lpMatch, /DIFAL Aplicável/);

    const totalBrl = lpMatch.match(/Total Impostos<\/p><p[^>]*>(R\$(?:&nbsp;|\s)*[\d.,]+)<\/p>/)?.[1];
    assert.ok(totalBrl, 'Total Impostos exibido');
    const valorComImpBrl = lpMatch.match(/Valor com Impostos<\/p>[\s\S]*?<p[^>]*class="text-3xl[^"]*">(R\$(?:&nbsp;|\s)*[\d.,]+)<\/p>/)?.[1];
    assert.ok(valorComImpBrl, 'Valor com Impostos exibido');

    const parcelaLabels = ['ICMS', 'PIS', 'COFINS', 'DIFAL', 'FCP \\(Fundo Pobreza\\)'];
    let somaParcelasCents = 0;
    for (const label of parcelaLabels) {
      const m = lpMatch.match(new RegExp(`>${label}</p>[\\s\\S]*?<div[^>]*>(R\\$(?:&nbsp;|\\s)*[\\d.,]+)</div>`));
      if (m) {
        somaParcelasCents += parseBrlToCents(m[1]);
      }
    }
    const totalImpostosCents = parseBrlToCents(totalBrl);
    const valorComImpCents = parseBrlToCents(valorComImpBrl);
    assert.ok(totalImpostosCents > 0, 'Total de impostos exibido maior que zero');
    assert.equal(somaParcelasCents, totalImpostosCents, 'Soma dos centavos das parcelas exibidas deve bater com Total Impostos exibido');
    assert.equal(valorComImpCents, 3000 + totalImpostosCents, 'Valor com Impostos exibido deve bater com 30,00 + Total Impostos');

    assert.match(dom, /data-qtd-15-alerta="true"/);
    assert.match(dom, /data-qtd-1e2-alerta="true"/);
    const qtdMatch = dom.match(/data-testid="qtd-calls-json">([^<]*)<\/span>/);
    assert.ok(qtdMatch, 'qtd-calls-json presente');
    assert.deepEqual(JSON.parse(qtdMatch[1]), [200]);

    assert.match(dom, /data-valor-132449999-alerta="true"/);
    assert.match(dom, /data-valor-0001-alerta="true"/);
    const valorMatch = dom.match(/data-testid="valor-calls-json">([^<]*)<\/span>/);
    assert.ok(valorMatch, 'valor-calls-json presente');
    assert.deepEqual(JSON.parse(valorMatch[1]), [13.25, 150000.14, 45515.75]);
    const valorBoxDom = dom.match(/data-testid="cenario-valor-validacao">([\s\S]*?)<\/div><\/div><\/div>/)?.[0] || dom;
    assert.match(valorBoxDom, /R\$(?:&nbsp;|\s)*8\.192,84/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
