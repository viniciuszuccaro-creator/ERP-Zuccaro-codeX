/**
 * Recorte 51 — Label htmlFor restante (varredura).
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

test('nenhum Label+Input/Textarea sem htmlFor (exceto reservados)', () => {
  const re = /<Label(?![^>]*htmlFor)[^>]*>\s*([^<{][^<]{0,50})<\/Label>\s*\n\s*<(Input|Textarea)\b/gm;
  const missing = [];
  for (const file of walkJsx('src')) {
    if (
      file.includes('VisualizadorUniversalEntidadeV24') ||
      file.endsWith('Relatorios.jsx') ||
      file.endsWith('Expedicao.jsx')
    ) continue;
    let src;
    try { src = readFileSync(file, 'utf8'); } catch { continue; }
    if (re.test(src)) missing.push(file);
    re.lastIndex = 0;
  }
  assert.deepEqual(missing, []);
});

test('ContratoForm SelectTrigger ids alinhados ao htmlFor', () => {
  const src = readFileSync('src/components/contratos/ContratoForm.jsx', 'utf8');
  for (const id of ['tipo', 'indice_reajuste', 'forma_pagamento', 'status', 'contrato-id-tecnico']) {
    assert.match(src, new RegExp(`htmlFor="${id}"|id="${id}"`));
    assert.match(src, new RegExp(`id="${id}"`));
  }
});

test('Produção associa as caixas de estoque aos rótulos da mesma instância', () => {
  const src = readFileSync('src/components/producao/ProducaoTabEstoque.jsx', 'utf8');
  const input = src.match(/<input type="checkbox" id=(\{`[^`]+`\})/);
  const label = src.match(/<label htmlFor=(\{`[^`]+`\})/);
  assert.ok(input);
  assert.ok(label);
  assert.equal(input[1], label[1]);
  assert.equal(input[1], '{`${fieldPrefix}-${id}`}');
});
