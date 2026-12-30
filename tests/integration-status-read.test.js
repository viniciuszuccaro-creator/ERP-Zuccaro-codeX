import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readIntegrationFlags } from '../src/components/integracoes/integrationStatusRead.js';

test('integration summary keeps explicit disabled state separate from an absent configuration', () => {
  const states = readIntegrationFlags([{
    id: 'test-config',
    integracao_whatsapp: { ativo: false, api_key: 'synthetic' },
    integracao_boletos: { ativo: true },
  }]);
  assert.equal(states.integracao_whatsapp, false);
  assert.equal(states.integracao_boletos, true);
  assert.equal(states.integracao_nfe, null);
  assert.equal('api_key' in states, false);
  assert.doesNotMatch(JSON.stringify(states), /synthetic/);
  assert.equal(readIntegrationFlags([]), null);
});

test('invalid integration reads cannot be interpreted as inactive records', () => {
  for (const rows of [null, { data: [] }, [null], [{ integracao_whatsapp: {} }],
    [{ id: 'test-config', integracao_whatsapp: { ativo: 'false' } }]]) {
    assert.throws(() => readIntegrationFlags(rows), /inválid/);
  }
  const source = readFileSync('src/components/integracoes/CentralIntegracoes.jsx', 'utf8');
  assert.match(source, /const identity = \[user\?\.id, grupoAtivoId, empresaId\]/);
  assert.match(source, /queryKey: \["cfg-integracoes", \.\.\.identity\]/);
  assert.match(source, /if \(integracoes\.isError\) \{[\s\S]*?Tentar novamente/);
  assert.match(source, /!integracoes\.isSuccess \|\| integracoes\.isFetching/);
  assert.match(source, /typeof value === "boolean" \? \(value \? "Ativo" : "Inativo"\)/);
});
