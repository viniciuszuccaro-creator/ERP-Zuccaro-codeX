/**
 * Recorte 52 — SelectTrigger id alinhado ao Label htmlFor (sem colidir com Input).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('amostras Agenda / Configurações / Cliente / CentroCusto', () => {
  const agenda = readFileSync('src/pages/Agenda.jsx', 'utf8');
  const prefs = readFileSync('src/pages/ConfiguracoesUsuario.jsx', 'utf8');
  const cliente = readFileSync('src/components/comercial/ClienteForm.jsx', 'utf8');
  const centro = readFileSync('src/components/cadastros/CentroCustoForm.jsx', 'utf8');
  assert.match(agenda, /htmlFor="status"/);
  assert.match(agenda, /<SelectTrigger id="status"/);
  assert.match(prefs, /htmlFor="timezone"/);
  assert.match(prefs, /<SelectTrigger id="timezone"/);
  assert.match(prefs, /htmlFor="idioma"/);
  assert.match(prefs, /<SelectTrigger id="idioma"/);
  assert.match(cliente, /htmlFor="tipo"/);
  assert.match(cliente, /SelectTrigger[^>]*id="tipo"/);
  assert.match(centro, /htmlFor="status"/);
  assert.match(centro, /SelectTrigger[^>]*id="status"/);
});

test('SelectTrigger não reutiliza id de Input no BancoForm', () => {
  const banco = readFileSync('src/components/cadastros/BancoForm.jsx', 'utf8');
  assert.match(banco, /id="banco-chave-pix"/);
  assert.doesNotMatch(banco, /<SelectTrigger[^>]*id="banco-chave-pix"/);
  assert.doesNotMatch(banco, /<SelectTrigger[^>]*id="banco-digito-agencia"/);
});
