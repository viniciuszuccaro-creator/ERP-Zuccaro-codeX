/**
 * Recorte 61 — Checkbox com aria-label a partir do Label vizinho.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('amostras EnviarComunicacao / ConfiguracaoCobranca / LiquidacaoEmLote', () => {
  const env = readFileSync('src/components/EnviarComunicacaoModal.jsx', 'utf8');
  const cob = readFileSync('src/components/financeiro/ConfiguracaoCobranca.jsx', 'utf8');
  const liq = readFileSync('src/components/financeiro/LiquidacaoEmLote.jsx', 'utf8');
  assert.match(env, /aria-label="Nota Fiscal \(NF-e\)"\s*\/>/);
  assert.match(env, /aria-label="Boleto Bancário"\s*\/>/);
  assert.match(cob, /aria-label="Ativar cobrança para esta empresa"\s*\/>/);
  assert.match(liq, /aria-label="Selecionar\/Desmarcar Todos"\s*\/>/);
  assert.doesNotMatch(env, /aria-label="Anexos"/);
  assert.doesNotMatch(env, /\/\s*\n\s*aria-label=/);
});

test('não reintroduz selectselect/ButtonButton', () => {
  const ocorr = readFileSync(
    'src/components/expedicao/painel-logistico/OcorrenciasPanel.jsx',
    'utf8',
  );
  const recib = readFileSync('src/components/estoque/RecebimentoLegacyDialog.jsx', 'utf8');
  assert.doesNotMatch(ocorr, /<selectselect\b/);
  assert.doesNotMatch(recib, /<ButtonButton\b/);
});
