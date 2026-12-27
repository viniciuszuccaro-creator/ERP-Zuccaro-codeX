/**
 * Recorte 32 — endereço Cliente Completo + ContatoB2B + Representantes a11y.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('CadastroClienteCompleto: endereço principal com autoComplete e placeholders …', () => {
  const src = readFileSync('src/components/cadastros/CadastroClienteCompleto.jsx', 'utf8');
  assert.match(src, /id="logradouro"[\s\S]{0,160}?autoComplete="address-line1"/);
  assert.match(src, /placeholder="Logradouro…"/);
  assert.match(src, /id="numero"[\s\S]{0,160}?autoComplete="address-line2"/);
  assert.match(src, /placeholder="Nº…"/);
  assert.match(src, /id="bairro"[\s\S]{0,160}?autoComplete="address-level3"/);
  assert.match(src, /placeholder="Bairro…"/);
  assert.match(src, /id="cidade"[\s\S]{0,160}?autoComplete="address-level2"/);
  assert.match(src, /placeholder="Cidade…"/);
  assert.match(src, /id="estado"[\s\S]{0,160}?autoComplete="address-level1"/);
  assert.match(src, /placeholder="UF…"/);
});

test('ContatoB2BForm: labels htmlFor + email/tel tipados + placeholders …', () => {
  const src = readFileSync('src/components/cadastros/ContatoB2BForm.jsx', 'utf8');
  assert.match(src, /htmlFor="contato-b2b-nome"/);
  assert.match(src, /id="contato-b2b-nome"[\s\S]{0,120}?autoComplete="name"/);
  assert.match(src, /placeholder="Nome completo…"/);
  assert.match(src, /htmlFor="contato-b2b-email"/);
  assert.match(src, /id="contato-b2b-email"[\s\S]{0,120}?type="email"/);
  assert.match(src, /autoComplete="email"/);
  assert.match(src, /placeholder="contato@empresa\.com…"/);
  assert.match(src, /id="contato-b2b-telefone"[\s\S]{0,120}?type="tel"/);
  assert.match(src, /inputMode="tel"/);
  assert.match(src, /placeholder="\(00\) 0000-0000…"/);
  assert.match(src, /id="contato-b2b-whatsapp"[\s\S]{0,120}?type="tel"/);
  assert.match(src, /placeholder="Selecione o cliente…"/);
});

test('RepresentantesTab: busca tipada + filtros com aria-label', () => {
  const src = readFileSync('src/components/cadastros/RepresentantesTab.jsx', 'utf8');
  assert.match(src, /type="search"/);
  assert.match(src, /aria-label="Buscar representantes por nome, CPF, CNPJ ou e-mail"/);
  assert.match(src, /placeholder="Buscar por nome, CPF, CNPJ, e-mail…"/);
  assert.match(src, /data-action="cadastros-representantes-busca"/);
  assert.match(src, /aria-label="Filtrar tipo de representante"/);
  assert.match(src, /aria-label="Filtrar status do representante"/);
  assert.match(src, /<Search className="[^"]+"\s+aria-hidden\s*\/>/);
});

test('GerenciarContatosClienteForm: empty state com role=status', () => {
  const src = readFileSync('src/components/cadastros/GerenciarContatosClienteForm.jsx', 'utf8');
  assert.match(src, /role="status"/);
  assert.match(src, /Nenhum contato cadastrado/);
  assert.match(src, /<Phone className="[^"]+"\s+aria-hidden\s*\/>/);
});
