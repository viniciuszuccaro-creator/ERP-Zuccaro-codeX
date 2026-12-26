/**
 * Recorte 19 — a11y Endereços (web-design-guidelines) + descarte de locais na troca de contexto.
 * Fixtures sintéticas; sem HML.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const enderecos = readFileSync('src/components/cadastros/GerenciarEnderecosClienteForm.jsx', 'utf8');
const completo = readFileSync('src/components/cadastros/CadastroClienteCompleto.jsx', 'utf8');

test('GerenciarEnderecos: labels htmlFor + autocomplete + types/placeholders tipográficos', () => {
  assert.match(enderecos, /htmlFor="cliente-endereco-apelido"/);
  assert.match(enderecos, /htmlFor="cliente-endereco-logradouro"/);
  assert.match(enderecos, /htmlFor="cliente-endereco-contato-telefone"/);
  assert.match(enderecos, /htmlFor="cliente-endereco-principal"/);
  assert.match(enderecos, /autoComplete="street-address"/);
  assert.match(enderecos, /autoComplete="tel"/);
  assert.match(enderecos, /type="tel"/);
  assert.match(enderecos, /type="url"/);
  assert.match(enderecos, /inputMode="tel"/);
  assert.match(enderecos, /inputMode="url"/);
  assert.match(enderecos, /spellCheck=\{false\}/);
  assert.match(enderecos, /placeholder="Ex\.: Matriz, Filial Centro, Obra SP…"/);
  assert.match(enderecos, /placeholder="\(11\) 99999-9999…"/);
  assert.match(enderecos, /placeholder="https:\/\/www\.google\.com\/maps\/…"/);
  assert.doesNotMatch(enderecos, /Link do Google Maps 🗺️/);
  assert.doesNotMatch(enderecos, /placeholder="[^"]*\.\.\."/);
});

test('Completo: HTTP_CONTEXT_CHANGED descarta locais/rascunho (troca empresa)', () => {
  assert.match(completo, /HTTP_CONTEXT_CHANGED/);
  assert.match(completo, /discardLocaisOnContextChange/);
  assert.match(completo, /window\.addEventListener\(HTTP_CONTEXT_CHANGED, discardLocaisOnContextChange\)/);
  assert.match(completo, /delete next\.locais_entrega/);
  assert.match(completo, /locaisCatalogClientIdRef\.current = undefined/);
  assert.match(completo, /locaisDraftOwnedRef\.current = false/);
  assert.match(completo, /espelho Cadastral incluso/);
});

test('360 Orçamentos: loading/conversão com reticências tipográficas e aria-busy', () => {
  const tab = readFileSync('src/components/comercial/OrcamentosTab.jsx', 'utf8');
  assert.match(tab, /Carregando orçamentos…/);
  assert.match(tab, /data-block="orcamentos-carregando"/);
  assert.match(tab, /aria-busy=\{submitting \|\| undefined\}/);
  assert.match(tab, /Fechando…/);
  assert.match(tab, /Salvando…/);
  assert.doesNotMatch(tab, /Carregando orçamentos\.\.\./);
  assert.doesNotMatch(tab, /Fechando\.\.\./);
});
