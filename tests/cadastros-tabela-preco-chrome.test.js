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

test('cadastros tabela-preco (hook, CalculoTab e ItensTab) com BRL e RBAC fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useTabelaPrecoForm from '@/components/cadastros/tabela-preco/useTabelaPrecoForm';
    import TabelaPrecoCalculoTab from '@/components/cadastros/TabelaPrecoCalculoTab';
    import TabelaPrecoItensTab from '@/components/cadastros/TabelaPrecoItensTab';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    function HookProbe() {
      const hook = useTabelaPrecoForm({ tabela: { id: 'tp1', nome: 'Tabela Padrao', tipo: 'Padrão' } });
      return (
        <span data-testid="tp-meta">
          {JSON.stringify({
            hasSalvar: typeof hook.handleSalvar === 'function',
            hasRecalcular: typeof hook.handleRecalcularPrecos === 'function',
            nome: hook.formData.nome,
          })}
        </span>
      );
    }

    function App() {
      const itens = [{ produto_id: 'p1', produto_descricao: 'Vergalhao CA50', custo_base: 50, preco: 65, margem_percentual: 30 }];
      return (
        <div>
          <HookProbe />
          <div id="sem-perm">
            <TabelaPrecoCalculoTab
              regraCalculo={{ base: 'custo_medio', tipo: 'markup', valor: 30, aplicar_por_setor: false, markup_por_setor: {} }}
              itensTabela={itens}
              podeEditar={false}
            />
            <TabelaPrecoItensTab
              modoInclusao="lote"
              produtosDisponiveis={[{ id: 'p2', descricao: 'Tela Q196' }]}
              itensTabela={itens}
              podeEditar={false}
            />
          </div>
          <div id="com-perm">
            <TabelaPrecoCalculoTab
              regraCalculo={{ base: 'custo_medio', tipo: 'markup', valor: 30, aplicar_por_setor: false, markup_por_setor: {} }}
              itensTabela={itens}
              podeEditar={true}
            />
          </div>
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
  `;

  const built = await esbuild.build({
    stdin: { contents: entry, resolveDir: process.cwd(), loader: 'jsx' },
    bundle: true,
    write: false,
    format: 'esm',
    alias: { '@': path.resolve(process.cwd(), 'src') },
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' },
  });
  const js = built.outputFiles[0].text;

  const server = http.createServer((req, res) => {
    if (req.url === '/app.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end(js);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>');
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(
      chromeBin,
      ['--headless', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    );

    const meta = JSON.parse(dom.match(/data-testid="tp-meta">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(meta.hasSalvar, true);
    assert.equal(meta.hasRecalcular, true);
    assert.equal(meta.nome, 'Tabela Padrao');

    assert.match(dom, /Vergalhao CA50/);
    assert.match(dom, /R\$(?:&nbsp;|\s)*65,00/);

    const dis = /\sdisabled(?:=""|>)/;
    const [, semPerm, comPerm] = dom.split(/<div id="(?:sem-perm|com-perm)">/);
    assert.match(semPerm.match(/<button[^>]*btn-recalcular-tabela[^>]*>/)[0], dis);
    assert.match(semPerm.match(/<button[^>]*btn-adicionar-lote-tabela[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<button[^>]*btn-recalcular-tabela[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
