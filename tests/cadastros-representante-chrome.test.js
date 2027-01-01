import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import esbuild from 'esbuild';

import { renderChromeDom } from './helpers/adminChrome.js';
const ROOT = process.cwd();

test('cadastros/representante renderiza em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cadastros-repr-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useRepresentanteForm from '@/components/cadastros/representante/useRepresentanteForm';
    import RepresentanteTabDadosGerais from '@/components/cadastros/representante/RepresentanteTabDadosGerais';
    import RepresentanteTabComissao from '@/components/cadastros/representante/RepresentanteTabComissao';
    import RepresentanteTabPagamento from '@/components/cadastros/representante/RepresentanteTabPagamento';
    import RepresentanteTabClientes from '@/components/cadastros/representante/RepresentanteTabClientes';
    import RepresentanteTabPerformance from '@/components/cadastros/representante/RepresentanteTabPerformance';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    function App() {
      const hook = useRepresentanteForm({
        representante: {
          id: 'rep-1',
          nome: 'João Representações',
          tipo_pessoa: 'Pessoa Jurídica',
          tipo_representante: 'Representante Comercial',
          tipo_comissao: 'Percentual',
          percentual_comissao: 5,
          status: 'Ativo',
          forma_pagamento_comissao: 'PIX',
          dados_bancarios: { tipo_pix: 'CNPJ', tipo_conta: 'Corrente' },
          endereco: { cidade: 'São Paulo', estado: 'SP' },
        },
      });
      return (
        <div className="p-4 space-y-6">
          <RepresentanteTabDadosGerais
            formData={hook.formData}
            setFormData={hook.setFormData}
            regioes={[{ id: 'r1', nome_regiao: 'Grande SP', ativo: true }]}
            handleDadosCNPJ={hook.handleDadosCNPJ}
            handleDadosCEP={hook.handleDadosCEP}
          />
          <RepresentanteTabComissao formData={hook.formData} setFormData={hook.setFormData} />
          <RepresentanteTabPagamento formData={hook.formData} setFormData={hook.setFormData} />
          <RepresentanteTabClientes clientesIndicados={[{ id: 'c1', nome: 'Obra Alpha', tipo: 'Pessoa Jurídica', cnpj: '00.000.000/0001-00', status: 'Ativo' }]} />
          <RepresentanteTabPerformance
            clientesIndicados={[{ id: 'c1' }]}
            totais={{ totalVendas: 10000, totalComissao: 500, quantidadePedidos: 2 }}
            formData={hook.formData}
            representante={hook.representante}
          />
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

  const html = await renderChromeDom({
    bundle: fs.readFileSync(outJs, 'utf8'),
    readyText: 'Performance Detalhada',
    tmpDir,
  });
  assert.match(html, /Grande SP/);
  assert.match(html, /Simulação de Comissão/);
  assert.match(html, /Forma de Pagamento Preferencial/);
  assert.match(html, /Obra Alpha/);
  assert.match(html, /Performance Detalhada/);
});
