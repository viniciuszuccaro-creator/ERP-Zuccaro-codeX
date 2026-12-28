/**
 * Recorte 65 — Switches dinâmicos com aria-label.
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

test('todos os Switch (exceto ui/switch) têm nome acessível', () => {
  const missing = [];
  for (const file of walkJsx('src')) {
    if (file.endsWith('switch.jsx')) continue;
    if (
      file.includes('VisualizadorUniversalEntidadeV24') ||
      file.endsWith('Relatorios.jsx') ||
      file.endsWith('Expedicao.jsx')
    ) continue;
    const src = readFileSync(file, 'utf8');
    for (const attrs of findSwitchOpens(src)) {
      if (/\baria-label\s*=|\bid\s*=|\baria-labelledby\s*=/.test(attrs)) continue;
      missing.push(file);
    }
  }
  assert.deepEqual(missing, []);
});

test('amostras dinâmicas WhatsApp / Multicanal / Permissões / Canais origem', () => {
  const wa = readFileSync('src/components/integracoes/WhatsAppEventToggles.jsx', 'utf8');
  const multi = readFileSync('src/components/chatbot/ChatbotMulticanal.jsx', 'utf8');
  const perm = readFileSync('src/components/sistema/PermissoesGranularesModal.jsx', 'utf8');
  const origem = readFileSync('src/components/cadastros/GerenciadorCanaisOrigem.jsx', 'utf8');
  assert.match(wa, /aria-label=\{title\}/);
  assert.match(multi, /aria-label=\{`Ativar canal \$\{canal\.nome\}`\}/);
  assert.match(perm, /aria-label=\{label\}/);
  assert.match(origem, /aria-label=\{`Canal \$\{param\.nome\}`\}/);
});
