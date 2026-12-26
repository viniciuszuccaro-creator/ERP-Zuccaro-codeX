import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve('.');

test('central-vendas-360 core utils e hooks executam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'comercial-v360-core-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    window.addEventListener('error', (e) => {
      const el = document.getElementById('root');
      if (el && !el.innerHTML) el.textContent = 'WINDOW_ERROR: ' + (e.error?.stack || e.message);
    });
    window.localStorage.setItem('erp_grupo_id', 'g1');
    window.localStorage.setItem('erp_empresa_id', 'e1');
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { orcamentoParaNegociacao, pedidoParaNegociacao, proximaAcao, brl } from '@/components/comercial/central-vendas-360/negociacaoUtils';
    import { pesoDaNegociacao } from '@/components/comercial/central-vendas-360/pesoNegociacao';
    import useAcoesComerciais from '@/components/comercial/central-vendas-360/useAcoesComerciais';
    import useAcoesOrcamento from '@/components/comercial/central-vendas-360/useAcoesOrcamento';
    import useAlertasComerciais from '@/components/comercial/central-vendas-360/useAlertasComerciais';
    import useCentral360Data from '@/components/comercial/central-vendas-360/useCentral360Data';
    import useContadores360 from '@/components/comercial/central-vendas-360/useContadores360';
    import useEnvioProposta, { montarMensagemProposta } from '@/components/comercial/central-vendas-360/useEnvioProposta';
    import useNovaNegociacao, { proximoNumeroOrcamento } from '@/components/comercial/central-vendas-360/useNovaNegociacao';
    import usePesosProdutos from '@/components/comercial/central-vendas-360/usePesosProdutos';
    import usePreferenciasCentral360 from '@/components/comercial/central-vendas-360/usePreferenciasCentral360';
    import useRascunhoNegociacao from '@/components/comercial/central-vendas-360/useRascunhoNegociacao';

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, enabled: false } },
    });

    const orc = {
      id: 'o1',
      numero_orcamento: 'ORC-0042',
      cliente_nome: 'Construtora Gama',
      status: 'Pendente',
      data_validade: '2020-01-01',
      itens: [{ produto_id: 'prod-1', descricao: 'Barra 10mm', quantidade: 10, valor_unitario: 50 }],
    };

    function App() {
      const negOrc = orcamentoParaNegociacao(orc);
      const negPed = pedidoParaNegociacao({ id: 'p1', numero_pedido: 'PED-10', status: 'Aguardando Aprovação', updated_date: '2020-01-01', valor_total: 500, peso_total_kg: 120 });
      const acoes = useAcoesComerciais();
      const acoesOrc = useAcoesOrcamento({ negociacao: negOrc });
      const alertas = useAlertasComerciais({ negociacoes: [negOrc, negPed] });
      const centralData = useCentral360Data({ enabled: false });
      const contadores = useContadores360();
      const envio = useEnvioProposta({ negociacao: negOrc });
      const nova = useNovaNegociacao({ orcamentos: [orc] });
      const pesos = usePesosProdutos([negOrc]);
      const prefs = usePreferenciasCentral360();
      const rascunho = useRascunhoNegociacao({ chave: 'k1', habilitado: false });

      const peso = pesoDaNegociacao(negPed, pesos);
      const msg = montarMensagemProposta(negOrc, 'Matriz');
      const proxNum = proximoNumeroOrcamento([orc]);

      return (
        <div id="v360-core-root">
          <span data-numero={negOrc.numero}>{negOrc.numero}</span>
          <span data-acao={proximaAcao(negPed)}>{proximaAcao(negPed)}</span>
          <span data-brl={brl(negPed.totais.total)}>{brl(negPed.totais.total)}</span>
          <span data-peso={peso?.kg}>{peso?.kg}</span>
          <span data-alertas={alertas.total}>{alertas.total}</span>
          <span data-prox={proxNum}>{proxNum}</span>
          <span data-msg={msg.includes('ORC-0042') ? 'ok' : 'fail'}>ok</span>
          <span data-hooks={String(!acoes.carregando || acoes.carregando) + String(acoesOrc.executando) + String(centralData.buscando) + String(contadores.atendimento) + String(envio.enviando) + String(nova.salvando) + String(prefs.larguraPainel) + String(rascunho.carregando)}>ready</span>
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
    const { stdout } = await execFileAsync(
      '/usr/bin/google-chrome',
      ['--headless', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { maxBuffer: 20 * 1024 * 1024 }
    );
    assert.ok(stdout.includes('ORC-0042'), `Deveria renderizar negociacaoUtils. DOM: ${stdout.slice(0, 600)}`);
    assert.ok(stdout.includes('ORC-0043'), 'Deveria calcular proximoNumeroOrcamento');
    assert.ok(stdout.includes('data-peso="120"'), 'Deveria calcular pesoDaNegociacao');
    assert.ok(stdout.includes('data-alertas="1"'), 'Deveria detectar proposta vencida');
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
