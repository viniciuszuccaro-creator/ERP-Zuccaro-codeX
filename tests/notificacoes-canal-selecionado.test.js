import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../src/components/chatbot/NotificacoesCanal.jsx', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React },
});

function mount({ canalConfig, cachedConfig, rows = [], permissions = true } = {}) {
  const calls = [];
  let query;
  let mutation;
  let hydrated;
  const react = {
    createElement: () => null,
    useState: initial => [initial, value => { hydrated = value; }],
    useEffect: effect => effect(),
  };
  const modules = {
    react: { __esModule: true, default: react, ...react },
    '@tanstack/react-query': {
      useQuery: options => { query = options; return { data: cachedConfig, isSuccess: true }; },
      useMutation: options => { mutation = options; return {}; },
      useQueryClient: () => ({ invalidateQueries() {} }),
    },
    '@/components/lib/UserContext': { useUser: () => ({ user: { id: 'operator-a' } }) },
    '@/components/lib/useContextoVisual': { useContextoVisual: () => ({
      contextoCanonico: { groupId: 'group-a', empresaId: 'company-a', scopeType: 'empresa' },
      contextoValido: true,
      filterInContext: async (...args) => { calls.push(args); return rows; },
      updateInContext: async (...args) => { calls.push(args); },
    }) },
    '@/components/lib/usePermissions': {
      __esModule: true, default: () => ({ hasPermission: () => permissions }),
    },
  };
  const env = { exports: {}, require: name => modules[name] || {} };
  runInNewContext(outputText, env);
  env.exports.default({ canalConfig });
  return { query, mutation, hydrated, calls };
}

test('a channel without configuration cannot read or update a different active channel', async () => {
  const h = mount({ cachedConfig: { id: 'different', ativo: true } });
  assert.equal(h.query.enabled, false);
  assert.equal(await h.query.queryFn(), null);
  await assert.rejects(h.mutation.mutationFn(), /indisponível/);
  assert.deepEqual(h.calls, []);
});

test('notification settings preserve a saved disabled sound and only save the selected channel', async () => {
  const config = { id: 'selected', notificacoes: { som_ativado: false } };
  const other = { id: 'different', ativo: true };
  const h = mount({ canalConfig: config, cachedConfig: config, rows: [other, config] });
  assert.equal(h.hydrated.som_ativado, false);
  assert.equal(await h.query.queryFn(), config);
  assert.equal(h.calls[0][1].id, config.id);
  await h.mutation.mutationFn();
  assert.equal(h.calls[1][1], config.id);
  const denied = mount({ canalConfig: config, cachedConfig: other });
  await assert.rejects(denied.mutation.mutationFn(), /indisponível/);
  assert.deepEqual(denied.calls, []);
});
