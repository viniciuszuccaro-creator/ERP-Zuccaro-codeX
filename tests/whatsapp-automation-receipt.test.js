import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const result = await build({
  entryPoints: ['base44/functions/onEntityWhatsappNotify/entry.ts'],
  bundle: true, write: false, format: 'cjs', external: ['npm:*'],
});
const loadHandler = new Function('require', 'Deno', result.outputFiles[0].text);

function fixture({ receipt, permission = true, record, user = { id: 'operador' } } = {}) {
  const current = { id: 'pedido-a', group_id: 'grupo-a', empresa_id: 'empresa-a', status: 'Aprovado', numero_pedido: 'OFICIAL' };
  const calls = [];
  const audits = [];
  const lookups = [];
  const base44 = {
    auth: { me: async () => user },
    functions: { invoke: async () => ({ data: { allowed: permission } }) },
    asServiceRole: {
      entities: {
        Pedido: { filter: async filter => { lookups.push(filter); return [record ?? current]; } },
        AuditLog: { create: async row => { audits.push(row); } },
      },
      functions: { invoke: async (name, params) => {
        calls.push([name, params]);
        if (receipt instanceof Error) throw receipt;
        return { data: receipt };
      } },
    },
  };
  let handler;
  loadHandler(() => ({ createClientFromRequest: () => base44 }), { serve: callback => { handler = callback; } });
  const run = (old = { status: 'Pendente' }) => handler(new Request('https://synthetic.invalid/automation', {
    method: 'POST',
    body: JSON.stringify({
      event: { entity_name: 'Pedido', entity_id: current.id, type: 'update' },
      data: { ...current, numero_pedido: 'ENTRADA' },
      old_data: old,
    }),
  }));
  return { run, calls, audits, lookups };
}

test('automação distingue simulação, aceite do provedor e ausência de recibo', async () => {
  for (const [receipt, envio, enviado] of [
    [{ modo: 'simulado', sucesso: false }, 'simulado', false],
    [{ modo: 'real', sucesso: true, messageId: 'provider-id' }, 'aceito', true],
    [{ modo: 'real', sucesso: true }, 'sem_confirmacao', false],
    [{ modo: 'real', sucesso: true, messageId: ' ' }, 'sem_confirmacao', false],
    [undefined, 'sem_confirmacao', false],
    [new Error('falha sintética'), 'sem_confirmacao', false],
  ]) {
    const { run, calls, audits } = fixture({ receipt });
    const response = await run();
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: envio !== 'sem_confirmacao', envio, enviado });
    assert.equal(calls.length, 1);
    assert.equal(calls[0][1].vars.numero_pedido, 'OFICIAL');
    assert.equal(audits.length, envio === 'sem_confirmacao' ? 1 : 0);
  }
});

test('automação verifica identidade, autorização, escopo e transição antes de invocar o envio', async () => {
  const missingUser = fixture({ user: null });
  assert.equal((await missingUser.run()).status, 401);
  assert.deepEqual(missingUser.lookups, []);

  const denied = fixture({ permission: false });
  assert.equal((await denied.run()).status, 403);
  assert.deepEqual(denied.lookups, []);

  const otherScope = fixture({ record: { group_id: 'grupo-a', empresa_id: 'empresa-b', status: 'Aprovado' } });
  assert.equal((await (await otherScope.run()).json()).skipped, 'registro_indisponivel_ou_alterado');
  assert.deepEqual(otherScope.calls, []);

  const unchanged = fixture();
  assert.equal((await (await unchanged.run({ status: 'Aprovado' })).json()).skipped, 'sem_transicao');
  assert.deepEqual(unchanged.calls, []);
});
