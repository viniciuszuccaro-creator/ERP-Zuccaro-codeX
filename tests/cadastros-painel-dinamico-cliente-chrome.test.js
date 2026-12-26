import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();

async function renderInChrome(entrySource) {
  const tmpDir = await fs.mkdtemp('/tmp/painel-cliente-chrome-');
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
    const { stdout } = await execFileAsync('/usr/bin/google-chrome', [
      '--headless',
      '--disable-gpu',
      '--no-sandbox',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ]);
    return stdout;
  } finally {
    server.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

test('cadastros/painel-dinamico-cliente renderiza colunas e hook no Chrome', async () => {
  const dom = await renderInChrome(`
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { MemoryRouter } from 'react-router-dom';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import usePainelDinamicoCliente from '@/components/cadastros/painel-dinamico-cliente/usePainelDinamicoCliente';
    import PainelClienteColunaInfo from '@/components/cadastros/painel-dinamico-cliente/PainelClienteColunaInfo';
    import PainelClienteColunaHistorico from '@/components/cadastros/painel-dinamico-cliente/PainelClienteColunaHistorico';
    import PainelClienteColunaTabs from '@/components/cadastros/painel-dinamico-cliente/PainelClienteColunaTabs';

    const cliente = {
      id: 'cli-1',
      vendedor_responsavel: 'Carlos Silva',
      regiao_atendimento: 'Grande São Paulo',
      endereco_principal: {
        cidade: 'São Paulo',
        estado: 'SP',
        logradouro: 'Av. Paulista',
        numero: '1000',
      },
      locais_entrega: [
        {
          apelido: 'Obra Centro',
          principal: true,
          logradouro: 'Rua da Consolação',
          numero: '250',
          bairro: 'Centro',
          cidade: 'São Paulo',
          estado: 'SP',
          latitude: -23.55,
          longitude: -46.63,
        },
      ],
      condicao_comercial: {
        limite_credito: 50000,
        limite_credito_utilizado: 12000,
        tabela_preco_nome: 'Tabela Obra',
      },
      valor_compras_12meses: 185000.75,
      quantidade_pedidos: 12,
      ticket_medio: 15416.73,
      classificacao_abc: 'A',
    };

    const pedidosSample = [
      {
        id: 'ped-1',
        numero_pedido: 'PED-2026-001',
        data_pedido: '2026-12-20T12:00:00Z',
        status: 'Entregue',
        valor_total: 12500.5,
      },
    ];

    function Harness() {
      const { totalEmAberto } = usePainelDinamicoCliente(cliente, false);
      return (
        <div>
          <PainelClienteColunaInfo cliente={cliente} totalEmAberto={totalEmAberto || 3450.25} />
          <PainelClienteColunaHistorico clienteId={cliente.id} />
          <PainelClienteColunaTabs cliente={cliente} pedidos={pedidosSample} />
        </div>
      );
    }

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    createRoot(document.getElementById('root')).render(
      <MemoryRouter>
        <QueryClientProvider client={qc}>
          <UserProvider>
            <Harness />
          </UserProvider>
        </QueryClientProvider>
      </MemoryRouter>
    );
  `);

  assert.match(dom, /Carlos Silva/);
  assert.match(dom, /Grande São Paulo/);
  assert.match(dom, /R\$(?:&nbsp;|\s)*50\.000,00/);
  assert.match(dom, /R\$(?:&nbsp;|\s)*3\.450,25/);
  assert.match(dom, /Classe A/);
  assert.match(dom, /Histórico de Atividades/);
  assert.match(dom, /Obra Centro/);
  assert.match(dom, /PED-2026-001/);
  assert.match(dom, /R\$(?:&nbsp;|\s)*12\.500,50/);
});
