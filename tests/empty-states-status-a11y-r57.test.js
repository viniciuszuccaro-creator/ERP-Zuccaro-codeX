/**
 * Recorte 57 — empty states com role=status.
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

const EMPTY_TAG = /<(p|div)(\s[^>]*?)?>(\s*)((?:Nenhum|Nenhuma|Sem (?:registros|dados|itens|resultados))[^<]{0,120})<\/\1>/gi;

test('mensagens Nenhum/Nenhuma/Sem registros em p/div têm role=status (exceto reservados)', () => {
  const missing = [];
  for (const file of walkJsx('src')) {
    if (
      file.includes('VisualizadorUniversalEntidadeV24') ||
      file.endsWith('Relatorios.jsx') ||
      file.endsWith('Expedicao.jsx')
    ) continue;
    let src;
    try { src = readFileSync(file, 'utf8'); } catch { continue; }
    EMPTY_TAG.lastIndex = 0;
    let m;
    while ((m = EMPTY_TAG.exec(src))) {
      const attrs = m[2] || '';
      if (/role=/.test(attrs)) continue;
      const pre = src.slice(Math.max(0, m.index - 220), m.index);
      if (pre.includes('role="status"')) continue;
      missing.push(`${file} :: ${m[0].slice(0, 80)}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('amostras Empresas / Hub / Bitolas / EmptyState', () => {
  const empresas = readFileSync('src/pages/Empresas.jsx', 'utf8');
  const hub = readFileSync('src/pages/HubAtendimento.jsx', 'utf8');
  const bitolas = readFileSync('src/components/producao/BitolasDisponiveis.jsx', 'utf8');
  const empty = readFileSync('src/components/EmptyState.jsx', 'utf8');
  const notif = readFileSync('src/components/NotificationCenter.jsx', 'utf8');
  assert.match(empresas, /<p role="status" aria-live="polite">Nenhuma empresa encontrada<\/p>/);
  assert.match(hub, /role="status"/);
  assert.match(bitolas, /role="status" aria-live="polite"/);
  assert.match(empty, /role="status" aria-live="polite"/);
  assert.match(notif, /<div className="p-8 text-center text-slate-500" role="status">/);
  assert.doesNotMatch(notif, /<p role="status"[^>]*>Nenhuma notificação/);
});
