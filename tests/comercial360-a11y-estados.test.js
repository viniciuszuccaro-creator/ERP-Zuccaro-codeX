/**
 * Recorte 21 — a11y estados/ações conversão e entrega parcial (360) + importados Cliente.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const timeline = readFileSync('src/components/comercial/PedidoTimelineFluxo.jsx', 'utf8');
const orcamentos = readFileSync('src/components/comercial/OrcamentosTab.jsx', 'utf8');
const importados = readFileSync('src/components/cadastros/ClienteDadosImportadosSection.jsx', 'utf8');

test('Timeline 360: entrega parcial e CTAs com role/aria-label/focus-visible', () => {
  assert.match(timeline, /data-state="entrega_parcial"[^>]*role="status"/);
  assert.match(timeline, /aria-label=\{`Próxima ação: \$\{proximaAcao\.label\}`\}/);
  assert.match(timeline, /aria-label="Ativar Empresa responsável para emissão de NF-e"/);
  assert.match(timeline, /data-state="acesso_negado"[^>]*role="status"/);
  assert.match(timeline, /aria-label=\{stage\.allowed/);
  assert.match(timeline, /focus-visible:ring-2 focus-visible:ring-sky-500/);
});

test('Conversão Orçamento→Pedido: labels htmlFor e data-actions oficiais', () => {
  assert.match(orcamentos, /htmlFor="orc-conversao-operacao"/);
  assert.match(orcamentos, /id="orc-conversao-operacao"/);
  assert.match(orcamentos, /htmlFor="orc-conversao-data"/);
  assert.match(orcamentos, /data-action="orcamento-conversao-data"/);
  assert.match(orcamentos, /aria-labelledby="orc-conversao-local-label"/);
  assert.match(orcamentos, /data-action="orcamento-converter-pedido"/);
});

test('Cliente dados importados: email/tel com type, autocomplete e placeholders tipográficos', () => {
  assert.match(importados, /type="email"/);
  assert.match(importados, /type="tel"/);
  assert.match(importados, /autoComplete="email"/);
  assert.match(importados, /autoComplete="tel"/);
  assert.match(importados, /placeholder="contato@empresa\.com\.br…"/);
  assert.match(importados, /placeholder="\(00\) 0000-0000…"/);
  assert.match(importados, /placeholder="\(00\) 90000-0000…"/);
  assert.doesNotMatch(importados, /placeholder="Opcional"/);
});
