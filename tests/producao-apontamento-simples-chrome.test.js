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

test('producao/apontamento-simples calcula custos em centavos, formata SP e aplica RBAC fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useApontamentoSimples, {
      calcularPercentualConclusaoOP,
      calcularCustosApontamento,
    } from '@/components/producao/apontamento-simples/useApontamentoSimples';
    import ApontamentoHistorico, { formatarDataHoraSP } from '@/components/producao/apontamento-simples/ApontamentoHistorico';
    import ApontamentoSimplesForm from '@/components/producao/apontamento-simples/ApontamentoSimplesForm';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const pct = calcularPercentualConclusaoOP([{ apontado: true }, { apontado: false }]);
    const custos = calcularCustosApontamento({ material: 100, mao_obra: 50, overhead: 10 }, 10, 30);
    const spHora = formatarDataHoraSP('2026-12-25T15:00:00Z');

    function Probe() {
      const hook = useApontamentoSimples('op-1', { id: 'op-1', status: 'Em Corte', itens_producao: [] }, () => {});
      return (
        <div>
          <span data-testid="probe">
            {JSON.stringify({
              pct,
              custos,
              spHora,
              podeApontarTipo: typeof hook.podeApontar,
            })}
          </span>
          <ApontamentoHistorico apontamentos={[{ id: 'a1', item_elemento: 'P1', setor: 'Em Corte', data_hora: '2026-12-25T15:00:00Z', quantidade_produzida: 5, peso_produzido_kg: 12.5 }]} />
          <div id="sem-perm"><ApontamentoSimplesForm form={{}} itensDisponiveis={[]} podeApontar={false} /></div>
          <div id="com-perm"><ApontamentoSimplesForm form={{}} itensDisponiveis={[]} podeApontar={true} /></div>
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
    assert.equal(data.pct, 50);
    assert.equal(data.custos.material, 185);
    assert.equal(data.custos.mao_obra, 75);
    assert.equal(data.custos.total, 270);
    assert.match(data.spHora, /25\/12\/2026/);
    assert.equal(data.podeApontarTipo, 'boolean');

    assert.match(dom, /12,50 kg/);
    const [, semPerm, comPerm] = dom.split(/<div id="(?:sem-perm|com-perm)">/);
    const dis = /\sdisabled(?:=""|>)/;
    assert.match(semPerm.match(/<button[^>]*btn-registrar-apontamento[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<button[^>]*btn-registrar-apontamento[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
