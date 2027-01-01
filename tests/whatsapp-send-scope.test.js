import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

import { recordMatchesGuardScope } from '../base44/functions/_lib/security/guardCallPolicy/entry.ts';

test('WhatsApp only resolves a recipient from a contact in the authorized company', async () => {
  const source = await readFile(new URL('../base44/functions/whatsappSend/entry.ts', import.meta.url), 'utf8');
  let handle;
  let company = 'other-company';
  const client = {
    auth: { me: async () => ({ id: 'actor' }) },
    asServiceRole: {
      entities: {
        ConfiguracaoSistema: { filter: async () => [] },
        Cliente: { filter: async () => [{
          id: 'customer', group_id: 'group', empresa_id: company,
          contatos: [{ tipo: 'whatsapp', valor: '5511999990000' }],
        }] },
        AuditLog: { create: async () => {} },
      },
    },
  };
  runInNewContext(source.replace(/^import .*;$/gm, ''), {
    Deno: { serve: fn => { handle = fn; }, env: { get: () => undefined } },
    createClientFromRequest: () => client,
    completeGuardCallScope: async (_client, scope) => scope,
    recordMatchesGuardScope,
    requireEntityGuard: async () => null,
    Response,
    fetch: () => assert.fail('The test must never contact a provider'),
  });
  const request = () => new Request('https://example.invalid', {
    method: 'POST', body: JSON.stringify({ empresaId: 'company', groupId: 'group', clienteId: 'customer' }),
  });
  assert.equal((await handle(request())).status, 400);
  company = 'company';
  const result = await handle(request());
  assert.equal(result.status, 200);
  assert.equal((await result.json()).modo, 'simulado');
});
