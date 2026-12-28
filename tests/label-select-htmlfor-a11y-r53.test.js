/**
 * Recorte 53 — Label htmlFor ↔ SelectTrigger para Selects shadcn.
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

test('Label+Select estáticos têm htmlFor (exceto reservados)', () => {
  const re = /<Label(?![^>]*htmlFor)[^>]*>\s*([^<{][^<]{0,40})<\/Label>\s*\n\s*<Select\b/gm;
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

test('amostras Relatórios / Expedição / Conciliação', () => {
  const filtros = readFileSync('src/components/relatorios/RelatoriosFiltrosGlobais.jsx', 'utf8');
  const exp = readFileSync('src/components/expedicao/ConfiguracaoExpedicao.jsx', 'utf8');
  const conc = readFileSync('src/components/comercial/ConciliacaoManualWorkflowDialog.jsx', 'utf8');
  assert.match(filtros, /htmlFor="relatoriosfiltros-periodo-rapido"/);
  assert.match(filtros, /SelectTrigger[^>]*id="relatoriosfiltros-periodo-rapido"/);
  assert.match(exp, /htmlFor="configuracaoexpedicao-provedor-whatsapp"/);
  assert.match(conc, /htmlFor="conciliacao-manual-decisao"/);
  assert.match(conc, /id="conciliacao-manual-decisao"/);
});
