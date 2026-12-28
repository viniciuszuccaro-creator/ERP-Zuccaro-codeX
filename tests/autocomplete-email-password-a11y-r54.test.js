/**
 * Recorte 54 — autoComplete em email e password/API key.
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

function openingTagsWithType(src, type) {
  const out = [];
  const re = new RegExp(String.raw`<(Input|input)\b(?:[^<>{}]|\{[^}]*\})*type="${type}"(?:[^<>{}]|\{[^}]*\})*>`, 'g');
  let m;
  while ((m = re.exec(src))) out.push(m[0]);
  return out;
}

test('nenhum Input type=email sem autoComplete (exceto reservados)', () => {
  const missing = [];
  for (const file of walkJsx('src')) {
    if (
      file.includes('VisualizadorUniversalEntidadeV24') ||
      file.endsWith('Relatorios.jsx') ||
      file.endsWith('Expedicao.jsx')
    ) continue;
    let src;
    try { src = readFileSync(file, 'utf8'); } catch { continue; }
    for (const tag of openingTagsWithType(src, 'email')) {
      if (!/autoComplete=/.test(tag)) missing.push(file);
    }
  }
  assert.deepEqual(missing, []);
});

test('nenhum Input type=password sem autoComplete (exceto reservados)', () => {
  const missing = [];
  for (const file of walkJsx('src')) {
    if (
      file.includes('VisualizadorUniversalEntidadeV24') ||
      file.endsWith('Relatorios.jsx') ||
      file.endsWith('Expedicao.jsx')
    ) continue;
    let src;
    try { src = readFileSync(file, 'utf8'); } catch { continue; }
    for (const tag of openingTagsWithType(src, 'password')) {
      if (!/autoComplete=/.test(tag)) missing.push(file);
    }
  }
  assert.deepEqual(missing, []);
});

test('amostras Cliente / Motorista / Gateway / API', () => {
  const cliente = readFileSync('src/components/comercial/ClienteForm.jsx', 'utf8');
  const motorista = readFileSync('src/components/cadastros/MotoristaForm.jsx', 'utf8');
  const gateway = readFileSync('src/components/cadastros/GatewayPagamentoForm.jsx', 'utf8');
  const api = readFileSync('src/components/cadastros/ApiExternaForm.jsx', 'utf8');
  assert.match(cliente, /type="email" autoComplete="email" \{\.\.\.field\} \/>/);
  assert.match(motorista, /type="email" autoComplete="username"/);
  assert.match(gateway, /type="password" autoComplete="off"/);
  assert.match(api, /type="password" autoComplete="off"/);
});
