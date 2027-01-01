import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync('src/components/cadastros/FormaPagamentoFormCompleto.jsx', 'utf8');
const command = source.slice(source.indexOf('  const handleSubmit'), source.indexOf('  const tiposPagamento'));
function bind(onSubmit, overrides = {}) {
  const events = [];
  const dependencies = {
    saving: { current: false }, isSubmitting: false, escopoAtual: true, registroNoEscopo: true,
    identityMismatch: false, contextoValido: true, podeSalvar: true, formaBoundId: 'forma-a',
    formData: { descricao: 'PIX' }, groupId: 'grupo', contexto: 'empresa', empresaAtual: { id: 'empresa-a' },
    scopeKey: 'escopo-a', activeScope: { current: 'escopo-a' }, scopeInvalidated: { current: false },
    toast: { error: () => events.push('erro') },
    setSalvando: value => events.push(value),
    onSubmit, onSave: () => events.push('salvo'), onClose: () => events.push('fechado'),
    ...overrides,
  };
  const submit = new Function(...Object.keys(dependencies), command + 'return handleSubmit;')(
    ...Object.values(dependencies),
  );
  return { submit, events };
}

test('cadastro aguarda confirmação, bloqueia envio duplicado e fecha uma vez', async () => {
  let complete;
  const calls = [];
  const { submit, events } = bind(payload => {
    calls.push(payload);
    return new Promise(resolve => { complete = resolve; });
  });
  const pending = submit();
  await submit();
  assert.deepEqual(calls, [{ descricao: 'PIX', group_id: 'grupo', empresa_id: 'empresa-a', id: 'forma-a' }]);
  assert.deepEqual(events, [true]);
  complete(true);
  await pending;
  assert.deepEqual(events, [true, 'salvo', false]);
});

test('cadastro mantém a janela em falha, troca de contexto ou retorno do dono sem confirmação explícita', async () => {
  const failed = bind(async () => { throw new Error('falha sintética'); });
  await failed.submit();
  assert.deepEqual(failed.events, [true, 'erro', false]);
  const parent = bind(async () => undefined);
  await parent.submit();
  assert.deepEqual(parent.events, [true, false]);
  let calls = 0;
  const stale = bind(async () => { calls++; }, { escopoAtual: false });
  await stale.submit();
  assert.equal(calls, 0);
  const activeScope = { current: 'escopo-a' };
  const moved = bind(async () => { activeScope.current = 'escopo-b'; return true; }, { activeScope });
  await moved.submit();
  assert.deepEqual(moved.events, [true, false]);
});
