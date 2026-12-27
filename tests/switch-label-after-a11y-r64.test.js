/**
 * Recorte 64 — Switch com Label/texto depois (ou descrição ao lado).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('amostras Label-depois / descrição lateral', () => {
  const item = readFileSync('src/components/comercial/ItemProducaoForm.jsx', 'utf8');
  const canais = readFileSync('src/components/chatbot/ConfiguracaoCanais.jsx', 'utf8');
  const prefs = readFileSync('src/pages/ConfiguracoesUsuario.jsx', 'utf8');
  const user = readFileSync(
    'src/components/sistema/gestao-usuarios/UserAccessFormSections.jsx',
    'utf8',
  );
  assert.match(item, /aria-label="Gerar OP Automaticamente"\s*\/>/);
  assert.match(item, /aria-label="Dobra LE"\s*\/>/);
  assert.match(canais, /aria-label="Usar histórico"\s*\/>/);
  assert.match(canais, /aria-label="Escalar automaticamente"\s*\/>/);
  assert.match(prefs, /aria-label="Ativar ou desativar todas as notificações do sistema"\s*\/>/);
  assert.match(user, /aria-label="Autenticação 2FA"\s*\/>/);
  assert.doesNotMatch(item, /\/\s*\n\s*aria-label=/);
});
