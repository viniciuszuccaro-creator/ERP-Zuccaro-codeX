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

test('forma-pagamento, gateway-pagamento e useTabelaPrecoForm renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cadastros-pag-preco-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useFormaPagamentoForm from '@/components/cadastros/forma-pagamento/useFormaPagamentoForm';
    import FormaPagamentoTabGeral from '@/components/cadastros/forma-pagamento/FormaPagamentoTabGeral';
    import FormaPagamentoTabFinanceiro from '@/components/cadastros/forma-pagamento/FormaPagamentoTabFinanceiro';
    import FormaPagamentoTabParcelamento from '@/components/cadastros/forma-pagamento/FormaPagamentoTabParcelamento';
    import FormaPagamentoTabConfig from '@/components/cadastros/forma-pagamento/FormaPagamentoTabConfig';
    import GatewayConfigTab from '@/components/cadastros/gateway-pagamento/GatewayConfigTab';
    import GatewayTaxasTab from '@/components/cadastros/gateway-pagamento/GatewayTaxasTab';
    import useTabelaPrecoForm from '@/components/cadastros/tabela-preco/useTabelaPrecoForm';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    function App() {
      const fp = useFormaPagamentoForm({
        formaPagamento: { id: 'fp1', codigo: 'FP01', descricao: 'Cartão Crédito', tipo: 'Cartão Crédito', permite_parcelamento: true, maximo_parcelas: 3, configuracao_parcelas_cartao: [{ numero_parcela: 1, dias_vencimento: 30, taxa_percentual: 0 }] }
      });
      const [gw, setGw] = useState({ limites_transacao: { valor_minimo: 10 }, taxas_gateway: { taxa_pix_percentual: 0.99 } });
      const tp = useTabelaPrecoForm({ tabela: { nome: 'Tabela Padrão 2026', tipo: 'Padrão' } });

      return (
        <div className="p-4 space-y-6">
          <div id="tp-nome">{tp.formData.nome}</div>
          <FormaPagamentoTabGeral formData={fp.formData} setFormData={fp.setFormData} podeSalvar={true} />
          <FormaPagamentoTabFinanceiro formData={fp.formData} setFormData={fp.setFormData} />
          <FormaPagamentoTabParcelamento
            formData={fp.formData}
            setFormData={fp.setFormData}
            handleMaxParcelasChange={fp.handleMaxParcelasChange}
            atualizarParcelaIndividual={fp.atualizarParcelaIndividual}
            gerarConfiguracaoParcelas={fp.gerarConfiguracaoParcelas}
          />
          <FormaPagamentoTabConfig formData={fp.formData} setFormData={fp.setFormData} bancos={[]} gateways={[]} contextoAtual="empresa" />
          <GatewayConfigTab formData={gw} setFormData={setGw} />
          <GatewayTaxasTab formData={gw} setFormData={setGw} />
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
    assert.match(stdout, /Tabela Padrão 2026/);
    assert.match(stdout, /Permite Parcelamento/);
    assert.match(stdout, /Escopo Multiempresa/);
    assert.match(stdout, /Taxa PIX/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('useFormaPagamentoForm: criacao limpa, Editar->Novo e troca A->B em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cadastros-fp-transicoes-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const ctxMockPath = path.join(tmpDir, 'mockContexto.jsx');
  const permMockPath = path.join(tmpDir, 'mockPerms.jsx');
  const userMockPath = path.join(tmpDir, 'mockUser.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(ctxMockPath, `
    import React, { createContext, useContext, useState } from 'react';
    const Ctx = createContext(null);
    export function MockContextoProvider({ children }) {
      const [empresaId, setEmpresaId] = useState('emp-A');
      return (
        <Ctx.Provider value={{
          contexto: 'empresa',
          empresaAtual: { id: empresaId, group_id: 'grp-1' },
          grupoAtual: { id: 'grp-1' },
          filterInContext: async () => [],
          setEmpresaId,
        }}>
          {children}
        </Ctx.Provider>
      );
    }
    export function useContextoVisual() { return useContext(Ctx); }
  `);
  fs.writeFileSync(permMockPath, `
    export default function usePermissions() {
      return { hasPermission: () => true, isLoading: false };
    }
  `);
  fs.writeFileSync(userMockPath, `
    export function useUser() { return { user: { id: 'u1' } }; }
  `);

  fs.writeFileSync(entryPath, `
    import React, { useEffect, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { MockContextoProvider, useContextoVisual } from '${ctxMockPath}';
    import useFormaPagamentoForm from '@/components/cadastros/forma-pagamento/useFormaPagamentoForm';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    function Harness() {
      const { empresaAtual, setEmpresaId } = useContextoVisual();
      const [editing, setEditing] = useState(null);
      const [log, setLog] = useState([]);
      const fp = useFormaPagamentoForm({ formaPagamento: editing });

      useEffect(() => {
        if (log.length === 0) {
          setLog((prev) => [...prev, { step: 'clean', id: fp.formData.id || null, empresa_id: fp.formData.empresa_id || null }]);
          setEditing({ id: 'fp-1', codigo: 'FP1', descricao: 'Existente', empresa_id: 'emp-A', group_id: 'grp-1' });
        } else if (log.length === 1 && fp.formData.id === 'fp-1') {
          setLog((prev) => [...prev, { step: 'edit', id: fp.formData.id, empresa_id: fp.formData.empresa_id }]);
          setEditing(null);
        } else if (log.length === 2 && !fp.formData.id && fp.formData.codigo === '') {
          setLog((prev) => [...prev, { step: 'edit_to_new', id: fp.formData.id || null, empresa_id: fp.formData.empresa_id || null }]);
          setEmpresaId('emp-B');
        } else if (log.length === 3 && empresaAtual.id === 'emp-B') {
          setTimeout(() => {
            const keys = queryClient.getQueryCache().getAll().map((q) => q.queryKey);
            const bancoKeys = keys.filter((k) => k[0] === 'Banco').map((k) => k[1]);
            const gwKeys = keys.filter((k) => k[0] === 'GatewayPagamento').map((k) => k[1]);
            setLog((prev) => [...prev, { step: 'ctx_switch', bancoKeys, gwKeys }]);
          }, 50);
        }
      }, [fp.formData.id, fp.formData.codigo, fp.formData.empresa_id, empresaAtual.id, log.length]);

      return <pre id="result">{JSON.stringify(log)}</pre>;
    }

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <MockContextoProvider>
          <Harness />
        </MockContextoProvider>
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
    alias: {
      '@/components/lib/useContextoVisual': ctxMockPath,
      '@/components/lib/usePermissions': permMockPath,
      '@/components/lib/UserContext': userMockPath,
      '@': path.join(ROOT, 'src'),
    },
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
    const match = stdout.match(/<pre id="result">(.*?)<\/pre>/s);
    assert.ok(match, 'Resultado deve renderizar');
    const log = JSON.parse(match[1]);
    assert.equal(log[0].step, 'clean');
    assert.equal(log[0].id, null);
    assert.equal(log[0].empresa_id, 'emp-A');
    assert.equal(log[2].step, 'edit_to_new');
    assert.equal(log[2].id, null);
    assert.equal(log[2].empresa_id, 'emp-A');
    assert.equal(log[3].step, 'ctx_switch');
    assert.equal(new Set(log[3].bancoKeys).size, 2);
    assert.equal(new Set(log[3].gwKeys).size, 2);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

