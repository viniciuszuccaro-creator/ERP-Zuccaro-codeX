import assert from 'node:assert/strict';
import test from 'node:test';
import { accessMembershipApi, inactivateAccessMembership, readAccessMembershipHistory, explainAccessReview, grantAccessMembershipRead, revokeAccessMembershipRead } from '../src/api/accessMembershipHttp.js';
import { HTTP_CONTEXT_CHANGED } from '../src/api/erpHttpSession.js';

test('membership read rejects a response after leaving and returning to the same company', async t => {
  const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const scope = { actorId: id(1), groupId: id(2), empresaId: id(3), token: 'fixture-token' };
  const browser = new EventTarget();
  let current = scope;
  browser.localStorage = { getItem: key => key === 'erp_runtime_scope' ? JSON.stringify(current) : null };
  t.mock.method(globalThis, 'fetch', async () => {
    current = { ...scope, empresaId: id(4) };
    browser.dispatchEvent(new Event(HTTP_CONTEXT_CHANGED));
    current = scope;
    browser.dispatchEvent(new Event(HTTP_CONTEXT_CHANGED));
    return Response.json({ data: [], meta: { nextCursor: null } });
  });
  globalThis.window = browser;
  t.after(() => { delete globalThis.window; });
  await assert.rejects(accessMembershipApi(scope), /Contexto de acesso alterado/);
});

test('membership reads reject a repeated cursor and rows outside the requested company', async t => {
  const groupId = '00000000-0000-4000-8000-000000000001';
  const empresaId = '00000000-0000-4000-8000-000000000002';
  const actorId = '00000000-0000-4000-8000-000000000003';
  const scope = { groupId, empresaId, actorId, token: 'fixture-token' };
  const row = { id: actorId, group_id: groupId, empresa_id: empresaId };
  const browser = new EventTarget();
  browser.localStorage = { getItem: key => key === 'erp_runtime_scope' ? JSON.stringify(scope) : null };
  globalThis.window = browser;
  t.after(() => { delete globalThis.window; });

  let page = { data: [row], meta: { nextCursor: row.id } };
  t.mock.method(globalThis, 'fetch', async () => Response.json(page));
  assert.deepEqual(await accessMembershipApi(scope), page);
  await assert.rejects(accessMembershipApi({ ...scope, after: row.id }), /fora do contexto ou da paginação/);

  page = { data: [{ ...row, empresa_id: groupId }], meta: { nextCursor: null } };
  await assert.rejects(accessMembershipApi(scope), /fora do contexto ou da paginação/);
});

test('inactivation sends the justification only for the matching company session', async t => {
  const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const scope = { actorId: id(1), groupId: id(2), empresaId: id(3), token: 'fixture-token' };
  const browser = new EventTarget();
  browser.localStorage = { getItem: key => key === 'erp_runtime_scope' ? JSON.stringify(scope) : null };
  globalThis.window = browser;
  t.after(() => { delete globalThis.window; });
  const reason = 'Revisão periódica';
  const expectedVersion = '1700000000.000000';
  const fetchMock = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(new URL(url).pathname, `/api/v1/gestao-acessos/vinculos/${id(4)}/inativacao`);
    assert.equal(options.method, 'POST');
    assert.equal(options.headers['X-Empresa-Id'], scope.empresaId);
    assert.deepEqual(JSON.parse(options.body), { reason, expectedVersion });
    return new Response(null, { status: 204 });
  });
  await assert.rejects(inactivateAccessMembership({ ...scope, empresaId: id(5), id: id(4), reason, expectedVersion }), /Contexto de acesso alterado/);
  assert.equal(fetchMock.mock.callCount(), 0);
  await inactivateAccessMembership({ ...scope, id: id(4), reason, expectedVersion });
  assert.equal(fetchMock.mock.callCount(), 1);
});

test('history response must match the requested membership and active scope', async t => {
  const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const scope = { actorId: id(1), groupId: id(2), empresaId: id(3), token: 'fixture-token' };
  const browser = new EventTarget();
  browser.localStorage = { getItem: key => key === 'erp_runtime_scope' ? JSON.stringify(scope) : null };
  globalThis.window = browser;
  t.after(() => { delete globalThis.window; });
  const row = { id: id(4), group_id: scope.groupId, empresa_id: scope.empresaId };
  let page = { data: [row], meta: { hasMore: false } };

  t.mock.method(globalThis, 'fetch', async () => Response.json(page));
  assert.deepEqual(await readAccessMembershipHistory({ ...scope, id: id(5) }), page);
  page = { ...page, meta: { ...page.meta, membershipId: id(5) } };
  assert.deepEqual(await readAccessMembershipHistory({ ...scope, id: id(5) }), page);
  page = { ...page, meta: { ...page.meta, membershipId: id(7) } };
  await assert.rejects(readAccessMembershipHistory({ ...scope, id: id(5) }), /histórico inválida/);

  page = { data: [{ ...row, group_id: id(6) }], meta: { hasMore: false, membershipId: id(5) } };
  await assert.rejects(readAccessMembershipHistory({ ...scope, id: id(5) }), /histórico inválida/);
});

test('access review sends an empty request to the dedicated route and rejects a changed session', async t => {
  const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const scope = { actorId: id(1), groupId: id(2), empresaId: id(3), token: 'fixture-token' };
  const browser = new EventTarget();
  browser.localStorage = { getItem: key => key === 'erp_runtime_scope' ? JSON.stringify(scope) : null };
  globalThis.window = browser;
  t.after(() => { delete globalThis.window; });

  let contextChanged = false;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(new URL(url).pathname, '/api/v1/ia/revisao-acessos');
    assert.equal(options.method, 'POST');
    assert.equal(options.body, undefined);
    assert.equal(options.headers['X-Empresa-Id'], scope.empresaId);
    if (contextChanged) browser.dispatchEvent(new Event(HTTP_CONTEXT_CHANGED));
    return Response.json({ data: { resumo: 'Revise os vínculos administrativos.' } });
  });
  assert.equal(await explainAccessReview(scope), 'Revise os vínculos administrativos.');
  contextChanged = true;
  await assert.rejects(explainAccessReview(scope), /Contexto de acesso alterado/);
});

test('grant and revoke use distinct audited routes with the expected membership version', async t => {
  const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const scope = { actorId: id(1), groupId: id(2), empresaId: id(3), token: 'fixture-token' };
  const input = { ...scope, id: id(4), reason: 'Revisão', expectedVersion: '1700000000.000001' };
  const browser = new EventTarget();
  browser.localStorage = { getItem: key => key === 'erp_runtime_scope' ? JSON.stringify(scope) : null };
  globalThis.window = browser;
  t.after(() => { delete globalThis.window; });
  const paths = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    paths.push(new URL(url).pathname);
    assert.equal(options.method, 'POST');
    assert.deepEqual(JSON.parse(options.body), { reason: input.reason, expectedVersion: input.expectedVersion });
    return new Response(null, { status: 204 });
  });
  await grantAccessMembershipRead(input);
  await revokeAccessMembershipRead(input);
  const base = `/api/v1/gestao-acessos/vinculos/${input.id}`;
  assert.deepEqual(paths, [base + '/concessao-leitura', base + '/revogacao-leitura']);
});
