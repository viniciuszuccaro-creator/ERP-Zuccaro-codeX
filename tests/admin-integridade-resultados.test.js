import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = fs.readFileSync('src/components/administracao-sistema/integridade-check/useSistemaIntegridade.jsx', 'utf8');
const etapa = { id: 1, fn: 'fase1Check' };

function mountHook(invoke, { messages = [] } = {}) {
  let dispose;
  const instantiate = new Function('useState', 'useCallback', 'useEffect', 'useRef', 'base44', 'toast', 'ETAPAS_META',
    source.replace(/^import .*;$/gm, '').replace('export function', 'function') + '\nreturn useSistemaIntegridade();');
  const hook = instantiate(
    initial => [initial, () => {}],
    callback => callback,
    callback => { dispose = callback(); },
    current => ({ current }),
    { functions: { invoke } },
    { success: message => messages.push(['success', message]), warning: message => messages.push(['warning', message]) },
    [etapa],
  );
  return { hook, dispose };
}

test('checkup confirms only a result actually returned by the function', async () => {
  const result = { score: 100, items: [{ id: 'synthetic_control', ok: true }] };
  const { hook } = mountHook(async fn => {
    assert.equal(fn, etapa.fn);
    return { data: result };
  });
  assert.deepEqual(await hook.runEtapa(etapa), result);
});

test('checkup records missing, malformed and failed verification as unavailable', async () => {
  const messages = [];
  for (const invoke of [
    async () => null,
    async () => ({ data: { score: 100 } }),
    async () => ({ data: { score: 100, items: [] } }),
    async () => ({ data: { score: 100, items: [{ id: 'unchecked', ok: false }] } }),
    async () => ({ data: { score: 101, items: [] } }),
    async () => { throw new Error('simulated offline'); },
  ]) {
    const { hook } = mountHook(invoke, { messages });
    assert.deepEqual(await hook.runEtapa(etapa), { unavailable: true, items: [] });
    await hook.runAll();
  }
  assert.deepEqual(messages.map(([level]) => level), Array(6).fill('warning'));
});

test('checkup discards an earlier result after the panel unmounts', async () => {
  let respond;
  const { hook, dispose } = mountHook(() => new Promise(resolve => { respond = resolve; }));
  const pending = hook.runEtapa(etapa);
  dispose();
  respond({ score: 100, items: [] });
  assert.equal(await pending, null);
});
