import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { build } from 'esbuild';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve('.');
const CHROME_BIN = '/usr/bin/google-chrome';

test('financeiro caixa-pdv, rateio-multiempresa e remessa-retorno renderizam no Chrome real', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'financeiro-cr-chrome-'));
  const entryFile = path.join(tmpDir, 'entry.jsx');
  const bundleFile = path.join(tmpDir, 'bundle.js');

  await fs.writeFile(
    entryFile,
    `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import CaixaPDVMovimentosTab from '@/components/financeiro/caixa-pdv/CaixaPDVMovimentosTab';
    import CaixaPDVTitulosTab from '@/components/financeiro/caixa-pdv/CaixaPDVTitulosTab';
    import CaixaPDVVendaTab from '@/components/financeiro/caixa-pdv/CaixaPDVVendaTab';
    import RateioDistribuicaoCard from '@/components/financeiro/rateio-multiempresa/RateioDistribuicaoCard';
    import RateioFormFields from '@/components/financeiro/rateio-multiempresa/RateioFormFields';
    import HistoricoTab from '@/components/financeiro/remessa-retorno/HistoricoTab';
    import RemessaDialog from '@/components/financeiro/remessa-retorno/RemessaDialog';
    import RemessaTab from '@/components/financeiro/remessa-retorno/RemessaTab';
    import RetornoTab from '@/components/financeiro/remessa-retorno/RetornoTab';
    import useRemessaRetorno from '@/components/financeiro/remessa-retorno/useRemessaRetorno';

    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() {
        if (this.state.error) return <pre data-error="true">{String(this.state.error.stack || this.state.error)}</pre>;
        return this.props.children;
      }
    }

    function Harness() {
      const [carrinho, setCarrinho] = useState([{ id: 'p1', descricao: 'Barra CA-50 10mm', preco_venda: 45, quantidade: 2 }]);
      const [clienteSel, setClienteSel] = useState(null);
      const [buscaProd, setBuscaProd] = useState('');
      const [buscaCli, setBuscaCli] = useState('');
      const [desconto, setDesconto] = useState(0);
      const [tipoDesc, setTipoDesc] = useState('valor');
      const [acrescimo, setAcrescimo] = useState(0);
      const [tipoAcresc, setTipoAcresc] = useState('valor');
      const [emitirNFe, setEmitirNFe] = useState(false);
      const [emitirRecibo, setEmitirRecibo] = useState(true);
      const [emitirBoleto, setEmitirBoleto] = useState(false);
      const [tipoEntrega, setTipoEntrega] = useState('Retirada');
      const [formasVenda, setFormasVenda] = useState([{ forma_id: 'f1', forma_descricao: 'PIX', valor: 90, parcelas: 1 }]);
      const [formRateio, setFormRateio] = useState({
        tipo_documento: 'ContaPagar',
        categoria: 'Energia',
        descricao: 'Energia Galpão',
        valor_total: 1000,
        data_vencimento: '2026-12-30',
        distribuicao: [{ empresa_id: 'e1', empresa_nome: 'Matriz Aço', percentual: 60, valor: '600.00' }],
      });

      const remHook = useRemessaRetorno();

      return (
        <div id="fin-cr-root" data-hook={String(typeof remHook.handleFileUpload === 'function')}>
          <CaixaPDVMovimentosTab
            movimentosHoje={[{ id: 'm1', data_movimento: '2026-12-25T14:00:00Z', tipo_movimento: 'Entrada', descricao: 'Venda Balcão', valor: 90, pedido_id: 'ped1', forma_pagamento: 'PIX' }]}
            somatoriaFormasPagamento={{ PIX: { entradas: 90, saidas: 0, total: 90 } }}
            pedidos={[{ id: 'ped1', numero_pedido: 'PED-99', cliente_nome: 'Obra Central' }]}
          />
          <CaixaPDVTitulosTab
            tipo="receber"
            titulos={[{ id: 't1', cliente: 'Obra Central', descricao: 'Parcela 1/2', valor: 500 }]}
            liquidarTitulo={{ isPending: false, mutate: () => {} }}
            contextoValido={true}
            podeLiquidarTitulos={true}
          />
          <CaixaPDVVendaTab
            carrinho={carrinho} setCarrinho={setCarrinho}
            clienteSelecionado={clienteSel} setClienteSelecionado={setClienteSel}
            buscaProduto={buscaProd} setBuscaProduto={setBuscaProd}
            buscaCliente={buscaCli} setBuscaCliente={setBuscaCli}
            produtosFiltrados={[{ id: 'p1', descricao: 'Barra CA-50 10mm', preco_venda: 45, estoque_atual: 100 }]}
            clientesFiltrados={[]}
            desconto={desconto} setDesconto={setDesconto}
            tipoDesconto={tipoDesc} setTipoDesconto={setTipoDesc}
            acrescimo={acrescimo} setAcrescimo={setAcrescimo}
            tipoAcrescimo={tipoAcresc} setTipoAcrescimo={setTipoAcresc}
            emitirNFe={emitirNFe} setEmitirNFe={setEmitirNFe}
            emitirRecibo={emitirRecibo} setEmitirRecibo={setEmitirRecibo}
            emitirBoleto={emitirBoleto} setEmitirBoleto={setEmitirBoleto}
            tipoEntrega={tipoEntrega} setTipoEntrega={setTipoEntrega}
            formasPagamentoVenda={formasVenda} setFormasPagamentoVenda={setFormasVenda}
            formasPDV={[{ id: 'f1', descricao: 'PIX' }]}
            obterConfiguracao={() => null}
            subtotal={90} totalVenda={90} totalPago={90} troco={0}
            finalizarVenda={{ isPending: false, mutate: () => {} }}
            controlesDesabilitados={false}
          />
          <RateioFormFields formRateio={formRateio} setFormRateio={setFormRateio} />
          <RateioDistribuicaoCard dist={formRateio.distribuicao[0]} onPercentualChange={() => {}} />
          <RemessaTab
            titulosAptosRemessa={[{ id: 'tr1', cliente: 'Construtora Sul', descricao: 'Boleto NF 10', data_vencimento: '2026-12-30', valor: 2000, canal_origem: 'ERP' }]}
            titulosSelecionados={[]}
            setTitulosSelecionados={() => {}}
            valorTotalSelecionado={0}
            onGerarRemessa={() => {}}
            contextoValido={true}
            podeGerarRemessa={true}
          />
          <RetornoTab handleFileUpload={remHook.handleFileUpload} processandoRetorno={false} contextoValido={true} podeProcessarRetorno={true} />
          <HistoricoTab arquivos={[{ id: 'a1', tipo_arquivo: 'Remessa', banco_nome: 'Itaú', numero_arquivo: 1, data_geracao: '2026-12-25', quantidade_titulos: 1, valor_total: 2000, status: 'Gerado', arquivo_nome: 'REM341_1.REM', conteudo_arquivo: 'REG:1' }]} />
          <RemessaDialog open={false} onOpenChange={() => {}} bancos={[]} bancoSelecionado="" setBancoSelecionado={() => {}} titulosSelecionados={[]} valorTotalSelecionado={0} onConfirmar={() => {}} contextoValido={true} podeGerarRemessa={true} />
        </div>
      );
    }

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });
    createRoot(document.getElementById('root')).render(
      <ErrorBoundary>
        <QueryClientProvider client={qc}>
          <UserProvider>
            <Harness />
          </UserProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    );
    `,
    'utf8'
  );

  await build({
    entryPoints: [entryFile],
    bundle: true,
    outfile: bundleFile,
    format: 'iife',
    loader: { '.js': 'jsx', '.jsx': 'jsx' },
    nodePaths: [path.join(ROOT, 'node_modules')],
    alias: { '@': path.join(ROOT, 'src') },
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' },
  });

  const bundleCode = await fs.readFile(bundleFile, 'utf8');
  const html = '<!doctype html><html><head><meta charset="utf-8"/></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>';

  const server = http.createServer((req, res) => {
    if (req.url === '/bundle.js') {
      res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
      res.end(bundleCode);
      return;
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(html);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(
      CHROME_BIN,
      ['--headless', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { maxBuffer: 10 * 1024 * 1024, timeout: 25000 }
    );
    assert.doesNotMatch(dom, /data-error="true"/);
    assert.match(dom, /Somatória por Forma de Pagamento/);
    assert.match(dom, /Barra CA-50 10mm/);
    assert.match(dom, /Matriz Aço/);
    assert.match(dom, /Títulos Aptos para Remessa/);
    assert.match(dom, /Importar Arquivo de Retorno CNAB/);
    assert.match(dom, /Histórico de Arquivos CNAB/);
    assert.match(dom, /data-hook="true"/);
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
