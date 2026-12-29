import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../src/components/chatbot/RoteamentoInteligente.jsx', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React },
});

function mount({ canalConfig, actor = 'operator-a', canView = true, canEdit = true } = {}) {
  const queries = [];
  const writes = [];
  const invalidations = [];
  let mutation;
  const react = { createElement: () => null, useState: initial => [initial, () => {}], useEffect: () => {} };
  const modules = {
    react: { __esModule: true, default: react, ...react },
    '@tanstack/react-query': {
      useQuery: options => { queries.push(options); return { data: [] }; },
      useMutation: options => { mutation = options; return {}; },
      useQueryClient: () => ({ invalidateQueries: options => invalidations.push(options.queryKey) }),
    },
    '@/components/lib/UserContext': { useUser: () => ({ user: { id: actor } }) },
    '@/components/lib/useContextoVisual': { useContextoVisual: () => ({
      contextoCanonico: { groupId: 'group-a', empresaId: 'company-a', scopeType: 'empresa' },
      contextoValido: true,
      filterInContext: async () => [{ id: 'member' }, { id: 'not-on-team' }],
      updateInContext: async (...args) => { writes.push(args); },
    }) },
    '@/components/lib/usePermissions': {
      __esModule: true, default: () => ({ hasPermission: (_module, _section, action) => action === 'visualizar' ? canView : canEdit }),
    },
    sonner: { toast: { success() {}, error() {} } },
  };
  const env = { exports: {}, require: name => modules[name] || {} };
  runInNewContext(outputText, env);
  env.exports.default({ canalConfig });
  return { queries, mutation, writes, invalidations };
}

test('routing saves only an authorized selected channel and refreshes its parent cache', async () => {
  const channel = { id: 'selected', equipe_atendimento_ids: ['member'] };
  for (const denied of [{}, { canalConfig: channel, canView: false }, { canalConfig: channel, canEdit: false }]) {
    const h = mount(denied);
    await assert.rejects(h.mutation.mutationFn(), /indisponível/);
    assert.deepEqual(h.writes, []);
    assert.deepEqual(h.invalidations, []);
  }
  const h = mount({ canalConfig: channel });
  await h.mutation.mutationFn();
  assert.deepEqual(h.writes[0].slice(0, 2), ['ConfiguracaoCanal', 'selected']);
  h.mutation.onSuccess();
  assert.equal(h.invalidations[0][0], 'config-canais');
  assert.equal(h.invalidations[0][1], h.queries[0].queryKey[1]);
  assert.deepEqual(Array.from(await h.queries[0].queryFn(), item => item.id), ['member']);
  assert.notEqual(h.queries[0].queryKey[1], mount({ canalConfig: channel, actor: 'operator-b' }).queries[0].queryKey[1]);
  assert.notEqual(h.queries[0].queryKey[3], mount({
    canalConfig: { ...channel, equipe_atendimento_ids: ['other'] },
  }).queries[0].queryKey[3]);
});
