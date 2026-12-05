/**
 * Recorte 28 — SearchInput tipado + LaunchpadCard com aria-label.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('SearchInput: type=search por padrão, aria-label e placeholder …', () => {
  const src = readFileSync('src/components/ui/SearchInput.jsx', 'utf8');
  assert.match(src, /type = "search"/);
  assert.match(src, /placeholder = "Buscar…"/);
  assert.match(src, /"aria-label": ariaLabel = "Buscar"/);
  assert.match(src, /aria-label=\{ariaLabel\}/);
  assert.match(src, /spellCheck=\{false\}/);
});

test('Cadastros: busca universal com aria-label e placeholder tipográfico', () => {
  const src = readFileSync('src/pages/Cadastros.jsx', 'utf8');
  assert.match(src, /aria-label="Busca universal de Cadastros Gerais"/);
  assert.match(src, /placeholder="Busca universal — digite sem acentos para filtrar nos 6 blocos…"/);
  assert.match(src, /data-action="buscar-cadastros-gerais"/);
});

test('LaunchpadCard: aria-label Abrir + ícone decorativo aria-hidden', () => {
  const src = readFileSync('src/components/financeiro/LaunchpadCard.jsx', 'utf8');
  assert.match(src, /aria-label=\{ariaLabel\}/);
  assert.match(src, /Abrir \$\{title\.trim\(\)\}/);
  assert.match(src, /<Icon className="w-6 h-6 text-white" aria-hidden \/>/);
});
