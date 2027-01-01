import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

test('entityGuard consulta a sessão antes de cada decisão de acesso', async (t) => {
  let handler;
  let user = { perfil_acesso_id: 'perfil-teste' };
  let sessionReads = 0;
  t.mock.method(globalThis, 'fetch', () => assert.fail('A fixture usa somente dados locais'));
  globalThis.Deno = { serve: (callback) => { handler = callback; } };
  globalThis.__base44GuardSessionFixture = {
    auth: { me: async () => { sessionReads += 1; return user; } },
    asServiceRole: {
      entities: { PerfilAcesso: { get: async () => ({ permissoes: { Sistema: ['visualizar'] } }) } },
    },
  };
  t.after(() => {
    delete globalThis.Deno;
    delete globalThis.__base44GuardSessionFixture;
    delete globalThis.__egRate;
  });

  const { outputFiles } = await build({
    entryPoints: ['base44/functions/entityGuard/entry.ts'],
    bundle: true,
    format: 'esm',
    write: false,
    plugins: [{
      name: 'base44-session-fixture',
      setup(plugin) {
        plugin.onResolve({ filter: /^npm:@base44\/sdk@/ }, () => ({ path: 'sdk', namespace: 'fixture' }));
        plugin.onLoad({ filter: /^sdk$/, namespace: 'fixture' }, () => ({
          contents: 'export const createClientFromRequest = () => globalThis.__base44GuardSessionFixture;',
        }));
      },
    }],
  });
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);
  assert.equal(typeof handler, 'function');

  const request = () => new Request('https://erp.test/entityGuard', {
    method: 'POST',
    headers: { authorization: 'Bearer fixture-session' },
    body: JSON.stringify({ group_id: 'grupo-teste', scope_type: 'grupo', module: 'Sistema', action: 'visualizar' }),
  });
  const authorized = await handler(request());
  assert.equal(authorized.status, 200);
  assert.equal((await authorized.json()).allowed, true);

  user = null;
  const revoked = await handler(request());
  assert.equal(revoked.status, 401);
  assert.equal((await revoked.json()).allowed, false);
  assert.equal(sessionReads, 2);
});
