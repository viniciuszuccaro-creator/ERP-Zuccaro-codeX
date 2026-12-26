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

test('comercial armado padrao, central aprovacoes e analise pedido renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'comercial-armado-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  const stubFetch = `
    window.addEventListener('error', (e) => {
      const el = document.getElementById('root');
      if (el && !el.innerHTML) el.textContent = 'WINDOW_ERROR: ' + (e.error?.stack || e.message);
    });
    window.localStorage.setItem('erp_grupo_id', 'g1');
    window.localStorage.setItem('erp_empresa_id', 'e1');
    if (typeof window.ResizeObserver === 'undefined') {
      window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
    }
  `;

  fs.writeFileSync(entryPath, `
    ${stubFetch}
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { WindowProvider } from '@/components/lib/WindowManager';
    import { UserProvider } from '@/components/lib/UserContext';
    import ArmadoPadraoFormFields from '@/components/comercial/ArmadoPadraoFormFields';
    import ArmadoPadraoListaPecas from '@/components/comercial/ArmadoPadraoListaPecas';
    import ArmadoPadraoResumoMaterias from '@/components/comercial/ArmadoPadraoResumoMaterias';
    import { useArmadoPadraoCalculo } from '@/components/comercial/useArmadoPadraoCalculo';
    import AprovacoesKPIs from '@/components/comercial/central-aprovacoes/AprovacoesKPIs';
    import AprovacoesTable from '@/components/comercial/central-aprovacoes/AprovacoesTable';
    import useCentralAprovacoes from '@/components/comercial/central-aprovacoes/useCentralAprovacoes';
    import AnalisePedidoDescontoGeral from '@/components/comercial/analise-pedido-aprovacao/AnalisePedidoDescontoGeral';
    import AnalisePedidoInfoCard from '@/components/comercial/analise-pedido-aprovacao/AnalisePedidoInfoCard';
    import AnalisePedidoItensTable from '@/components/comercial/analise-pedido-aprovacao/AnalisePedidoItensTable';
    import AnalisePedidoResumoFinanceiro from '@/components/comercial/analise-pedido-aprovacao/AnalisePedidoResumoFinanceiro';
    import useAnalisePedidoCalculo from '@/components/comercial/analise-pedido-aprovacao/useAnalisePedidoCalculo';

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, enabled: false } },
    });

    const pedidoMock = {
      id: 'ped-1',
      numero_pedido: 'PED-2026-001',
      cliente_nome: 'Construtora Alpha Ltda',
      vendedor: 'Carlos Silva',
      empresa_id: 'e1',
      group_id: 'g1',
      valor_total: 12500,
      valor_frete: 350,
      desconto_solicitado_percentual: 12,
      margem_aplicada_vendedor: 8.5,
      margem_minima_produto: 10,
      status_aprovacao: 'pendente',
      created_date: '2026-12-25T10:00:00Z',
      itens_revenda: [
        { descricao: 'Vergalhão CA-50 10mm', quantidade: 10, preco_unitario: 60, custo_unitario: 45 }
      ],
    };

    function App() {
      const [formData, setFormData] = useState({
        preco_kg_armado: 8.5,
        itens_armado_padrao: [
          {
            identificador: 'V1',
            tipo_peca: 'viga',
            etapa_obra_id: 'estrutura',
            etapa_obra_nome: 'Estrutura',
            quantidade: 2,
            comprimento: 4,
            bitola_principal: '10mm',
            quantidade_ferros_principais: 4,
            estribo_bitola: '5mm',
            quantidade_estribos: 20,
            peso_total_kg: 45.5,
            preco_venda_total: 386.75,
            descricao_automatica: '2 VIGA [Estrutura] de 4m — 4 ferros 10mm',
          }
        ],
        itens_revenda: []
      });

      const armado = useArmadoPadraoCalculo({ formData, setFormData, onNext: () => {} });
      const central = useCentralAprovacoes('e1');
      const analise = useAnalisePedidoCalculo(pedidoMock);

      return (
        <div id="comercial-armado-root" className="p-4 space-y-4">
          <ArmadoPadraoFormFields
            tipoPeca="viga"
            dadosPeca={{ identificador: 'V2', quantidade: 1, comprimento: 3, bitola_principal: '10mm', estribo_bitola: '5mm' }}
            setDadosPeca={armado.setDadosPeca}
            bitolas={[{ id: 'b1', bitola_diametro_mm: 10, tipo_aco: 'CA-50' }, { id: 'b2', bitola_diametro_mm: 5, tipo_aco: 'CA-60' }]}
            tiposPeca={armado.tiposPeca}
            etapasObra={armado.etapasObra}
            pecaEditandoIndex={null}
            onAdicionar={armado.adicionarOuEditarPeca}
            onTrocarTipo={() => {}}
            onCancelarEdicao={armado.cancelarEdicao}
          />
          <ArmadoPadraoListaPecas
            itens={formData.itens_armado_padrao}
            onEditar={armado.editarPeca}
            onRemover={armado.removerPeca}
            onConsolidar={armado.consolidarPorEtapa}
            onGerarComerciais={armado.gerarItensComerciais}
          />
          <ArmadoPadraoResumoMaterias itens={formData.itens_armado_padrao} />
          <AprovacoesKPIs pendentes={1} aprovados={4} negados={0} />
          <AprovacoesTable
            pendentes={[pedidoMock]}
            historico={[{ ...pedidoMock, id: 'ped-2', status_aprovacao: 'aprovado', data_aprovacao: '2026-12-24T12:00:00Z' }]}
            permitido={central.permitido}
            onAprovar={() => {}}
            onNegar={() => {}}
          />
          <AnalisePedidoInfoCard pedido={pedidoMock} totais={analise.totaisPedido} />
          <AnalisePedidoDescontoGeral
            descontoGeralPercentual={analise.descontoGeralPercentual}
            setDescontoGeralPercentual={analise.setDescontoGeralPercentual}
            descontoGeralValor={analise.descontoGeralValor}
            setDescontoGeralValor={analise.setDescontoGeralValor}
            descontoGeralCalculado={analise.totaisPedido.descontoGeral}
          />
          <AnalisePedidoItensTable
            todosItens={analise.todosItens}
            descontosItens={analise.descontosItens}
            calcularValoresItem={analise.calcularValoresItem}
            handleDescontoItemChange={analise.handleDescontoItemChange}
          />
          <AnalisePedidoResumoFinanceiro
            pedido={pedidoMock}
            totais={analise.totaisPedido}
            comentarios={analise.comentarios}
            setComentarios={analise.setComentarios}
            fecharAutomatico={analise.fecharAutomatico}
            setFecharAutomatico={analise.setFecharAutomatico}
            onAprovar={() => {}}
            onNegar={() => {}}
            temEstoqueInsuficiente={analise.temEstoqueInsuficiente}
          />
        </div>
      );
    }

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <WindowProvider>
            <App />
          </WindowProvider>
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
    assert.ok(stdout.includes('Configurar Viga'), `Deveria renderizar ArmadoPadraoFormFields. DOM: ${stdout.slice(0, 800)}`);
    assert.ok(stdout.includes('Peças Adicionadas (1)'), 'Deveria renderizar ArmadoPadraoListaPecas');
    assert.ok(stdout.includes('Bitola 10mm'), 'Deveria renderizar ArmadoPadraoResumoMaterias');
    assert.ok(stdout.includes('Pedidos Pendentes de Aprovação de Desconto'), 'Deveria renderizar AprovacoesTable');
    assert.ok(stdout.includes('PED-2026-001'), 'Deveria renderizar AnalisePedidoInfoCard');
    assert.ok(stdout.includes('Desconto Geral do Pedido'), 'Deveria renderizar AnalisePedidoDescontoGeral');
    assert.ok(stdout.includes('Vergalhão CA-50 10mm'), 'Deveria renderizar AnalisePedidoItensTable');
    assert.ok(stdout.includes('Resumo Financeiro'), 'Deveria renderizar AnalisePedidoResumoFinanceiro');
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
