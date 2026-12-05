/**
 * Recorte 56 — Inputs type=date com aria-label ou id.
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

function dateTags(src) {
  const out = [];
  const re = /<(Input|input)\b(?:[^<>{}]|\{[^}]*\})*type="date"(?:[^<>{}]|\{[^}]*\})*>/g;
  let m;
  while ((m = re.exec(src))) out.push(m[0]);
  return out;
}

test('nenhum Input type=date sem aria-label ou id (exceto reservados)', () => {
  const missing = [];
  for (const file of walkJsx('src')) {
    if (
      file.includes('VisualizadorUniversalEntidadeV24') ||
      file.endsWith('Relatorios.jsx') ||
      file.endsWith('Expedicao.jsx')
    ) continue;
    let src;
    try { src = readFileSync(file, 'utf8'); } catch { continue; }
    for (const tag of dateTags(src)) {
      if (!/aria-label=/.test(tag) && !/\bid=/.test(tag)) missing.push(file);
    }
  }
  assert.deepEqual(missing, []);
});

test('amostras Extrato / Pedido / Relatório logístico', () => {
  const extrato = readFileSync('src/components/financeiro/caixa-central/ExtratoBancarioResumo.jsx', 'utf8');
  const pedido = readFileSync('src/components/comercial/PedidoCanonicoPanel.jsx', 'utf8');
  const rel = readFileSync('src/components/expedicao/financeiro/RelatorioFinanceiroLogistica.jsx', 'utf8');
  assert.match(extrato, /type="date" aria-label="Data início"/);
  assert.match(extrato, /type="date" aria-label="Data fim"/);
  assert.match(pedido, /type="date" aria-label="Data de entrega solicitada"/);
  assert.match(rel, /aria-label="Data início do relatório logístico"/);
});
