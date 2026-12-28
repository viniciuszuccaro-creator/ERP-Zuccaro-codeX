/**
 * Recorte 60 — Switch com aria-label a partir do Label vizinho.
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

function findSwitchOpens(src) {
  const results = [];
  let i = 0;
  while (true) {
    const j = src.indexOf('<Switch', i);
    if (j < 0) break;
    const nxt = src[j + 7] || ' ';
    if (/[A-Za-z0-9_]/.test(nxt)) {
      i = j + 7;
      continue;
    }
    let k = j + 7;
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
        results.push(src.slice(j + 7, k));
        i = k + 1;
        break;
      }
      k += 1;
    }
    if (k >= src.length) break;
  }
  return results;
}

test('Label estático imediatamente antes de Switch implica aria-label/id no Switch', () => {
  const missing = [];
  for (const file of walkJsx('src')) {
    if (
      file.endsWith('switch.jsx') ||
      file.includes('VisualizadorUniversalEntidadeV24') ||
      file.endsWith('Relatorios.jsx') ||
      file.endsWith('Expedicao.jsx')
    ) continue;
    const src = readFileSync(file, 'utf8');
    const opens = findSwitchOpens(src);
    let searchFrom = 0;
    for (const attrs of opens) {
      const idx = src.indexOf('<Switch' + attrs, searchFrom);
      if (idx < 0) continue;
      searchFrom = idx + 7;
      if (/\baria-label\s*=|\bid\s*=|\baria-labelledby\s*=/.test(attrs)) continue;
      const pre = src.slice(Math.max(0, idx - 400), idx);
      const labels = [...pre.matchAll(/<Label(?:\s[^>]*)?>([^<]*)<\/Label>/g)];
      if (!labels.length) continue;
      const last = labels[labels.length - 1];
      const between = pre.slice(last.index + last[0].length);
      if (between.length > 180) continue;
      if (/<(Switch|Input|Button|Select|Checkbox)\b/.test(between)) continue;
      const text = last[1].replace(/\s+/g, ' ').trim();
      if (!text || text.includes('{') || text.length < 2) continue;
      missing.push(`${file} :: ${text}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('amostras CargoForm / AbaEcommerce / RoteamentoInteligente', () => {
  const cargo = readFileSync('src/components/cadastros/CargoForm.jsx', 'utf8');
  const eco = readFileSync('src/components/cadastros/AbaEcommerceProduto.jsx', 'utf8');
  const rot = readFileSync('src/components/chatbot/RoteamentoInteligente.jsx', 'utf8');
  assert.match(cargo, /aria-label="Cargo Ativo"\s*\/>/);
  assert.match(eco, /aria-label="Exibir no Site"\s*\/>/);
  assert.match(rot, /aria-label="Priorizar último atendente"/);
  assert.doesNotMatch(cargo, /\/\s*\n\s*aria-label=/);
});
