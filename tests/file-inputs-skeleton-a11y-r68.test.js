/**
 * Recorte 68 — file Inputs nomeados + Skeleton a11y.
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

test('Inputs type=file (não reservados) têm id ou aria-label', () => {
  const missing = [];
  for (const file of walkJsx('src')) {
    if (
      file.includes('VisualizadorUniversalEntidadeV24') ||
      file.endsWith('Relatorios.jsx') ||
      file.endsWith('Expedicao.jsx')
    ) continue;
    const src = readFileSync(file, 'utf8');
    for (const tag of ['Input', 'input']) {
      for (const attrs of findOpens(src, tag)) {
        if (!/type=["']file["']/.test(attrs)) continue;
        if (/\baria-label\s*=|\bid\s*=|\baria-labelledby\s*=/.test(attrs)) continue;
        missing.push(file);
      }
    }
  }
  assert.deepEqual(missing, []);
});

test('Skeleton decorativo aria-hidden; wrappers Table/Card/Form com status', () => {
  const ui = readFileSync('src/components/ui/skeleton.jsx', 'utf8');
  const loading = readFileSync('src/components/ui/loading-skeleton.jsx', 'utf8');
  assert.match(ui, /aria-hidden="true"/);
  assert.match(loading, /aria-hidden="true"/);
  assert.match(loading, /aria-label="Carregando tabela"/);
  assert.match(loading, /aria-label="Carregando card"/);
  assert.match(loading, /aria-label="Carregando formulário"/);
  assert.match(loading, /role="status"/);
});

test('amostras file: Hub / Remessa / Chatbot / Planilha', () => {
  const hub = readFileSync('src/pages/HubAtendimento.jsx', 'utf8');
  const rem = readFileSync('src/components/financeiro/GestaoRemessaRetorno.jsx', 'utf8');
  const chat = readFileSync('src/components/chatbot/ChatbotWidget.jsx', 'utf8');
  const plan = readFileSync('src/components/estoque/ImportadorProdutosPlanilha.jsx', 'utf8');
  assert.match(hub, /aria-label="Anexar arquivo ao atendimento"/);
  assert.match(rem, /aria-label="Arquivo de retorno bancário"/);
  assert.match(chat, /aria-label="Anexar arquivo ao chat"/);
  assert.match(plan, /aria-label="Planilha de produtos para importação"/);
});
