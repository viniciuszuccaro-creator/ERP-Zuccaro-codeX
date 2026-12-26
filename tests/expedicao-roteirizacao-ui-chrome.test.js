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

test('roteirizacao-mapa UI filtra escopo, formata km/tempo e aplica RBAC fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import EntregasDisponiveisList from '@/components/expedicao/roteirizacao-mapa/EntregasDisponiveisList';
    import RotaOtimizadaResult, { formatarDistanciaKm, formatarDuracaoMin } from '@/components/expedicao/roteirizacao-mapa/RotaOtimizadaResult';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const ENTREGAS = [
      { id: 'e1', group_id: 'g1', empresa_id: 'A', cliente_nome: 'Obra Alpha', endereco_entrega_completo: { logradouro: 'Rua 1', numero: '10', cidade: 'SP' } },
      { id: 'e2', group_id: 'g1', empresa_id: 'B', cliente_nome: 'Obra Cross', endereco_entrega_completo: { logradouro: 'Rua 2', numero: '20', cidade: 'RJ' } },
    ];
    const ROTA = {
      algoritmo: 'Mais Próximo',
      distancia_total_km: 42.5,
      tempo_estimado_minutos: 95,
      pontos: [{ id: 'e1', sequencia: 1, cliente_nome: 'Obra Alpha', distancia_anterior_km: 12.3 }],
    };
    const meta = JSON.stringify({
      kmBad: formatarDistanciaKm(-5),
      minOk: formatarDuracaoMin(95),
    });

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <span data-testid="meta">{meta}</span>
          <EntregasDisponiveisList entregasPendentes={ENTREGAS} entregasSelecionadas={[ENTREGAS[0]]} rotaOtimizada={ROTA} groupId="g1" empresaId="A" />
          <div id="sem-perm">
            <RotaOtimizadaResult rotaOtimizada={ROTA} motoristaSelecionado="m1" veiculoSelecionado="v1" podeGerarRomaneio={false} />
          </div>
          <div id="com-perm">
            <RotaOtimizadaResult rotaOtimizada={ROTA} motoristaSelecionado="m1" veiculoSelecionado="v1" podeGerarRomaneio={true} />
          </div>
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

    const meta = JSON.parse(dom.match(/data-testid="meta">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(meta.kmBad, '—');
    assert.equal(meta.minOk, '1h 35min');

    assert.match(dom, /data-testid="entregas-disponiveis-count"[^>]*>1</);
    assert.match(dom, /entrega-item-e1/);
    assert.doesNotMatch(dom, /entrega-item-e2/);
    assert.match(dom, /42,5 km/);

    const [, semPerm, comPerm] = dom.split(/<div id="(?:sem-perm|com-perm)">/);
    const dis = /\sdisabled(?:=""|>)/;
    assert.match(semPerm.match(/<button[^>]*btn-gerar-romaneio[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<button[^>]*btn-gerar-romaneio[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
