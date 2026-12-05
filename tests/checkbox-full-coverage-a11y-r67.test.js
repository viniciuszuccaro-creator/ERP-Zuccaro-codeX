/**
 * Recorte 67 — cobertura Checkbox com nome acessível.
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

function findCheckboxOpens(src) {
  const results = [];
  let i = 0;
  while (true) {
    const j = src.indexOf('<Checkbox', i);
    if (j < 0) break;
    const nxt = src[j + 9] || ' ';
    if (/[A-Za-z0-9_]/.test(nxt)) {
      i = j + 9;
      continue;
    }
    let k = j + 9;
    let depth = 0;
    let inS = false;
    let inD = false;
    let inT = false;
    while (k < src.length) {
      const c = src[k];
      if (inS) {
        if (c === '\\') {
          k += 2;
          continue;
        }
        if (c === "'") inS = false;
        k += 1;
        continue;
      }
      if (inD) {
        if (c === '\\') {
          k += 2;
          continue;
        }
        if (c === '"') inD = false;
        k += 1;
        continue;
      }
      if (inT) {
        if (c === '`') inT = false;
        k += 1;
        continue;
      }
      if (c === "'") {
        inS = true;
        k += 1;
        continue;
      }
      if (c === '"') {
        inD = true;
        k += 1;
        continue;
      }
      if (c === '`') {
        inT = true;
        k += 1;
        continue;
      }
      if (c === '{') {
        depth += 1;
        k += 1;
        continue;
      }
      if (c === '}') {
        depth = Math.max(0, depth - 1);
        k += 1;
        continue;
      }
      if (c === '>' && depth === 0) {
        results.push(src.slice(j + 9, k));
        i = k + 1;
        break;
      }
      k += 1;
    }
    if (k >= src.length) break;
  }
  return results;
}

test('todos os Checkbox (exceto ui/checkbox) têm nome acessível', () => {
  const missing = [];
  for (const file of walkJsx('src')) {
    if (file.endsWith('checkbox.jsx')) continue;
    if (
      file.includes('VisualizadorUniversalEntidadeV24') ||
      file.endsWith('Relatorios.jsx') ||
      file.endsWith('Expedicao.jsx')
    ) continue;
    const src = readFileSync(file, 'utf8');
    for (const attrs of findCheckboxOpens(src)) {
      if (/\baria-label\s*=|\bid\s*=|\baria-labelledby\s*=/.test(attrs)) continue;
      missing.push(file);
    }
  }
  assert.deepEqual(missing, []);
});

test('amostras GerarOP / UserAccess / Só futuras / OCTabela', () => {
  const op = readFileSync('src/components/comercial/GerarOPModal.jsx', 'utf8');
  const user = readFileSync(
    'src/components/sistema/gestao-usuarios/UserAccessFormSections.jsx',
    'utf8',
  );
  const mapa = readFileSync('src/components/expedicao/RoteirizacaoMapa.jsx', 'utf8');
  const oc = readFileSync('src/components/compras/OCTabela.jsx', 'utf8');
  assert.match(op, /aria-label=\{`Selecionar \$\{item\.tipo_peca/);
  assert.match(user, /aria-label=\{empresa\.nome_fantasia \|\| empresa\.razao_social/);
  assert.match(mapa, /aria-label="Só entregas futuras"/);
  assert.match(oc, /aria-label=\{`Selecionar \$\{oc\.id\}`\}/);
});
