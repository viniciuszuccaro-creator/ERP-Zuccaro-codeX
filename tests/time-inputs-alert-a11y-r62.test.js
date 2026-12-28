/**
 * Recorte 62 — Inputs type=time restantes + role=alert em avisos obrigatórios.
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
    if (/[A-Za-z0-9_]/.test(nxt)) {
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

test('Inputs type=time (não reservados) têm id ou aria-label', () => {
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
        if (!/type=["']time["']/.test(attrs)) continue;
        if (/\baria-label\s*=|\bid\s*=|\baria-labelledby\s*=/.test(attrs)) continue;
        missing.push(file);
      }
    }
  }
  assert.deepEqual(missing, []);
});

test('amostras horário + alertas obrigatórios produção', () => {
  const ag = readFileSync('src/components/relatorios/AgendamentoRelatorios.jsx', 'utf8');
  const canais = readFileSync('src/components/chatbot/ConfiguracaoCanais.jsx', 'utf8');
  const armado = readFileSync('src/components/producao/FormularioArmadoCompleto.jsx', 'utf8');
  const corte = readFileSync('src/components/producao/FormularioCorteDobraCompleto.jsx', 'utf8');
  assert.match(ag, /id="agendamento-horario-envio"/);
  assert.match(ag, /aria-label="Horário de Envio"/);
  assert.match(canais, /aria-label=\{`Horário início — \$\{diasLabels\[dia\]\}`\}/);
  assert.match(canais, /aria-label=\{`Horário fim — \$\{diasLabels\[dia\]\}`\}/);
  assert.match(armado, /role="alert">\s*Obrigatório: item processado por IA/);
  assert.match(corte, /role="alert">\s*Obrigatório: item processado por IA/);
});
