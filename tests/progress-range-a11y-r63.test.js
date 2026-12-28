/**
 * Recorte 63 — Progress role=progressbar + range Temperatura.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Progress UI expõe role=progressbar e aria-valuenow', () => {
  const src = readFileSync('src/components/ui/progress.jsx', 'utf8');
  assert.match(src, /role="progressbar"/);
  assert.match(src, /aria-valuemin=\{0\}/);
  assert.match(src, /aria-valuemax=\{100\}/);
  assert.match(src, /const rounded = Math\.round\(safeValue\)/);
  assert.match(src, /aria-valuenow=\{rounded\}/);
});

test('ConfiguracaoCanais range Temperatura tem id/aria', () => {
  const src = readFileSync('src/components/chatbot/ConfiguracaoCanais.jsx', 'utf8');
  assert.match(src, /htmlFor="configuracaocanais-temperatura-ia"/);
  assert.match(src, /id="configuracaocanais-temperatura-ia"/);
  assert.match(src, /aria-label="Temperatura da IA"/);
  assert.match(src, /type="range"/);
});
