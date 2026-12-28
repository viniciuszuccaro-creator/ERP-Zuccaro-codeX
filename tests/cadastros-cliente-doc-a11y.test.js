/**
 * Recorte 30 — cards de bloco Cadastros + documentos Cliente tipados.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Cadastros: cards de bloco com aria-label e ícones decorativos aria-hidden', () => {
  const src = readFileSync('src/pages/Cadastros.jsx', 'utf8');
  for (const label of [
    'Alternar bloco Pessoas e Parceiros',
    'Alternar bloco Produtos e Serviços',
    'Alternar bloco Financeiro e Fiscal',
    'Alternar bloco Logística, Frota e Almoxarifado',
    'Alternar bloco Estrutura Organizacional',
    'Alternar bloco Tecnologia, IA e Parâmetros',
  ]) {
    assert.match(src, new RegExp(`aria-label="${label}"`));
  }
  assert.match(src, /<Users className="w-6 h-6 text-blue-600"\s+aria-hidden\s*\/>/);
  assert.match(src, /<Package className="w-6 h-6 text-purple-600"\s+aria-hidden\s*\/>/);
});

test('CadastroClienteCompleto: CNPJ/CPF/CEP com inputMode e placeholders …', () => {
  const src = readFileSync('src/components/cadastros/CadastroClienteCompleto.jsx', 'utf8');
  assert.match(src, /data-action="cliente-cnpj"[\s\S]{0,40}?placeholder="00\.000\.000\/0000-00…"|placeholder="00\.000\.000\/0000-00…"[\s\S]{0,80}?data-action="cliente-cnpj"/);
  assert.match(src, /placeholder="00\.000\.000\/0000-00…"/);
  assert.match(src, /placeholder="000\.000\.000-00…"/);
  assert.match(src, /placeholder="00000-000…"/);
  assert.match(src, /id="cnpj"[\s\S]{0,120}?inputMode="numeric"/);
  assert.match(src, /id="cpf"[\s\S]{0,120}?inputMode="numeric"/);
  assert.match(src, /id="cep"[\s\S]{0,160}?autoComplete="postal-code"/);
  assert.match(src, /spellCheck=\{false\}/);
});
