import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadIntegrationConfig, saveIntegrationConfig } from '../src/components/integracoes/integrationConfigSave.js';

const source = path => readFileSync(`src/components/integracoes/${path}`, 'utf8');

test('Central and Status use the same checked persistence routine for both configuration windows', () => {
  const central = source('CentralIntegracoes.jsx');
  assert.match(central, /configKey === "integracao_boletos" \|\| configKey === "integracao_whatsapp"/);
  assert.match(central, /needsSaveHandler \? await bindSave\(/);
  assert.match(central, /\.\.\.configProps/);
  assert.match(source('IntegrationConfigButtons.jsx'), /const configWindow = bindSave\(/);
  assert.match(source('useIntegrationConfigSave.js'), /await saveIntegrationConfig\(/);
});

test('integration settings recheck current context and operation permission after the scoped read', async () => {
  for (const existing of [[], [{ id: 'record' }]]) {
    for (const state of ['allowed', 'switched', 'revoked']) {
      const writes = [];
      let access = { podeCriar: true, podeEditar: true };
      const operacao = existing.length ? 'editar' : 'criar';
      const result = await saveIntegrationConfig({
        groupId: 'group',
        empresaId: 'EMP01',
        key: 'integracao_boletos',
        data: { ativo: true },
        getAccess: () => access,
        filterInContext: async (entity, filter) => {
          assert.equal(entity, 'ConfiguracaoSistema');
          assert.deepEqual(filter, { chave: 'integracoes_EMP01', empresa_id: 'EMP01', group_id: 'group' });
          if (state === 'switched') access = null;
          if (state === 'revoked') access = { podeCriar: !!existing.length, podeEditar: !existing.length };
          return existing;
        },
        updateInContext: (...args) => writes.push(args),
        createInContext: (...args) => writes.push(args),
      });
      if (state === 'allowed') {
        assert.deepEqual(result, { status: 'saved', operacao });
        assert.equal(writes.length, 1);
        assert.deepEqual(writes[0].at(-1), {
          chave: 'integracoes_EMP01', categoria: 'Integracoes', empresa_id: 'EMP01',
          group_id: 'group', integracao_boletos: { ativo: true },
        });
      } else {
        assert.equal(result.status, state === 'switched' ? 'context' : 'denied');
        assert.deepEqual(writes, []);
      }
    }
  }
});

test('double submission through one integration window shares the in-progress save', async () => {
  const hook = source('useIntegrationConfigSave.js').replace(/^import .*;$/gm, '')
    .replace('export default function', 'function');
  let finish;
  let calls = 0;
  const pending = new Promise(resolve => { finish = resolve; });
  const deps = {
    useQueryClient: () => ({ invalidateQueries() {} }),
    useToast: () => ({ toast() {} }),
    useUser: () => ({ user: { id: 'operator' } }),
    usePermissions: () => ({ hasPermission: () => true }),
    useContextoVisual: () => ({
      contextoCanonico: { groupId: 'group', empresaId: null }, contextoValido: true,
    }),
    useRef: current => ({ current }),
    useLayoutEffect() {},
    saveIntegrationConfig: async () => { calls += 1; return pending; },
  };
  const useSave = new Function(...Object.keys(deps),
    hook + '\nreturn useIntegrationConfigSave;')(...Object.values(deps));
  const { submit } = useSave()({
    key: 'integracao_whatsapp', expectedGroupId: 'group', expectedEmpresaId: null, onAudit() {},
  });
  const first = submit({ ativo: true });
  await submit({ ativo: true });
  assert.equal(calls, 1);
  finish({ status: 'saved', operacao: 'criar' });
  await first;
  await submit({ ativo: false });
  assert.equal(calls, 2);
});

test('existing integration settings load under the selected scope and are discarded after a switch', async () => {
  for (const switched of [false, true]) {
    let current = true;
    const config = { provedor: 'test-provider', ativo: false };
    const result = await loadIntegrationConfig({
      groupId: 'group',
      empresaId: 'EMP03',
      key: 'integracao_whatsapp',
      getAccess: () => current ? { podeVisualizar: true } : null,
      filterInContext: async (entity, criteria) => {
        assert.equal(entity, 'ConfiguracaoSistema');
        assert.deepEqual(criteria, { chave: 'integracoes_EMP03', group_id: 'group', empresa_id: 'EMP03' });
        if (switched) current = false;
        return [{ id: 'cfg', integracao_whatsapp: config }];
      },
    });
    assert.deepEqual(result, switched ? { status: 'blocked' } : {
      status: 'ready', config: { ...config, id: 'cfg', group_id: 'group', empresa_id: 'EMP03' },
    });
  }
});

test('integration toggle preserves the stored fields and refuses malformed state', async () => {
  const writes = [];
  const provider = { provedor: 'fixture', ativo: true, enviar_cobranca: false };
  const deps = {
    groupId: 'group', empresaId: 'EMP01', key: 'integracao_whatsapp', activeOnly: true,
    getAccess: () => ({ podeCriar: true, podeEditar: true }),
    filterInContext: async () => [{ id: 'row', integracao_whatsapp: provider }],
    updateInContext: (...args) => writes.push(args),
    createInContext: () => assert.fail('existing configuration must be updated'),
  };
  await saveIntegrationConfig({ ...deps, data: { ativo: false, provedor: 'unexpected' } });
  assert.equal(writes.length, 1);
  assert.deepEqual(writes[0].at(-1).integracao_whatsapp, { ...provider, ativo: false });
  await assert.rejects(saveIntegrationConfig({ ...deps, data: { ativo: 'false' } }), /inválida/);
  assert.equal(writes.length, 1);
});
