/**
 * Recorte 26 — a11y busca Pedidos + destaque de linha no deep-link Financeiro.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('PedidoCanonicoPanel: buscas tipadas e selects com aria-label', () => {
  const src = readFileSync('src/components/comercial/PedidoCanonicoPanel.jsx', 'utf8');
  assert.match(src, /data-action="pedido-lista-busca"/);
  assert.match(src, /placeholder="Código, nº pedido ou nome do cliente…"/);
  assert.match(src, /aria-label="Filtrar status do pedido"/);
  assert.match(src, /aria-label="Filtrar tipo de operação do pedido"/);
  assert.match(src, /placeholder="Filtrar produto por código…"/);
  assert.match(src, /placeholder="Digite código ou razão social…"/);
  assert.match(src, /type="search"/);
  assert.match(src, /spellCheck=\{false\}/);
});

test('DataTable + ContasReceber: focusedRowId marca data-deeplink-focus', () => {
  const table = readFileSync('src/components/ui/erp/DataTable.jsx', 'utf8');
  const tab = readFileSync('src/components/financeiro/ContasReceberTab.jsx', 'utf8');
  const receber = readFileSync('src/components/financeiro/contas-receber/TabelaReceber.jsx', 'utf8');
  assert.match(table, /focusedRowId = null/);
  assert.match(table, /data-deeplink-focus=\{isFocused \? "true" : undefined\}/);
  assert.match(table, /aria-current=\{isFocused \? "true" : undefined\}/);
  assert.match(receber, /focusedRowId/);
  assert.match(receber, /focusedRowId=\{focusedRowId\}/);
  assert.match(tab, /focusedRowId=\{deepLinkBanner \? \(deepLinkFocus\?\.contaReceberId \|\| null\) : null\}/);
  assert.match(receber, /financeiro-receber-lista-vazia/);
});
