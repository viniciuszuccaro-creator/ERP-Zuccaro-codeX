import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildSensitiveGuardRequest,
  getSensitiveGuardState,
  isSensitiveGuardAllowed,
} from '../src/components/lib/sensitiveActionGuardPolicy.js';

const storageWith = (values) => ({ getItem: (key) => values[key] || null });

test('sensitive guard builds company context from the stable permission key', () => {
  const request = buildSensitiveGuardRequest({
    permission: 'comercial.pedido.aprovar',
    path: '/comercial',
    storage: storageWith({
      contexto_atual: 'empresa',
      group_atual_id: 'grupo-cpa',
      empresa_atual_id: 'cpa-ferro-aco',
    }),
  });

  assert.equal(request.valid, true);
  assert.deepEqual(request.payload, {
    module: 'comercial',
    section: 'pedido',
    action: 'aprovar',
    empresa_id: 'cpa-ferro-aco',
    group_id: 'grupo-cpa',
    scope_type: 'company',
  });
});

test('sensitive guard accepts group context without a company and rejects incomplete company context', () => {
  const groupRequest = buildSensitiveGuardRequest({
    actionName: 'Sistema.configuracao.editar',
    storage: storageWith({ contexto_atual: 'grupo', group_atual_id: 'grupo-cpa' }),
  });
  const companyRequest = buildSensitiveGuardRequest({
    storage: storageWith({ contexto_atual: 'empresa', group_atual_id: 'grupo-cpa' }),
  });

  assert.equal(groupRequest.valid, true);
  assert.equal(groupRequest.payload.empresa_id, null);
  assert.equal(companyRequest.valid, false);
});

test('sensitive guard fails closed unless backend explicitly allows the action', () => {
  assert.equal(isSensitiveGuardAllowed({ data: { allowed: true } }), true);
  assert.equal(isSensitiveGuardAllowed({ data: { allowed: false } }), false);
  assert.equal(isSensitiveGuardAllowed({ data: { can: true } }), false);
  assert.equal(isSensitiveGuardAllowed(null), false);
});

test('sensitive wrappers share one boolean cache and one inflight request map', () => {
  const host = {};
  const first = getSensitiveGuardState(host);
  const second = getSensitiveGuardState(host);
  const pending = Promise.resolve(true);

  first.inflight.set('guard-key', pending);
  first.cache.set('guard-key', { allowed: true, ts: 1 });

  assert.equal(second.inflight.get('guard-key'), pending);
  assert.deepEqual(second.cache.get('guard-key'), { allowed: true, ts: 1 });
});

test('sensitive guard keeps group and company decisions in separate cache entries', () => {
  const context = {
    permission: 'comercial.pedido.aprovar',
    groupId: 'grupo-cpa',
    empresaId: 'cpa-ferro-aco',
  };
  const company = buildSensitiveGuardRequest({ ...context, scopeType: 'company' });
  const group = buildSensitiveGuardRequest({ ...context, scopeType: 'group' });
  const otherGroupRequest = buildSensitiveGuardRequest({
    ...context, scopeType: 'group', empresaId: 'outra-empresa-do-grupo',
  });

  assert.equal(company.valid, true);
  assert.equal(group.valid, true);
  assert.notEqual(company.key, group.key);
  assert.equal(group.key, otherGroupRequest.key);
  assert.deepEqual(group.payload, otherGroupRequest.payload);
});

test('context change detaches cached and pending decisions from the next session', () => {
  const host = new EventTarget();
  const eventName = 'test-context-changed';
  const original = getSensitiveGuardState(host, eventName);
  original.cache.set('key', { allowed: true, ts: 1 });
  original.inflight.set('key', Promise.resolve(true));

  host.dispatchEvent(new Event(eventName));
  const current = getSensitiveGuardState(host, eventName);

  assert.notEqual(original.cache, current.cache);
  assert.notEqual(original.inflight, current.inflight);
  assert.equal(current.cache.size, 0);
  assert.equal(current.inflight.size, 0);
});
