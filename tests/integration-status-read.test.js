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

test('configuration checks require active settings and credentials without reporting provider connectivity', async () => {
  const { readIntegrationConfiguration } = await import('../src/components/integracoes/integrationStatusRead.js');
  const make = config => [{ id: 'row', integracao_whatsapp: config }];
  for (const config of [
    { ativo: false, api_key: 'fixture', instance_id: 'fixture' },
    { ativo: true, api_key: ' ', instance_id: 'fixture' },
    { ativo: true, api_key: 'fixture', instance_id: ' ' },
  ]) assert.equal(readIntegrationConfiguration(make(config), 'integracao_whatsapp').configurado, false);

  const result = readIntegrationConfiguration(make({
    ativo: true, api_key: 'fixture-token', instance_id: 'fixture-instance', provedor: 'Evolution API',
  }), 'integracao_whatsapp');
  assert.deepEqual(result, { ativo: true, configurado: true, provedor: 'Evolution API' });
  assert.equal(readIntegrationConfiguration([], 'integracao_nfe').configurado, false);
  assert.throws(() => readIntegrationConfiguration({}, 'integracao_nfe'), /inválida/);
  assert.doesNotMatch(JSON.stringify(result), /fixture|conectado/);
});
