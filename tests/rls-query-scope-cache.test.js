import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../src/components/lib/useRLSQuery.jsx', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});

function query({ actor = 'operator-a', profile = 'profile-a', group = 'group-a', company = 'company-a',
  mode = 'empresa', valid = true, entity = 'Pedido', options = {}, read = async () => [] } = {}) {
  const modules = {
    '@tanstack/react-query': { useQuery: value => value },
    './UserContext': { useUser: () => ({ user: actor ? { id: actor, perfil_acesso_id: profile } : null }) },
    './useContextoVisual': { useContextoVisual: () => ({
      filterInContext: read, contextoValido: valid,
      contextoCanonico: { groupId: group, empresaId: company, scopeType: mode },
    }) },
  };
  const environment = { exports: {}, require: name => modules[name] };
  runInNewContext(outputText, environment);
  return environment.exports.useRLSQuery(entity, {}, undefined, 100, options);
}

test('placeholder survives pagination only within the same entity and access scope', () => {
  const prior = { queryKey: query().queryKey };
  const rows = [{ id: 'synthetic-row' }];
  assert.equal(query({ options: { skip: 100 } }).placeholderData(rows, prior), rows);
  const overrides = { placeholderData: () => rows };
  for (const change of [
    { company: 'company-b' }, { group: 'group-b' }, { actor: 'operator-b' },
    { profile: 'profile-b' }, { mode: 'grupo', company: null }, { entity: 'Cliente' },
  ]) {
    assert.equal(query({ ...change, options: overrides }).placeholderData(rows, prior), undefined);
  }
});

test('missing identity or invalid context blocks both active reads and manual refetch', async () => {
  const read = () => assert.fail('Invalid scope must not execute a read.');
  for (const change of [{ actor: null }, { valid: false }]) {
    const guarded = query({ ...change, read, options: {
      enabled: true,
      queryKey: ['unsafe'],
      queryFn: read,
      placeholderData: [{ id: 'synthetic-row' }],
    } });
    assert.equal(guarded.enabled, false);
    assert.equal(guarded.queryKey[0], 'Pedido');
    assert.equal(guarded.placeholderData([], { queryKey: guarded.queryKey }), undefined);
    assert.equal((await guarded.queryFn()).length, 0);
  }
  assert.equal(query({ options: { enabled: false } }).enabled, false);
});
