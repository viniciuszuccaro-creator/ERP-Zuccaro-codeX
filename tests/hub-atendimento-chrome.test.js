import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import esbuild from 'esbuild';

import { renderChromeDom } from './helpers/adminChrome.js';
const ROOT = process.cwd();

test('Componentes de hub-atendimento renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-atend-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import HubAtendimentoKPIs from '@/components/hub-atendimento/HubAtendimentoKPIs';
    import HubAtendimentoFiltros from '@/components/hub-atendimento/HubAtendimentoFiltros';
    import HubAtendimentoTabs from '@/components/hub-atendimento/HubAtendimentoTabs';
    import HubAtendimentoListaConversas from '@/components/hub-atendimento/HubAtendimentoListaConversas';
    import HubAtendimentoChatPanel from '@/components/hub-atendimento/HubAtendimentoChatPanel';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    const conversa = {
      id: 'conv-1',
      cliente_nome: 'Maria Souza',
      canal: 'WhatsApp',
      status: 'Em Progresso',
      intent_principal: 'Orçamento de Vergalhão',
      sessao_id: 'sess-1234567890',
      data_ultima_mensagem: new Date().toISOString(),
    };

    function App() {
      const [aba, setAba] = useState('atendimento');
      const [msg, setMsg] = useState('');
      const [anexo, setAnexo] = useState(null);
      return (
        <div className="p-4 space-y-6">
          <HubAtendimentoTabs abaAtiva={aba} setAbaAtiva={setAba} layoutExpandido={false} setLayoutExpandido={() => {}} />
          <HubAtendimentoKPIs metricas={{ total: 10, emProgresso: 4, aguardando: 3, naoAtribuidas: 2, resolvidasHoje: 5, taxaResolucaoBot: 75 }} botSla={{ chats: 10, sla_ok: 9, sla_total: 10 }} />
          <HubAtendimentoFiltros buscaTexto="" setBuscaTexto={() => {}} filtroStatus="Todas" setFiltroStatus={() => {}} filtroCanal="Todos" setFiltroCanal={() => {}} filtroPrioridade="Todas" setFiltroPrioridade={() => {}} onRefresh={() => {}} />
          <HubAtendimentoListaConversas conversasFiltradas={[conversa]} isLoading={false} conversaSelecionada={conversa} setConversaSelecionada={() => {}} metricas={{ naoAtribuidas: 2 }} />
          <HubAtendimentoChatPanel
            conversaSelecionada={conversa}
            mensagens={[{ id: 'm1', tipo_remetente: 'Cliente', remetente_nome: 'Maria', mensagem: 'Olá, preciso de cotação', data_envio: new Date().toISOString() }]}
            user={{ id: 'u1', full_name: 'Atendente' }}
            mensagemAtendente={msg}
            setMensagemAtendente={setMsg}
            arquivoAnexo={anexo}
            setArquivoAnexo={setAnexo}
            enviarMensagemMutation={{ mutate: () => {}, isPending: false }}
            assumirConversaMutation={{ mutate: () => {}, isPending: false }}
            resolverConversaMutation={{ mutate: () => {}, isPending: false }}
            exibirPainelLateral={false}
            setExibirPainelLateral={() => {}}
            setPainelLateralConteudo={() => {}}
            setExibirTransferir={() => {}}
          />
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
            <App />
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
  const dom = await renderChromeDom({
    bundle: fs.readFileSync(outJs, 'utf8'),
    readyText: 'Olá, preciso de cotação',
    tmpDir,
  });
  assert.match(dom, /Resolução Bot/);
  assert.match(dom, /Conversas \(1\)/);
  assert.match(dom, /Maria Souza/);
  assert.match(dom, /Olá, preciso de cotação/);
});
