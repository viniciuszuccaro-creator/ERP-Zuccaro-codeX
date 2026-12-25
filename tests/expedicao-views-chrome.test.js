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

test('expedicao views, config, roteirizacao-mapa e separacao-ia renderizam no Chrome real', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'expedicao-views-chrome-'));
  const entryFile = path.join(tmpDir, 'entry.jsx');
  const bundleFile = path.join(tmpDir, 'bundle.js');

  await fs.writeFile(
    entryFile,
    `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import EntregaEnderecoContato from '@/components/expedicao/EntregaEnderecoContato';
    import EntregaTransporte from '@/components/expedicao/EntregaTransporte';
    import ExpedicaoIAPanel from '@/components/expedicao/ExpedicaoIAPanel';
    import useComprovanteDigital from '@/components/expedicao/useComprovanteDigital';
    import useEntregaForm from '@/components/expedicao/useEntregaForm';
    import TabEmailEGeral from '@/components/expedicao/configuracao-expedicao/TabEmailEGeral';
    import TabTransportadora from '@/components/expedicao/configuracao-expedicao/TabTransportadora';
    import TabWhatsApp from '@/components/expedicao/configuracao-expedicao/TabWhatsApp';
    import { useConfigExpedicao } from '@/components/expedicao/configuracao-expedicao/useConfigExpedicao';
    import EntregasDisponiveisList from '@/components/expedicao/roteirizacao-mapa/EntregasDisponiveisList';
    import RotaOtimizadaResult from '@/components/expedicao/roteirizacao-mapa/RotaOtimizadaResult';
    import useRoteirizacaoMapa from '@/components/expedicao/roteirizacao-mapa/useRoteirizacaoMapa';
    import SeparacaoItensList from '@/components/expedicao/separacao-ia/SeparacaoItensList';
    import SeparacaoKPIs from '@/components/expedicao/separacao-ia/SeparacaoKPIs';
    import useSeparacaoConferenciaIA from '@/components/expedicao/separacao-ia/useSeparacaoConferenciaIA';

    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() {
        if (this.state.error) return <pre data-error="true">{String(this.state.error.stack || this.state.error)}</pre>;
        return this.props.children;
      }
    }

    function Harness() {
      const [formData, setFormData] = useState({
        endereco_entrega_completo: { cep: '01001-000', logradouro: 'Praça da Sé', numero: '100', bairro: 'Sé', cidade: 'São Paulo', estado: 'SP', complemento: '' },
        contato_entrega: { nome: 'Marcos', whatsapp: '11999999999', instrucoes_especiais: '' },
        salvar_endereco_no_cliente: false,
        salvar_contato_no_cliente: false,
        tipo_frete: 'CIF',
        volumes: 2,
        peso_total_kg: 150,
        valor_frete: 120,
      });

      const compHook = useComprovanteDigital({ entrega: { id: 'e1', group_id: 'g1', empresa_id: 'emp1' }, readOnly: true });
      const formHook = useEntregaForm({ formData, setFormData, onCancel: () => {}, isEditing: false });
      const cfgHook = useConfigExpedicao({ empresaId: 'emp1' });
      const entregasMock = [{ id: 'e1', cliente_nome: 'Obra Paulista', status: 'Aguardando Separação', endereco_entrega_completo: { logradouro: 'Av Paulista', numero: '500', cidade: 'São Paulo' } }];
      const rotaHook = useRoteirizacaoMapa(entregasMock, []);
      const sepHook = useSeparacaoConferenciaIA('ped-1');

      return (
        <div
          id="expedicao-root"
          data-hooks={String(typeof compHook.salvar === 'function' && typeof formHook.handleSubmitForm === 'function' && typeof sepHook.formatarTempo === 'function')}
        >
          <ExpedicaoIAPanel entregas={entregasMock} />
          <EntregaEnderecoContato formData={formData} setFormData={setFormData} buscarDadosGoogleMaps={formHook.buscarDadosGoogleMaps} />
          <EntregaTransporte formData={formData} setFormData={setFormData} />
          <TabTransportadora config={cfgHook.configTransportadora} setConfig={cfgHook.setConfigTransportadora} />
          <TabWhatsApp config={cfgHook.configWhatsApp} setConfig={cfgHook.setConfigWhatsApp} />
          <TabEmailEGeral configEmail={cfgHook.configEmail} setConfigEmail={cfgHook.setConfigEmail} />
          <EntregasDisponiveisList
            entregasPendentes={rotaHook.entregasPendentes}
            entregasSelecionadas={rotaHook.entregasSelecionadas}
            rotaOtimizada={rotaHook.rotaOtimizada}
            onSelecionar={rotaHook.handleSelecionarEntrega}
          />
          <RotaOtimizadaResult
            rotaOtimizada={{ algoritmo: 'Nearest Neighbor', distancia_total_km: 12.4, tempo_estimado_minutos: 45, pontos: [{ id: 'e1', sequencia: 1, cliente_nome: 'Obra Paulista', distancia_anterior_km: 4.2, endereco_entrega_completo: { cidade: 'São Paulo' } }] }}
            motoristaSelecionado="m1"
            veiculoSelecionado="v1"
            onGerarRomaneio={() => {}}
          />
          <SeparacaoKPIs desempenho={{ itensPorHora: 24, acuracia: 100 }} divergenciasCount={0} />
          <SeparacaoItensList itensSeparados={[{ descricao: 'Vergalhão 10mm', quantidade_separada: 10, quantidade_pedida: 10, peso_conferido: 80 }]} divergencias={[]} />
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
    assert.match(dom, /IA Expedição/);
    assert.match(dom, /Endereço de Entrega/);
    assert.match(dom, /Integração com Transportadoras/);
    assert.match(dom, /Entregas Disponíveis/);
    assert.match(dom, /Rota Otimizada!/);
    assert.match(dom, /Itens Separados/);
    assert.match(dom, /data-hooks="true"/);
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
