import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { build } from 'esbuild';

const result = await build({
  entryPoints: ['base44/functions/_lib/security/guardCallPolicy/entry.ts'],
  bundle: true, write: false, format: 'esm', platform: 'neutral',
});
const { recordMatchesGuardScope } = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
const source = readFileSync('base44/functions/whatsappSend/entry.ts', 'utf8');
const helper = source.slice(source.indexOf('async function findWhatsappRecord'), source.indexOf('Deno.serve'));
const findRecord = new Function('recordMatchesGuardScope', helper + 'return findWhatsappRecord;')(recordMatchesGuardScope);

test('WhatsApp associa pedido, cliente e configuração ao escopo autorizado', async () => {
  const scope = { groupId: 'grupo-a', empresaId: 'empresa-a' };
  const calls = [];
  let rows = [{ id: 'registro', group_id: 'grupo-a', empresa_id: 'empresa-a' }];
  const entity = { filter: async (...args) => { calls.push(args); return rows; } };
  const base44 = { asServiceRole: { entities: { Pedido: entity, Cliente: entity, ConfiguracaoSistema: entity } } };

  assert.equal(await findRecord(base44, 'Pedido', { id: 'registro' }, scope), rows[0]);
  assert.deepEqual(calls[0], [{
    $and: [{ id: 'registro' }, { $or: [{ group_id: 'grupo-a' }, { grupo_id: 'grupo-a' }] }, { empresa_id: 'empresa-a' }],
  }, undefined, 1]);

  rows = [{ id: 'registro', group_id: 'grupo-a', empresa_id: 'empresa-b' }];
  assert.equal(await findRecord(base44, 'ConfiguracaoSistema', {}, scope), null);
  assert.equal(await findRecord(base44, 'Cliente', {}, scope, { allowShared: true }), null);

  rows = [{ ...rows[0], empresas_compartilhadas_ids: ['empresa-a'] }];
  assert.equal(await findRecord(base44, 'Cliente', {}, scope, { allowShared: true }), rows[0]);
  rows = [{ ...rows[0], group_id: 'grupo-b' }];
  assert.equal(await findRecord(base44, 'Cliente', {}, scope, { allowShared: true }), null);
});

test('falhas do provedor não devolvem seu corpo e o cliente encaminha o grupo', () => {
  assert.doesNotMatch(source, /error:\s*await r\.text\(\)|error:\s*error\.message/);
  assert.doesNotMatch(source, /entities\.(?:Pedido|Cliente|ConfiguracaoSistema)\.filter/);
  const caller = readFileSync('src/components/lib/integracaoWhatsApp.jsx', 'utf8');
  assert.match(caller, /groupId: normalizeIdentifier\(dados\.groupId \?\? dados\.group_id \?\? dados\.grupo_id\)/);
});
