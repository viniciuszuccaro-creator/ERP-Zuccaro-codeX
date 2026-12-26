import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildSensitiveGuardRequest,
  getSensitiveGuardState,
  isSensitiveGuardAllowed,
} from '../src/components/lib/sensitiveActionGuardPolicy.js';

import { consultarAcaoSensivel } from '../src/components/lib/consultarAcaoSensivel.js';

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


test('a decisão anterior não é reaproveitada por perfil ou sessão na mesma empresa', async () => {
  const request = buildSensitiveGuardRequest({
    permission: 'Cadastros.Produto.visualizar', groupId: 'grupo', empresaId: 'empresa',
  });
  let consultas = 0;
  const invoke = async () => ({ data: { allowed: ++consultas === 2 } });
  assert.equal(await consultarAcaoSensivel(request, invoke, () => true), false);
  assert.equal(await consultarAcaoSensivel(request, invoke, () => true), true);
  assert.equal(consultas, 2);
});

test('uma nova sessão faz sua própria consulta e descarta a autorização tardia da anterior', async () => {
  const request = buildSensitiveGuardRequest({
    permission: 'Cadastros.Produto.visualizar', groupId: 'grupo', empresaId: 'empresa',
  });
  let responder;
  let sessao = 1;
  const anterior = consultarAcaoSensivel(request, () => new Promise((resolve) => {
    responder = resolve;
  }), () => sessao === 1);
  sessao = 2;
  assert.equal(await consultarAcaoSensivel(request, async () => ({ data: { allowed: false } }), () => sessao === 2), false);
  responder({ data: { allowed: true } });
  assert.equal(await anterior, false);
});
