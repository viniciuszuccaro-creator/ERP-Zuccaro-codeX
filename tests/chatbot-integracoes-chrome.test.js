import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();

async function renderInChrome(entrySource) {
  const tmpDir = await fs.mkdtemp('/tmp/chatbot-integracoes-chrome-');
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outPath = path.join(tmpDir, 'bundle.js');
  await fs.writeFile(entryPath, entrySource, 'utf8');

  await esbuild.build({
    entryPoints: [entryPath],
    bundle: true,
    outfile: outPath,
    format: 'iife',
    loader: { '.js': 'jsx', '.jsx': 'jsx' },
    nodePaths: [path.join(ROOT, 'node_modules')],
    alias: { '@': path.join(ROOT, 'src') },
    define: {
      'process.env.NODE_ENV': '"production"',
      'import.meta.env': '{}',
    },
  });

  const bundle = await fs.readFile(outPath, 'utf8');
  const html = '<!doctype html><html><head><meta charset="utf-8"/></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>';

  const server = http.createServer((req, res) => {
    if (req.url === '/bundle.js') {
      res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
      res.end(bundle);
      return;
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(html);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const { stdout } = await execFileAsync(
      '/usr/bin/google-chrome',
      [
        '--headless',
        '--no-sandbox',
        '--disable-gpu',
        '--virtual-time-budget=3000',
        '--dump-dom',
        `http://127.0.0.1:${port}/`,
      ],
      { maxBuffer: 10 * 1024 * 1024 }
    );
    return stdout;
  } finally {
    server.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

test('chatbot canal-config e status-integracoes renderizam no Chrome real', async () => {
  const dom = await renderInChrome(`
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { WindowProvider } from '@/components/lib/WindowManager';
    import { MessageCircle } from 'lucide-react';
    import CanalTabBasico from '@/components/chatbot/canal-config/CanalTabBasico';
    import CanalTabHorarios from '@/components/chatbot/canal-config/CanalTabHorarios';
    import CanalTabIA from '@/components/chatbot/canal-config/CanalTabIA';
    import CanalTabSLA from '@/components/chatbot/canal-config/CanalTabSLA';
    import IntegracaoCard from '@/components/integracoes/status-integracoes/IntegracaoCard';
    import IntegracaoInstrucoes from '@/components/integracoes/status-integracoes/IntegracaoInstrucoes';

    const integracao = {
      id: 'whatsapp',
      titulo: 'WhatsApp Business',
      descricao: 'Atendimento omnicanal integrado',
      icon: MessageCircle,
      status: { configurado: true, conectado: true },
      provedor_atual: 'Evolution API',
      provedores: ['Evolution API', 'Meta Cloud'],
      onVerificar: () => {},
      verificando: false,
    };

    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() {
        if (this.state.error) return <pre data-error="true">{String(this.state.error.stack || this.state.error)}</pre>;
        return this.props.children;
      }
    }

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    createRoot(document.getElementById('root')).render(
      <ErrorBoundary>
        <QueryClientProvider client={qc}>
          <UserProvider>
            <WindowProvider>
              <div>
                <CanalTabBasico canalSelecionado="WhatsApp" configAtual={{ id: 'c1', ativo: true }} onSave={() => {}} isSaving={false} />
                <CanalTabHorarios config={{ id: 'c1' }} onSave={() => {}} isSaving={false} />
                <CanalTabIA config={{ id: 'c1' }} onSave={() => {}} isSaving={false} />
                <CanalTabSLA config={{ id: 'c1' }} onSave={() => {}} isSaving={false} />
                <IntegracaoCard integracao={integracao} empresaId="emp-1" groupId="grp-1" />
                <IntegracaoInstrucoes />
              </div>
            </WindowProvider>
          </UserProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    );
  `);

  assert.doesNotMatch(dom, /data-error="true"/);
  assert.match(dom, /Configurar WhatsApp/);
  assert.match(dom, /Horários de Atendimento/);
  assert.match(dom, /Configuração da IA/);
  assert.match(dom, /Configuração de SLA/);
  assert.match(dom, /WhatsApp Business/);
  assert.match(dom, /Como Configurar as Integrações/);
});
