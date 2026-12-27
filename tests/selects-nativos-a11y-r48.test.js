/**
 * Recorte 48 — selects nativos restantes com aria-label.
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

function openingTagAttrs(src, start) {
  let i = start + 1;
  let depth = 0;
  let inS = null;
  while (i < src.length) {
    const ch = src[i];
    if (inS) {
      if (ch === inS && src[i - 1] !== '\\') inS = null;
    } else if (ch === '"' || ch === "'") inS = ch;
    else if (ch === '{') depth += 1;
    else if (ch === '}') depth = Math.max(0, depth - 1);
    else if (ch === '>' && depth === 0) return src.slice(start + 1, i);
    i += 1;
  }
  return null;
}

test('nenhum <select> nativo sem aria-label/htmlFor (exceto reservados)', () => {
  const missing = [];
  for (const file of walkJsx('src')) {
    if (
      file.includes('VisualizadorUniversalEntidadeV24') ||
      file.endsWith('Relatorios.jsx') ||
      file.endsWith('Expedicao.jsx')
    ) continue;
    let src;
    try {
      src = readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    let idx = 0;
    while (true) {
      const m = src.slice(idx).search(/<select[\s>]/);
      if (m < 0) break;
      const at = idx + m;
      const attrs = openingTagAttrs(src, at);
      idx = at + 7;
      if (!attrs) continue;
      if (attrs.includes('aria-label') || attrs.includes('aria-labelledby')) continue;
      const idMatch = attrs.match(/\bid=["']([^"']+)["']/);
      if (idMatch && src.includes(`htmlFor="${idMatch[1]}"`)) continue;
      missing.push(file);
    }
  }
  assert.deepEqual(missing, []);
});

test('amostras Financeiro / Chatbot / Expedição / Sistema', () => {
  assert.match(readFileSync('src/components/financeiro/IADetectorAnomalias.jsx', 'utf8'), /aria-label="Período do detector de anomalias"/);
  assert.match(readFileSync('src/components/financeiro/ConciliacaoBancariaTab.jsx', 'utf8'), /aria-label="Conta bancária para conciliação"/);
  assert.match(readFileSync('src/components/chatbot/RoteamentoInteligente.jsx', 'utf8'), /aria-label="Tipo de roteamento inteligente"/);
  assert.match(readFileSync('src/components/expedicao/RomaneioForm.jsx', 'utf8'), /aria-label="Motorista do romaneio"/);
  assert.match(readFileSync('src/components/sistema/DashboardPerformance.jsx', 'utf8'), /aria-label="Período do dashboard de performance"/);
  assert.match(readFileSync('src/components/sistema/DashboardPerformance.jsx', 'utf8'), /aria-label="Filtrar performance por módulo"/);
  assert.match(readFileSync('src/components/ui/erp/DataTable.jsx', 'utf8'), /aria-label="Registros por página da tabela"/);
});
