import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../src/components/chatbot/AutomacaoFluxos.jsx', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React },
});

function mount(canalConfig, initialDraft = null) {
  let draft = initialDraft;
  let mutation;
  const updates = [];
  const toggles = [];
  const react = {
    createElement: (_type, props) => {
      if (props?.['data-action'] === 'AutomacaoFluxos.toggleAutomacao') toggles.push(props);
      return null;
    },
    useState: () => [draft, value => { draft = typeof value === 'function' ? value(draft) : value; }],
  };
  const modules = {
    react: { __esModule: true, default: react, ...react },
    '@tanstack/react-query': {
      useMutation: options => { mutation = options; return {}; },
      useQueryClient: () => ({ invalidateQueries() {} }),
    },
    '@/components/lib/UserContext': { useUser: () => ({ user: { id: 'operator-a' } }) },
    '@/components/lib/useContextoVisual': { useContextoVisual: () => ({
      contextoCanonico: { groupId: 'group-a', empresaId: 'company-a', scopeType: 'empresa' },
      contextoValido: true,
      updateInContext: async (...args) => { updates.push(args); },
    }) },
    '@/components/lib/usePermissions': { __esModule: true, default: () => ({ hasPermission: () => true }) },
  };
  const env = { exports: {}, require: name => modules[name] || {} };
  runInNewContext(outputText, env);
  env.exports.default({ canalConfig });
  return { mutation, toggles, updates, getDraft: () => draft };
}

test('toggling automation preserves other rules, custom options and the original record', async () => {
  const saved = [
    { trigger: 'custom', acao: 'custom-action', parametros: { delay: 8 }, ativo: false, extra: 'keep' },
    { trigger: 'another', acao: 'send', ativo: true },
  ];
  const channel = { id: 'selected', acoes_automaticas: saved };
  const initial = mount(channel);
  assert.equal(initial.toggles.length, 2);
  assert.equal(initial.toggles[0].checked, false);
  initial.toggles[0].onCheckedChange(true);
  assert.equal(saved[0].ativo, false);
  const edited = mount(channel, initial.getDraft());
  await edited.mutation.mutationFn();
  assert.equal(edited.updates[0][1], 'selected');
  const persisted = edited.updates[0][2].acoes_automaticas;
  assert.deepEqual({ ...persisted[0] }, { ...saved[0], ativo: true });
  assert.equal(persisted[1], saved[1]);
});

test('an explicit empty automation list stays empty and malformed data blocks saves', async () => {
  const empty = mount({ id: 'selected', acoes_automaticas: [] });
  assert.equal(empty.toggles.length, 0);
  await empty.mutation.mutationFn();
  assert.equal(empty.updates[0][2].acoes_automaticas.length, 0);
  for (const config of [{ id: 'selected', acoes_automaticas: [null] }, undefined]) {
    const invalid = mount(config);
    await assert.rejects(invalid.mutation.mutationFn(), /indisponível/);
    assert.deepEqual(invalid.updates, []);
  }
});
