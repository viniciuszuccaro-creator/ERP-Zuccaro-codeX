import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Execute the actual in-flight section from Layout with controlled concurrent calls.
async function loadInvocationSection() {
  const source = await readFile(new URL('../src/Layout.jsx', import.meta.url), 'utf8');
  const start = source.indexOf('          const SKIP_DEDUP = new Set(');
  const stopMarker = '          const result = await p;';
  const end = source.indexOf(stopMarker, start);
  assert.ok(start >= 0 && end > start, 'Layout dedup section must exist');
  const body = source.slice(start, end + stopMarker.length) + '\nreturn result;';
  return new (Object.getPrototypeOf(async function () {}).constructor)('functionsModule','functionName','params','origInvoke',body);
}

test('concurrent distinct nested filters do not share a function response', async () => {
  const invoke = await loadInvocationSection(); const module = {}; const pending = [];
  const transport = (_name, payload) => new Promise(resolve => pending.push({payload,resolve}));
  const a={group_id:'group-a',entities:[{entityName:'Cliente',filter:{ativo:true}}]};
  const b={group_id:'group-a',entities:[{entityName:'Fornecedor',filter:{ativo:false}}]};
  const first=invoke(module,'countEntities',a,transport), second=invoke(module,'countEntities',b,transport);
  assert.equal(pending.length,2, 'different nested requests must both reach transport');
  pending[0].resolve('clientes');pending[1].resolve('fornecedores');
  assert.deepEqual(await Promise.all([first,second]),['clientes','fornecedores']);
});

test('counts are independent even when a matching request is in flight', async () => {
  const invoke = await loadInvocationSection(); const module = {}; const pending=[];
  const transport=()=>new Promise(resolve=>pending.push(resolve));
  const payload={group_id:'group-a',entities:[{entityName:'Cliente',filter:{}}]};
  const first=invoke(module,'countEntities',payload,transport), second=invoke(module,'countEntities',payload,transport);
  assert.equal(pending.length,2, 'count response must not be reused across sessions or permissions');
  pending[0](1);pending[1](2);assert.deepEqual(await Promise.all([first,second]),[1,2]);
});

test('other nested function payloads retain distinct filters during deduplication', async () => {
  const invoke=await loadInvocationSection();const module={};const pending=[];
  const transport=(_name,payload)=>new Promise(resolve=>pending.push({payload,resolve}));
  const first=invoke(module,'entityListSorted',{filter:{ativo:true},group_id:'group-a'},transport);
  const second=invoke(module,'entityListSorted',{filter:{ativo:false},group_id:'group-a'},transport);
  assert.equal(pending.length,2,'distinct nested filters must not share a response');
  pending[0].resolve('active');pending[1].resolve('inactive');assert.deepEqual(await Promise.all([first,second]),['active','inactive']);
});

test('other identical function payloads still share one in-flight request', async () => {
  const invoke=await loadInvocationSection();const module={};const pending=[];
  const transport=()=>new Promise(resolve=>pending.push(resolve));
  const payload={group_id:'group-a',filter:{ativo:true}};
  const first=invoke(module,'entityListSorted',payload,transport),second=invoke(module,'entityListSorted',payload,transport);
  assert.equal(pending.length,1);pending[0]('ok');assert.deepEqual(await Promise.all([first,second]),['ok','ok']);
});

test('Layout recreates the window provider only when the active operator or tenant scope changes', async () => {
  const source = await readFile(new URL('../src/Layout.jsx', import.meta.url), 'utf8');
  const expression = source.match(/const windowScope = (JSON\.stringify\(\[[\s\S]*?\]\));/)?.[1];
  assert.ok(expression);
  const key = new Function('user', 'contexto', 'grupoAtual', 'empresaAtual', `return ${expression};`);
  const actor = { id: 'actor-a' };
  const group = { id: 'group-a' };
  const company = { id: 'company-a', group_id: 'group-a' };
  const active = key(actor, 'empresa', group, company);
  assert.equal(key({ ...actor, full_name: 'Novo nome' }, 'empresa', { ...group }, { ...company }), active);
  assert.equal(key(actor, 'empresa', null, company), active);
  assert.notEqual(key({ id: 'actor-b' }, 'empresa', group, company), active);
  assert.notEqual(key(actor, 'empresa', { id: 'group-b' }, company), active);
  assert.notEqual(key(actor, 'empresa', group, { ...company, id: 'company-b' }), active);
  assert.notEqual(key(actor, 'grupo', group, null), active);
  assert.notEqual(key(null, 'empresa', null, null), active);
  assert.match(source, /<WindowProvider key=\{windowScope\}>\{content\}<\/WindowProvider>/);
});
