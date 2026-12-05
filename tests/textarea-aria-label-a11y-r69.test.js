/**
 * Recorte 69 — Textarea/textarea com nome acessível.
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

function findOpens(src, tag) {
  const needle = '<' + tag;
  const results = [];
  let i = 0;
  const L = needle.length;
  while (true) {
    const j = src.indexOf(needle, i);
    if (j < 0) break;
    const nxt = src[j + L] || ' ';
    if (tag[0] === tag[0].toUpperCase()) {
      if (/[A-Za-z0-9_]/.test(nxt)) {
        i = j + L;
        continue;
      }
    } else if (/[A-Za-z0-9_-]/.test(nxt)) {
      i = j + L;
      continue;
    }
    let k = j + L;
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
        results.push(src.slice(j + L, k));
        i = k + 1;
        break;
      }
      k += 1;
    }
    if (k >= src.length) break;
  }
  return results;
}

test('Textarea/textarea (não reservados) têm id ou aria-label', () => {
  const missing = [];
  for (const file of walkJsx('src')) {
    if (
      file.endsWith('textarea.jsx') ||
      file.includes('VisualizadorUniversalEntidadeV24') ||
      file.endsWith('Relatorios.jsx') ||
      file.endsWith('Expedicao.jsx')
    ) continue;
    const src = readFileSync(file, 'utf8');
    for (const tag of ['Textarea', 'textarea']) {
      for (const attrs of findOpens(src, tag)) {
        if (/\baria-label\s*=|\bid\s*=|\baria-labelledby\s*=/.test(attrs)) continue;
        missing.push(file);
      }
    }
  }
  assert.deepEqual(missing, []);
});

test('amostras Fechamento / Expedicao / Chamados / SEO', () => {
  const fech = readFileSync('src/components/comercial/FechamentoFinanceiroTab.jsx', 'utf8');
  const exp = readFileSync('src/components/expedicao/ConfiguracaoExpedicao.jsx', 'utf8');
  const cham = readFileSync('src/components/portal/ChamadosWidget.jsx', 'utf8');
  const seo = readFileSync('src/components/cadastros/AbaEcommerceProduto.jsx', 'utf8');
  assert.match(fech, /aria-label="Justificativa do Desconto"/);
  assert.match(fech, /aria-label="Observações da NF-e \(Dados Adicionais\)"/);
  assert.match(exp, /aria-label="Saída para Entrega"/);
  assert.match(cham, /aria-label="Mensagem do chamado"/);
  assert.match(seo, /aria-label="Descrição SEO do produto"/);
});
