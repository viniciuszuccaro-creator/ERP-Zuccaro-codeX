/**
 * Recorte 27 — a11y filtros de coluna DataTable + buscas Orçamentos.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('ERPDataTable: filtros de coluna tipados com aria-label e placeholder …', () => {
  const src = readFileSync('src/components/ui/erp/DataTable.jsx', 'utf8');
  assert.match(src, /type="search"/);
  assert.match(src, /aria-label=\{`Filtrar coluna \$\{col\.label\}`\}/);
  assert.match(src, /placeholder=\{`Filtrar \$\{col\.label\}…`\}/);
  assert.match(src, /data-action=\{`datatable-filtro-coluna-\$\{col\.key\}`\}/);
  assert.match(src, /spellCheck=\{false\}/);
});

test('OrcamentosTab: buscas tipadas com placeholders …', () => {
  const src = readFileSync('src/components/comercial/OrcamentosTab.jsx', 'utf8');
  assert.match(src, /id="orc-search"[^>]*type="search"/);
  assert.match(src, /Pesquisar número…/);
  assert.match(src, /data-action=\{proposalMode \? 'proposta-filtro-search' : 'orcamento-filtro-search'\}/);
  assert.match(src, /placeholder="Digite código ou razão social…"/);
  assert.match(src, /placeholder="Filtrar produto por código…"/);
  assert.match(src, /id="orc-cliente-busca"[^>]*type="search"/);
  assert.match(src, /id="orc-produto-busca"[^>]*type="search"/);
});
