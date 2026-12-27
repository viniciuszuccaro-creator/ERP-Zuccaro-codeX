/**
 * Recorte 55 — inputMode em Inputs type=number.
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

function numberTags(src) {
  const out = [];
  const re = /<(Input|input)\b(?:[^<>{}]|\{[^}]*\})*type="number"(?:[^<>{}]|\{[^}]*\})*>/g;
  let m;
  while ((m = re.exec(src))) out.push(m[0]);
  return out;
}

test('nenhum Input type=number sem inputMode (exceto reservados)', () => {
  const missing = [];
  for (const file of walkJsx('src')) {
    if (
      file.includes('VisualizadorUniversalEntidadeV24') ||
      file.endsWith('Relatorios.jsx') ||
      file.endsWith('Expedicao.jsx')
    ) continue;
    let src;
    try { src = readFileSync(file, 'utf8'); } catch { continue; }
    for (const tag of numberTags(src)) {
      if (!/inputMode=/.test(tag)) missing.push(file);
    }
  }
  assert.deepEqual(missing, []);
});

test('amostras ItemProdução / Produto / Produção Mobile', () => {
  const item = readFileSync('src/components/comercial/ItemProducaoForm.jsx', 'utf8');
  const produto = readFileSync('src/components/cadastros/ProdutoForm.jsx', 'utf8');
  const mobile = readFileSync('src/pages/ProducaoMobile.jsx', 'utf8');
  assert.match(item, /type="number" inputMode="(numeric|decimal)"/);
  assert.match(produto, /type="number" inputMode="(numeric|decimal)"/);
  assert.match(mobile, /type="number" inputMode="(numeric|decimal)"/);
});
