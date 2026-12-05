/**
 * Recorte 59 — corrige tags corrompidas selectselect/ButtonButton + a11y nativa.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (name === 'node_modules') continue;
      walk(p, acc);
    } else if (/\.(jsx|js|tsx|ts)$/.test(name)) acc.push(p);
  }
  return acc;
}

test('não há tags <selectselect no src (exceto selectedReport JSX)', () => {
  const bad = [];
  for (const file of walk('src')) {
    const src = readFileSync(file, 'utf8');
    if (/<selectselect\b/.test(src)) bad.push(file);
  }
  assert.deepEqual(bad, []);
});

test('não há tags <ButtonButton no src', () => {
  const bad = [];
  for (const file of walk('src')) {
    const src = readFileSync(file, 'utf8');
    if (/<ButtonButton\b/.test(src)) bad.push(file);
  }
  assert.deepEqual(bad, []);
});

test('amostras: OcorrenciasPanel select; ToastClose; AvaliacaoFornecedor; WindowModal', () => {
  const ocorr = readFileSync(
    'src/components/expedicao/painel-logistico/OcorrenciasPanel.jsx',
    'utf8',
  );
  const toast = readFileSync('src/components/ui/toast.jsx', 'utf8');
  const aval = readFileSync('src/components/compras/AvaliacaoFornecedorForm.jsx', 'utf8');
  const modal = readFileSync('src/components/lib/WindowModal.jsx', 'utf8');
  const recib = readFileSync('src/components/estoque/RecebimentoLegacyDialog.jsx', 'utf8');
  assert.match(ocorr, /<select\b[\s\S]*?aria-label="Tipo da ocorrência logística"/);
  assert.ok(!ocorr.includes('<selectselect'));
  assert.doesNotMatch(ocorr, /<selectselect\b/);
  assert.match(toast, /aria-label="Fechar notificação"/);
  assert.match(aval, /aria-label=\{`\$\{star\} estrela/);
  assert.match(modal, /aria-label=\{window\.isMaximized \? 'Restaurar' : 'Maximizar'\}/);
  assert.match(recib, /<Button\b[\s\S]*?aria-label="Remover item do recebimento"/);
  assert.doesNotMatch(recib, /<ButtonButton\b/);
});

test('busy estendido: Processando/Buscando com role=status', () => {
  const widget = readFileSync('src/components/chatbot/ChatbotWidget.jsx', 'utf8');
  const rast = readFileSync('src/components/expedicao/RastreamentoPublico.jsx', 'utf8');
  assert.match(
    widget,
    /role="status" aria-live="polite" aria-busy="true">Processando\.\.\.<\/span>/,
  );
  assert.match(rast, /role="status"[^>]*>Buscando informacoes\.\.\.<\/p>/);
});
