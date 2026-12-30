import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizePropagation } from '../src/components/administracao-sistema/propagacaoEvidencia.js';

const row = (id, sucesso, fields = {}) => ({
  id, entidade: 'PropagacaoAutomatica', tipo_auditoria: 'sincronizacao',
  group_id: 'g1', empresa_id: 'e1', dados_novos: { sucesso }, ...fields,
});

test('propagação conta apenas resultados explícitos no escopo autorizado', () => {
  const records = [
    row('ok', true), row('error', false), row('unknown'), row('other-account', true, { empresa_id: 'e2' }),
    row('other-group', true, { group_id: 'g2' }), row('unscoped', true, { group_id: undefined }),
    row('other-event', true, { entidade: 'OutroEvento' }),
  ];
  const company = summarizePropagation(records, { scopeType: 'empresa', groupId: 'g1', empresaId: 'e1' });
  assert.deepEqual(company.rows.map(item => item.id), ['ok', 'error', 'unknown']);
  assert.equal(company.success, 1);
  assert.equal(company.errors, 1);
  assert.equal(company.unknown, 1);
  assert.equal(company.rate, 50);
  const group = summarizePropagation(records, { scopeType: 'grupo', groupId: 'g1' });
  assert.deepEqual(group.rows.map(item => item.id), ['ok', 'error', 'unknown', 'other-account']);
});

test('propagação não atribui taxa quando não há resultado confirmado', () => {
  assert.equal(summarizePropagation([row('unknown')], { scopeType: 'grupo', groupId: 'g1' }).rate, null);
  assert.deepEqual(summarizePropagation([row('ok', true)], { scopeType: 'empresa', groupId: 'g1' }).rows, []);
});
