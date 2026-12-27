import assert from 'node:assert/strict';
import test from 'node:test';
import { accessMembershipApi } from '../src/api/accessMembershipHttp.js';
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
