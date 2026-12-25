import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);

function resolveChromeBinary() {
  return [process.env.CHROME_BIN, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']
    .filter(Boolean)
    .find((c) => fs.existsSync(c)) || null;
}

test('compras/cotacoes calcula comparativo em centavos, formata datas SP e aplica RBAC fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useCotacoesTab from '@/components/compras/cotacoes/useCotacoesTab';
    import CotacaoComparativoDialog, {
      analisarPropostasComparativo,
      formatarDataCotacao,
    } from '@/components/compras/cotacoes/CotacaoComparativoDialog';
    import CotacaoFormDialog from '@/components/compras/cotacoes/CotacaoFormDialog';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const COTACAO = {
      numero_cotacao: 'COT-001',
      data_limite: '2026-12-30',
      fornecedores_convidados: 2,
      propostas_recebidas: 2,
      itens: [{ produto_descricao: 'Barra' }],
      propostas: [
        { fornecedor_id: 'f1', fornecedor_nome: 'Aco A', data_proposta: '2026-12-25', prazo_entrega: 5, forma_pagamento: '30d', valor_total: 1000.1, itens: [] },
        { fornecedor_id: 'f2', fornecedor_nome: 'Aco B', data_proposta: '2026-12-25', prazo_entrega: 7, forma_pagamento: '30d', valor_total: 1200.3, itens: [] },
      ],
    };
    const analise = analisarPropostasComparativo(COTACAO.propostas);

    function Probe() {
      const hook = useCotacoesTab({ cotacoes: [], setCotacoes: () => {} });
      return (
        <div>
          <span data-testid="probe">
            {JSON.stringify({
              economia: analise.economia,
              dataCivil: formatarDataCotacao('2026-12-30'),
              statusCorOk: hook.getStatusColor('Aprovada').includes('green'),
            })}
          </span>
          <div id="sem-perm">
            <CotacaoComparativoDialog comparativoModal={COTACAO} podeGerarOC={false} />
            <CotacaoFormDialog dialogOpen={true} formCotacao={{ itens: [], fornecedores_selecionados: ['f1', 'f2'] }} podeCriar={false} />
          </div>
          <div id="com-perm">
            <CotacaoComparativoDialog comparativoModal={COTACAO} podeGerarOC={true} />
            <CotacaoFormDialog dialogOpen={true} formCotacao={{ itens: [], fornecedores_selecionados: ['f1', 'f2'] }} podeCriar={true} />
          </div>
        </div>
      );
    }

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <Probe />
        </UserProvider>
      </QueryClientProvider>
    );
  `;

  const built = await esbuild.build({
    stdin: { contents: entry, resolveDir: process.cwd(), loader: 'jsx' },
    bundle: true, format: 'esm', jsx: 'automatic', write: false,
    alias: { '@': path.resolve('src') }, define: { 'import.meta.env': '{}' },
  });
  const js = built.outputFiles[0].text;
  const server = http.createServer((req, res) => {
    if (req.url === '/app.js') { res.writeHead(200, { 'Content-Type': 'application/javascript' }); res.end(js); return; }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>');
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(chromeBin,
      ['--headless', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });

    const data = JSON.parse(dom.match(/data-testid="probe">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(data.economia, 200.2);
    assert.equal(data.dataCivil, '30/12/2026');
    assert.equal(data.statusCorOk, true);

    assert.match(dom, /data-testid="cotacao-data-limite"[^>]*>30\/12\/2026</);
    assert.match(dom, /R\$(?:&nbsp;|\s)*200,20/);

    const [, semPerm, comPerm] = dom.split(/<div id="(?:sem-perm|com-perm)">/);
    const dis = /\sdisabled(?:=""|>)/;
    assert.match(semPerm.match(/<button[^>]*btn-gerar-oc-f1[^>]*>/)[0], dis);
    assert.match(semPerm.match(/<button[^>]*btn-submit-cotacao[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<button[^>]*btn-gerar-oc-f1[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<button[^>]*btn-submit-cotacao[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
