import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');

test('active bank screen separates cache and mounted state by actor and company', () => {
  const source = read('src/components/financeiro/ConciliacaoBancaria.jsx');
  assert.match(source, /const scopeKey = \[user\.id, groupId, empresaId, scopeType, canReadMovements\]/);
  assert.match(source, /!user\?\.id \|\| !contexto\.contextoValido \|\| !canReadSource/);
  assert.match(source, /<ConciliacaoNoContexto key=\{JSON\.stringify\(scopeKey\)\}/);
  assert.match(source, /const empresas = empresaAtual \? \[empresaAtual\] : empresasDoGrupo/);
  for (const [key, entity] of [
    ['extratos-bancarios', 'ExtratoBancario'],
    ['conciliacoes-bancarias', 'ConciliacaoBancaria'],
    ['caixa-movimentos', 'CaixaMovimento'],
  ]) {
    assert.ok(source.includes(`queryKey: ['${key}', ...scopeKey, empresaSelecionada]`));
    assert.ok(source.includes(`filterInContext('${entity}', criterios,`));
  }
  assert.match(source, /enabled: canReadMovements/);
  assert.doesNotMatch(source, /base44\.entities\./);
});

test('cash desk reconciliation scopes the two reads and hides a stale source dialog', () => {
  const source = read('src/components/financeiro/ConciliacaoBancariaTab.jsx');
  assert.match(source, /JSON\.stringify\(\[user\.id, scopeKey\]\)/);
  assert.match(source, /user\?\.id && contextoConfirmado && !contextoCarregando/);
  assert.equal(source.match(/enabled: contextoValido && podeLerFonte/g)?.length, 2);
  assert.match(source, /if \(!contextoValido \|\| !podeLerFonte\)/);
  assert.match(source, /previousScopeRef\.current === contextKey&&sourceOpen&&sourceScope&&podeLerFonte/);
});
