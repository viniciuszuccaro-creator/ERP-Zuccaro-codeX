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

test('Componentes extras de producao renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'producao-extra-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { WindowProvider } from '@/components/lib/WindowManager';
    import OrdensProducaoListagem from '@/components/producao/OrdensProducaoListagem';
    import ProducaoIAPanel from '@/components/producao/ProducaoIAPanel';
    import ProducaoTabAutomacao from '@/components/producao/ProducaoTabAutomacao';
    import ProducaoTabEstoque from '@/components/producao/ProducaoTabEstoque';
    import ProducaoTabPerdas from '@/components/producao/ProducaoTabPerdas';
    import ApontamentoHistorico from '@/components/producao/apontamento-simples/ApontamentoHistorico';
    import ApontamentoSimplesForm from '@/components/producao/apontamento-simples/ApontamentoSimplesForm';
    import OPTabGeral from '@/components/producao/formulario-op/OPTabGeral';
    import OPTabMateriaPrima from '@/components/producao/formulario-op/OPTabMateriaPrima';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    function App() {
      const [cfg, setCfg] = useState({
        gerar_op_ao_aprovar: true, gerar_op_ao_faturar: false, permitir_op_sem_pedido: true,
        gerar_etiqueta_automatica: false, prazo_padrao_op_dias: 7, modo_integracao_estoque: 'reserva',
        produto_arame_recozido_id: '', produto_sucata_id: '', exigir_bitola_cadastrada: true,
        bloquear_op_sem_estoque: false, permitir_baixa_maior_teorico: false,
        perda_aco_percentual: 5, perda_arame_percentual: 10, preco_aco_kg: 8.5, preco_arame_kg: 12,
        tempo_corte_por_barra: 2, tempo_dobra_por_barra: 3, tempo_armacao_por_peca: 15,
      });
      const [aptForm, setAptForm] = useState({
        setor: 'Em Corte', item_elemento: 'V1', quantidade_produzida: 10, peso_produzido_kg: 50,
        quantidade_refugada: 0, peso_refugado_kg: 0, motivo_refugo: '', tempo_minutos: 20,
        hora_inicio: '08:00', hora_fim: '08:20', observacoes: ''
      });
      const [opForm, setOpForm] = useState({
        numero_op: 'OP-100', tipo_producao: 'Armado Padrão', pedido_id: '', cliente_nome: 'Obra Sul',
        empresa_id: '', peso_total_kg: 200, prioridade: 'Normal', status: 'Planejada', observacoes: '', itens: []
      });

      return (
        <div className="p-4 space-y-6">
          <OrdensProducaoListagem />
          <ProducaoIAPanel ordensProducao={[{ status: 'Em Corte' }]} />
          <ProducaoTabAutomacao formData={cfg} setFormData={setCfg} isDisabled={false} />
          <ProducaoTabEstoque formData={cfg} setFormData={setCfg} isDisabled={false} produtos={[]} />
          <ProducaoTabPerdas formData={cfg} setFormData={setCfg} isDisabled={false} />
          <ApontamentoSimplesForm form={aptForm} setForm={setAptForm} itensDisponiveis={[{ elemento: 'V1', tipo_peca: 'Viga' }]} onSubmit={(e) => e.preventDefault()} isPending={false} />
          <ApontamentoHistorico apontamentos={[{ item_elemento: 'V1', setor: 'Em Corte', data_hora: new Date().toISOString(), quantidade_produzida: 10, peso_produzido_kg: 50 }]} />
          <OPTabGeral formData={opForm} setFormData={setOpForm} pedidos={[]} empresas={[]} onGerarIA={() => {}} />
          <OPTabMateriaPrima formData={opForm} produtosProducao={[]} produtosInsuficientes={[]} seletorProdutoAberto={false} setSeletorProdutoAberto={() => {}} adicionarProduto={() => {}} atualizarQuantidadeItem={() => {}} removerItem={() => {}} />
        </div>
      );
    }

    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { err: null }; }
      static getDerivedStateFromError(err) { return { err }; }
      render() {
        if (this.state.err) return <pre id="err">{String(this.state.err?.stack || this.state.err)}</pre>;
        return this.props.children;
      }
    }

    createRoot(document.getElementById('root')).render(
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <UserProvider>
            <WindowProvider>
              <App />
            </WindowProvider>
          </UserProvider>
        </QueryClientProvider>
      </ErrorBoundary>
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
    const { stdout } = await execFileAsync(process.env.CHROME_BIN || '/usr/bin/google-chrome', [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ]);
    assert.match(stdout, /Ordens de Produção/);
    assert.match(stdout, /IA Produção/);
    assert.match(stdout, /Geração Automática de OP/);
    assert.match(stdout, /Integração com Estoque/);
    assert.match(stdout, /Perdas de Material/);
    assert.match(stdout, /Apontar Produção/);
    assert.match(stdout, /Histórico de Apontamentos/);
    assert.match(stdout, /Seleção de Matéria-Prima/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
