/**
 * Recorte 66 — Checkbox: DataTable, anexos, import XML, campos relatório.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('DataTable / EnviarComunicacao / OpcoesImportacao / RelatorioPersonalizado', () => {
  const dt = readFileSync('src/components/ui/erp/DataTable.jsx', 'utf8');
  const env = readFileSync('src/components/EnviarComunicacaoForm.jsx', 'utf8');
  const op = readFileSync('src/components/fiscal/importar-xml/OpcoesImportacao.jsx', 'utf8');
  const rel = readFileSync('src/components/relatorios/RelatorioPersonalizado.jsx', 'utf8');
  const cot = readFileSync('src/components/compras/CotacaoForm.jsx', 'utf8');
  assert.match(dt, /aria-label="Selecionar todos os registros"/);
  assert.match(dt, /aria-label=\{`Selecionar registro \$\{row\.id\}`\}/);
  assert.match(env, /aria-label=\{label\}/);
  assert.match(op, /aria-label="Criar Fornecedor"/);
  assert.match(op, /aria-label="Dar Entrada no Estoque"/);
  assert.match(rel, /aria-label=\{campo\.replace\(\/_\/g, ' '\)\}/);
  assert.match(cot, /aria-label=\{fornecedor\.nome\}/);
});
