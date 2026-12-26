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

test('hub-atendimento views e hook renderizam no Chrome real', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'hub-atendimento-chrome-'));
  const entryFile = path.join(tmpDir, 'entry.jsx');
  const bundleFile = path.join(tmpDir, 'bundle.js');

  await fs.writeFile(
    entryFile,
    `
    import React, { useState, useRef } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import HubAtendimentoFiltros from '@/components/hub-atendimento/HubAtendimentoFiltros';
    import HubAtendimentoKPIs from '@/components/hub-atendimento/HubAtendimentoKPIs';
    import HubAtendimentoTabs from '@/components/hub-atendimento/HubAtendimentoTabs';
    import HubAtendimentoListaConversas from '@/components/hub-atendimento/HubAtendimentoListaConversas';
    import HubAtendimentoChatPanel from '@/components/hub-atendimento/HubAtendimentoChatPanel';
    import HubAtendimentoPainelLateral from '@/components/hub-atendimento/HubAtendimentoPainelLateral';
    import { useHubAtendimentoData } from '@/components/hub-atendimento/useHubAtendimentoData';

    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() {
        if (this.state.error) return <pre data-error="true">{String(this.state.error.stack || this.state.error)}</pre>;
        return this.props.children;
      }
    }

    function Harness() {
      const [abaAtiva, setAbaAtiva] = useState('atendimento');
      const [layoutExpandido, setLayoutExpandido] = useState(false);
      const [buscaTexto, setBuscaTexto] = useState('');
      const [filtroStatus, setFiltroStatus] = useState('Todas');
      const [filtroCanal, setFiltroCanal] = useState('Todos');
      const [filtroPrioridade, setFiltroPrioridade] = useState('Todas');
      const [conversaSelecionada, setConversaSelecionada] = useState({
        id: 'conv-1',
        cliente_nome: 'Construtora Horizonte',
        canal: 'WhatsApp',
        prioridade: 'Urgente',
        status: 'Em Progresso',
        sessao_id: 'sess-abc123456789',
        intent_principal: 'Orçamento de Vergalhão',
        total_mensagens: 4,
        mensagens_bot: 2,
        mensagens_cliente: 2,
        sentimento_geral: 'Positivo',
        data_ultima_mensagem: '2026-12-25T15:30:00Z',
      });
      const [mensagemAtendente, setMensagemAtendente] = useState('');
      const [arquivoAnexo, setArquivoAnexo] = useState(null);
      const [exibirPainelLateral, setExibirPainelLateral] = useState(true);
      const [painelLateralConteudo, setPainelLateralConteudo] = useState('info');
      const messagesEndRef = useRef(null);

      const hook = useHubAtendimentoData({
        filtroStatus,
        filtroCanal,
        filtroPrioridade,
        buscaTexto,
        conversaSelecionada,
        setConversaSelecionada,
        setMensagemAtendente,
      });

      const metricasMock = {
        total: 12,
        emProgresso: 4,
        aguardando: 3,
        naoAtribuidas: 2,
        resolvidasHoje: 3,
        taxaResolucaoBot: 78,
      };

      return (
        <div id="hub-root" data-hook-ok={String(typeof hook.enviarMensagemMutation.mutate === 'function')}>
          <HubAtendimentoTabs
            abaAtiva={abaAtiva}
            setAbaAtiva={setAbaAtiva}
            layoutExpandido={layoutExpandido}
            setLayoutExpandido={setLayoutExpandido}
          />
          <HubAtendimentoKPIs metricas={metricasMock} botSla={{ chats: 24, sla_ok: 22, sla_total: 24 }} />
          <HubAtendimentoFiltros
            buscaTexto={buscaTexto}
            setBuscaTexto={setBuscaTexto}
            filtroStatus={filtroStatus}
            setFiltroStatus={setFiltroStatus}
            filtroCanal={filtroCanal}
            setFiltroCanal={setFiltroCanal}
            filtroPrioridade={filtroPrioridade}
            setFiltroPrioridade={setFiltroPrioridade}
            onRefresh={() => {}}
          />
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
            <HubAtendimentoListaConversas
              conversasFiltradas={[conversaSelecionada]}
              isLoading={false}
              conversaSelecionada={conversaSelecionada}
              setConversaSelecionada={setConversaSelecionada}
              metricas={metricasMock}
            />
            <HubAtendimentoChatPanel
              conversaSelecionada={conversaSelecionada}
              mensagens={[
                { id: 'm1', tipo_remetente: 'Cliente', remetente_nome: 'João', mensagem: 'Preciso de 50 barras', data_envio: '2026-12-25T15:29:00Z' },
              ]}
              user={{ id: 'u1', full_name: 'Atendente' }}
              mensagemAtendente={mensagemAtendente}
              setMensagemAtendente={setMensagemAtendente}
              arquivoAnexo={arquivoAnexo}
              setArquivoAnexo={setArquivoAnexo}
              enviarMensagemMutation={hook.enviarMensagemMutation}
              assumirConversaMutation={hook.assumirConversaMutation}
              resolverConversaMutation={hook.resolverConversaMutation}
              exibirPainelLateral={exibirPainelLateral}
              setExibirPainelLateral={setExibirPainelLateral}
              setPainelLateralConteudo={setPainelLateralConteudo}
              setExibirTransferir={() => {}}
              messagesEndRef={messagesEndRef}
            />
            <HubAtendimentoPainelLateral
              conversaSelecionada={conversaSelecionada}
              mensagens={[]}
              painelLateralConteudo={painelLateralConteudo}
              setPainelLateralConteudo={setPainelLateralConteudo}
              setMensagemAtendente={setMensagemAtendente}
              setConversaSelecionada={setConversaSelecionada}
            />
          </div>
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
    assert.match(dom, /Construtora Horizonte/);
    assert.match(dom, /Orçamento de Vergalhão/);
    assert.match(dom, /Preciso de 50 barras/);
    assert.match(dom, /Dados do Cliente/);
    assert.match(dom, /data-hook-ok="true"/);
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
