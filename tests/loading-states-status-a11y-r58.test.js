/**
 * Recorte 58 — loading states com role=status + aria-busy.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

function walkJsx(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (name === 'node_modules') continue;
      walkJsx(p, acc);
    } else if (name.endsWith('.jsx')) acc.push(p);
  }
  return acc;
}

const LOADING_TAG =
  /<(p|div|span)(\s[^>]*?)?>\s*((?:Carregando|Loading|Aguarde)[^<{]{0,80})<\/\1>/gi;

test('mensagens Carregando/Loading/Aguarde em p/div/span têm role=status (exceto reservados)', () => {
  const missing = [];
  for (const file of walkJsx('src')) {
    if (
      file.includes('VisualizadorUniversalEntidadeV24') ||
      file.endsWith('Relatorios.jsx') ||
      file.endsWith('Expedicao.jsx')
    ) continue;
    let src;
    try { src = readFileSync(file, 'utf8'); } catch { continue; }
    LOADING_TAG.lastIndex = 0;
    let m;
    while ((m = LOADING_TAG.exec(src))) {
      const attrs = m[2] || '';
      if (/role=|aria-busy=|aria-live=/.test(attrs)) continue;
      const pre = src.slice(Math.max(0, m.index - 180), m.index);
      if (pre.includes('role="status"')) continue;
      missing.push(`${file} :: ${m[0].slice(0, 90)}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('amostras Portal / AppLayout / CentralCliente360', () => {
  const portal = readFileSync('src/components/portal/PedidosCliente.jsx', 'utf8');
  const shell = readFileSync('src/components/layout/AppLayoutShell.jsx', 'utf8');
  const c360 = readFileSync('src/components/comercial/CentralCliente360Panel.jsx', 'utf8');
  assert.match(
    portal,
    /<div className="p-6" role="status" aria-live="polite" aria-busy="true">Carregando pedidos\.\.\.<\/div>/,
  );
  assert.match(shell, /role="status" aria-live="polite" aria-busy="true">Carregando/);
  assert.match(c360, /aria-busy="true">Carregando Central 360/);
});
