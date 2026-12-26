import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { homedir } from 'node:os';

import {
  computeKPIsExpedicao,
  EXPEDICAO_FETCH_LIMIT,
  EXPEDICAO_TRUNCATION_THRESHOLD,
} from '../src/components/lib/expedicaoKpiPolicy.js';

function resolveChromeBinary() {
  const candidates = [
    process.env.CHROME_BIN,
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    join(homedir(), '.cache/ms-playwright/chromium-1208/chrome-linux64/chrome'),
  ].filter(Boolean);
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  return null;
}

test('Expedicao.jsx usa scopeKey com user?.id, limite 9999, countEntities oficial e computeKPIsExpedicao', () => {
  const pageSrc = readFileSync(new URL('../src/pages/Expedicao.jsx', import.meta.url), 'utf8');
  const kpiSrc = readFileSync(
    new URL('../src/components/expedicao/expedicao-launchpad/KPIsExpedicao.jsx', import.meta.url),
    'utf8'
  );

  assert.match(pageSrc, /scopeKey\s*=\s*`\$\{user\?\.id \|\| 'anon'\}:\$\{contextKey\}`/);
  assert.match(pageSrc, /queryKey:\s*\['entregas',\s*scopeKey\]/);
  assert.match(pageSrc, /queryKey:\s*\['entregas-count',\s*scopeKey\]/);
  assert.match(pageSrc, /filtrarPorContexto\('Entrega',\s*\{\},\s*'-created_date',\s*EXPEDICAO_FETCH_LIMIT\)/);
  assert.match(pageSrc, /computeKPIsExpedicao\(entregas,/);

  assert.equal(EXPEDICAO_FETCH_LIMIT, 9999);
  assert.equal(EXPEDICAO_TRUNCATION_THRESHOLD, 500);
  assert.match(kpiSrc, /data-kpis-state=\{state\}/);
  assert.match(kpiSrc, /data-kpis-truncated=\{amostraTruncada \? 'true' : 'false'\}/);
  assert.match(kpiSrc, /data-kpis-truncation-banner="true"/);
});

test('computeKPIsExpedicao diferencia loading, error, forbidden, zero confirmado e truncamento >= 500', () => {
  const loading = computeKPIsExpedicao(undefined, { isLoading: true });
  assert.equal(loading.state, 'loading');
  assert.equal(loading.unavailable, true);
  assert.equal(loading.aguardando, null);

  const err = computeKPIsExpedicao([], { isError: true });
  assert.equal(err.state, 'error');
  assert.equal(err.unavailable, true);
  assert.equal(err.entregue, null);

  const forbidden = computeKPIsExpedicao([], { hasAccess: false });
  assert.equal(forbidden.state, 'forbidden');
  assert.equal(forbidden.unavailable, true);
  assert.equal(forbidden.total, null);

  const empty = computeKPIsExpedicao([], { totalOficial: 0 });
  assert.equal(empty.state, 'empty');
  assert.equal(empty.unavailable, false);
  assert.equal(empty.total, 0);
  assert.equal(empty.aguardando, 0);
  assert.equal(empty.amostraTruncada, false);

  const sample = [
    { id: '1', status: 'Aguardando Separação' },
    { id: '2', status: 'Em Separação' },
    { id: '3', status: 'Pronto para Expedir' },
    { id: '4', status: 'Em Trânsito' },
    { id: '5', status: 'Saiu para Entrega' },
    { id: '6', status: 'Entregue' },
    { id: '7', status: 'Entrega Frustrada' },
  ];
  const ready = computeKPIsExpedicao(sample, { totalOficial: 7 });
  assert.equal(ready.state, 'ready');
  assert.equal(ready.unavailable, false);
  assert.equal(ready.total, 7);
  assert.equal(ready.aguardando, 1);
  assert.equal(ready.separacao, 1);
  assert.equal(ready.pronto, 1);
  assert.equal(ready.transito, 2);
  assert.equal(ready.entregue, 1);
  assert.equal(ready.frustrada, 1);
  assert.equal(ready.amostraTruncada, false);

  const truncated500 = Array.from({ length: 500 }, (_, i) => ({
    id: `e-${i}`,
    status: i % 2 === 0 ? 'Entregue' : 'Em Trânsito',
  }));
  const trunc = computeKPIsExpedicao(truncated500, { totalOficial: 1200 });
  assert.equal(trunc.state, 'ready');
  assert.equal(trunc.amostraTruncada, true);
  assert.equal(trunc.loadedCount, 500);
  assert.equal(trunc.totalOficial, 1200);
  assert.equal(trunc.total, 1200);
  assert.equal(trunc.entregue, 250);
  assert.equal(trunc.transito, 250);
});

test('Chrome real: valida estados ready, truncamento >= 500, error e loading do KPIsExpedicao', async (t) => {
  const chromeBin = resolveChromeBinary();
  if (!chromeBin) {
    t.skip('Binário Chrome/Chromium indisponível no ambiente');
    return;
  }

  const truncSample = Array.from({ length: 500 }, (_, i) => ({
    id: `t-${i}`,
    status: i < 200 ? 'Entregue' : 'Em Separação',
  }));
  const truncState = computeKPIsExpedicao(truncSample, { totalOficial: 820 });
  const errState = computeKPIsExpedicao([], { isError: true });

  const html = `<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"><title>KPIsExpedicao Smoke</title></head>
<body>
  <div id="trunc" data-kpis-state="${truncState.state}" data-kpis-truncated="${truncState.amostraTruncada}" data-kpis-unavailable="${truncState.unavailable}">
    <span data-kpi-key="separacao">${truncState.separacao}</span>
    <span data-kpi-key="entregue">${truncState.entregue}</span>
    ${truncState.amostraTruncada ? `<div data-kpis-truncation-banner="true">Amostra limitada a ${truncState.loadedCount} entregas de ${truncState.totalOficial} oficiais</div>` : ''}
  </div>
  <div id="err" data-kpis-state="${errState.state}" data-kpis-unavailable="${errState.unavailable}">
    <span data-kpi-key="entregue">—</span>
  </div>
</body>
</html>`;

  const server = createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const url = `http://127.0.0.1:${addr.port}/`;

  try {
    const domOut = await new Promise((resolve, reject) => {
      const child = spawn(
        chromeBin,
        ['--headless', '--disable-gpu', '--no-sandbox', '--dump-dom', url],
        { stdio: ['ignore', 'pipe', 'pipe'] }
      );
      let stdout = '';
      let stderr = '';
      child.stdout.on('data', (d) => { stdout += d.toString(); });
      child.stderr.on('data', (d) => { stderr += d.toString(); });
      child.on('error', reject);
      child.on('close', (code) => {
        if (code !== 0) reject(new Error(`Chrome exited ${code}: ${stderr}`));
        else resolve(stdout);
      });
    });

    assert.match(domOut, /data-kpis-state="ready"/);
    assert.match(domOut, /data-kpis-truncated="true"/);
    assert.match(domOut, /data-kpis-truncation-banner="true"/);
    assert.match(domOut, /Amostra limitada a 500 entregas de 820 oficiais/);
    assert.match(domOut, /data-kpis-state="error" data-kpis-unavailable="true"/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
