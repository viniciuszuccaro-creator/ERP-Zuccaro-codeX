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

test('cadastros/regiao e cadastros/tabela-fiscal renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cadastros-reg-fis-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { DEFAULT_FORM } from '@/components/cadastros/regiao/regiaoConstants';
    import RegiaoTabGeral from '@/components/cadastros/regiao/RegiaoTabGeral';
    import RegiaoTabLogistica from '@/components/cadastros/regiao/RegiaoTabLogistica';
    import RegiaoTabComercial from '@/components/cadastros/regiao/RegiaoTabComercial';
    import RegiaoTabMetricas from '@/components/cadastros/regiao/RegiaoTabMetricas';
    import TabelaFiscalTabConfig from '@/components/cadastros/tabela-fiscal/TabelaFiscalTabConfig';
    import TabelaFiscalTabTributos from '@/components/cadastros/tabela-fiscal/TabelaFiscalTabTributos';
    import TabelaFiscalTabValidacao from '@/components/cadastros/tabela-fiscal/TabelaFiscalTabValidacao';
    import TabelaFiscalSugestaoIA from '@/components/cadastros/tabela-fiscal/TabelaFiscalSugestaoIA';
    import useTabelaFiscalIA from '@/components/cadastros/tabela-fiscal/useTabelaFiscalIA';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    function App() {
      const [regiao, setRegiao] = useState({ ...DEFAULT_FORM, nome_regiao: 'Grande SP', metricas: { total_clientes: 12 } });
      const [novaCidade, setNovaCidade] = useState({ cidade: '', estado: '', cep_inicial: '', cep_final: '' });
      const [fiscal, setFiscal] = useState({
        nome_regra: 'Venda SN', regime_tributario: 'Simples Nacional',
        cenario_operacao: 'Venda Consumidor Final', cfop: '5102',
        destino_operacao: 'Dentro do Estado', tipo_cliente: 'Pessoa Física',
        icms_cst_csosn: '102', icms_aliquota: 0, prioridade: 100, origem_mercadoria: '0 - Nacional',
      });
      const ia = useTabelaFiscalIA(true, true);

      return (
        <div className="p-4 space-y-6">
          <RegiaoTabGeral
            formData={regiao}
            setFormData={setRegiao}
            novaCidade={novaCidade}
            setNovaCidade={setNovaCidade}
            adicionarCidade={() => {}}
            removerCidade={() => {}}
            toggleEstado={() => {}}
          />
          <RegiaoTabLogistica formData={regiao} setFormData={setRegiao} />
          <RegiaoTabComercial formData={regiao} setFormData={setRegiao} />
          <RegiaoTabMetricas formData={regiao} />
          <TabelaFiscalSugestaoIA sugestaoIA={{ recomendacao: 'Manter CSOSN 102', alertas: [] }} onAplicar={() => {}} podeSalvar={true} />
          <TabelaFiscalTabConfig formData={fiscal} setFormData={setFiscal} />
          <TabelaFiscalTabTributos formData={fiscal} setFormData={setFiscal} />
          <TabelaFiscalTabValidacao formData={fiscal} setFormData={setFiscal} validandoIA={ia.validandoIA} onValidarIA={() => ia.handleValidarIA(fiscal)} podeUsarIA={true} />
        </div>
      );
    }

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <App />
        </UserProvider>
      </QueryClientProvider>
    );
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
    const { stdout } = await execFileAsync('/usr/bin/google-chrome', [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ]);
    assert.match(stdout, /Estados Abrangidos/);
    assert.match(stdout, /Total de Clientes/);
    assert.match(stdout, /Manter CSOSN 102/);
    assert.match(stdout, /Status de Validação IA/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
