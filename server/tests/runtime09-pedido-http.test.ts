import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.ts';
import { loadConfig } from '../src/config/env.ts';
import { createDbClient } from '../src/db/client.ts';
import { InMemoryRbacGuard } from '../src/db/rbacGuard.ts';
import { InMemoryTenantGuard } from '../src/db/tenantGuard.ts';

const groupId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const empresaId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const otherEmpresaId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const actorId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const deniedActorId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const clienteEmpresaId = '11111111-1111-4111-8111-111111111111';
const clienteId = '12111111-1111-4111-8111-111111111111';
const condicaoId = '22222222-2222-4222-8222-222222222222';
const produtoId = '33333333-3333-4333-8333-333333333333';
const unidadeId = '44444444-4444-4444-8444-444444444444';

const pedidoPayload = {
  cliente_empresa_id: clienteEmpresaId,
  condicao_pagamento_id: condicaoId,
  tipo_operacao: 'ENTREGA',
  data_entrega_solicitada: '2027-03-10T00:00:00.000Z',
  observacoes: 'Pedido sintetico',
  itens: [{ produto_id: produtoId, unidade_id: unidadeId, descricao: 'Produto sintetico', unidade_sigla: 'UN', quantidade: '2', preco_unitario: '10', desconto: '0', requer_producao: true }],
};
const orcamentoPayload = {
  cliente_empresa_id: clienteEmpresaId,
  condicao_pagamento_id: condicaoId,
  validade_em: '2027-02-10T00:00:00.000Z',
  itens: [{ produto_id: produtoId, unidade_id: unidadeId, descricao: 'Produto sintetico', unidade_sigla: 'UN', quantidade: '2', preco_unitario: '10', desconto: '0' }],
};

function fixture(local: unknown = null) {
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'false' });
  const tenant = new InMemoryTenantGuard();
  tenant.link(empresaId, groupId);
  tenant.link(otherEmpresaId, groupId);
  const rbac = new InMemoryRbacGuard();
  const permissions = { Comercial: { pedido: ['visualizar', 'criar', 'aprovar', 'editar', 'cancelar', 'converter-pedido', 'alterar-status'], orcamento: ['visualizar', 'criar', 'aprovar', 'editar', 'cancelar'] } };
  rbac.link({ actorId, groupId, permissions });
  rbac.link({ actorId: deniedActorId, groupId, permissions: { Comercial: { pedido: [] } } });
  const runtime = createApp({ config, db: createDbClient(config), useMemory: true, tenantGuard: tenant, rbacGuard: rbac });
  const pedidoRefs = runtime.pedidoService as unknown as Record<string, unknown>;
  const orcamentoRefs = runtime.orcamentoService as unknown as Record<string, unknown>;
  const clientes = {
    getEmpresaLinkById: async () => ({ id: clienteEmpresaId, cliente_id: clienteId, ativo: true, bloqueado: false, habilitado_operacao: true }),
    getEmpresaLink: async (_scope: unknown, requestedClienteId: string) => (
      requestedClienteId === clienteId
        ? { id: clienteEmpresaId, cliente_id: clienteId, ativo: true, bloqueado: false, habilitado_operacao: true }
        : null
    ),
  };
  const produtos = { getById: async () => ({ id: produtoId, ativo: true, unidade_medida_id: unidadeId }) };
  const unidades = { getById: async () => ({ id: unidadeId, ativo: true }) };
  const condicoes = { get: async () => ({ id: condicaoId, ativo: true }) };
  const tabelaPrecoId = '99999999-9999-4999-8999-999999999999';
  const prices = { resolveSalePrice: async () => ({ preco: '10.000000', tabela_preco_id: tabelaPrecoId }) };
  const tabelas = { get: async (_scope: unknown, id: string) => (id === tabelaPrecoId ? { id: tabelaPrecoId, ativo: true } : null) };
  Object.assign(pedidoRefs, { clientes, produtos, unidades, condicoes, locais: { get: async () => local }, obras: { get: async () => null }, tabelas, prices });
  Object.assign(orcamentoRefs, { clientes, produtos, unidades, condicoes, tabelas, prices });
  return runtime;
}
function headers(overrides: Record<string, string> = {}) { return { 'content-type': 'application/json', 'x-group-id': groupId, 'x-empresa-id': empresaId, 'x-actor-id': actorId, ...overrides }; }
async function request(app: ReturnType<typeof createApp>['app'], path: string, init: RequestInit = {}) {
  const server = app.listen(0, '127.0.0.1'); await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address(); assert.ok(address && typeof address !== 'string');
  try { const response = await fetch(`http://127.0.0.1:${address.port}${path}`, init); return { status: response.status, body: await response.json() as any }; }
  finally { await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); }
}

test('HTTP Pedido executa ciclo tenant-scoped com historico e auditoria', async () => {
  const runtime = fixture();
  const created = await request(runtime.app, '/api/v1/pedidos', { method: 'POST', headers: headers(), body: JSON.stringify(pedidoPayload) });
  assert.equal(created.status, 201); assert.equal(created.body.data.total, '20.000000'); const id = created.body.data.id;
  const listed = await request(runtime.app, '/api/v1/pedidos?limit=1&offset=0&status=EM_ABERTO', { headers: headers() });
  assert.equal(listed.status, 200); assert.deepEqual(listed.body.meta, { limit: 1, offset: 0, total: 1, hasMore: false });
  assert.equal((await request(runtime.app, `/api/v1/pedidos/${id}`, { headers: headers() })).status, 200);
  const updated = await request(runtime.app, `/api/v1/pedidos/${id}`, { method: 'PATCH', headers: headers(), body: JSON.stringify({ ...pedidoPayload, itens: [{ ...pedidoPayload.itens[0], quantidade: '3' }] }) });
  assert.equal(updated.status, 200); assert.equal(updated.body.data.numero, created.body.data.numero); assert.equal(updated.body.data.total, '30.000000');
  for (const status of ['EM_PRODUCAO', 'PRONTO_ENTREGA', 'FINALIZADO']) assert.equal((await request(runtime.app, `/api/v1/pedidos/${id}/status`, { method: 'POST', headers: headers(), body: JSON.stringify({ status }) })).status, 200);
  const history = await request(runtime.app, `/api/v1/pedidos/${id}/historico`, { headers: headers() });
  assert.deepEqual(history.body.data.map((row: { status_novo: string }) => row.status_novo), ['EM_ABERTO', 'EM_PRODUCAO', 'PRONTO_ENTREGA', 'FINALIZADO']);
  assert.deepEqual((await runtime.auditRepo.listByEntity('Pedido', id)).map((entry) => entry.action), ['create', 'update', 'change_status', 'change_status', 'change_status']);
});

test('HTTP Pedido repete chave da intenção sem segunda escrita e rejeita conflito', async () => {
  const runtime = fixture();
  const payload = { ...pedidoPayload, idempotency_key: '88888888-8888-4888-8888-888888888888' };
  const post = (body: unknown, customHeaders = headers()) => request(runtime.app, '/api/v1/pedidos', {
    method: 'POST', headers: customHeaders, body: JSON.stringify(body),
  });
  const first = await post(payload);
  const replay = await post(payload);
  assert.equal(first.status, 201);
  assert.equal(replay.status, 201);
  assert.equal(replay.body.data.id, first.body.data.id);
  assert.equal((await request(runtime.app, '/api/v1/pedidos?limit=10&offset=0', { headers: headers() })).body.meta.total, 1);
  assert.equal((await runtime.auditRepo.listByEntity('Pedido', first.body.data.id)).filter(row => row.action === 'create').length, 1);
  const changed = await post({ ...payload, itens: [{ ...payload.itens[0], quantidade: '3' }] });
  assert.equal(changed.status, 409);
  assert.equal(changed.body.error.code, 'PEDIDO_IDEMPOTENCY_CONFLICT');
  assert.equal((await post(payload, headers({ 'x-actor-id': deniedActorId }))).status, 403);
});

test('HTTP Pedido cancela sem exclusao e bloqueia repeticao', async () => {
  const runtime = fixture(); const created = await request(runtime.app, '/api/v1/pedidos', { method: 'POST', headers: headers(), body: JSON.stringify(pedidoPayload) }); const id = created.body.data.id;
  const cancelled = await request(runtime.app, `/api/v1/pedidos/${id}/cancelar`, { method: 'POST', headers: headers(), body: JSON.stringify({ motivo: 'Pedido cancelado em teste' }) });
  assert.equal(cancelled.status, 200); assert.equal(cancelled.body.data.status, 'CANCELADO'); assert.equal(cancelled.body.data.itens.length, 1);
  assert.equal((await request(runtime.app, `/api/v1/pedidos/${id}/cancelar`, { method: 'POST', headers: headers(), body: JSON.stringify({ motivo: 'Pedido cancelado em teste' }) })).status, 409);
});

test('HTTP converte Orcamento em Pedido uma unica vez', async () => {
  const runtime = fixture(); const quote = await request(runtime.app, '/api/v1/orcamentos', { method: 'POST', headers: headers(), body: JSON.stringify(orcamentoPayload) });
  const path = `/api/v1/orcamentos/${quote.body.data.id}/converter-pedido`; const conversion = { tipo_operacao: 'RETIRADA', data_entrega_solicitada: '2027-03-10T00:00:00.000Z' };
  const first = await request(runtime.app, path, { method: 'POST', headers: headers(), body: JSON.stringify(conversion) });
  assert.equal(first.status, 201); assert.equal(first.body.data.orcamento_id, quote.body.data.id); assert.equal(first.body.data.total, quote.body.data.total);
  const duplicate = await request(runtime.app, path, { method: 'POST', headers: headers(), body: JSON.stringify(conversion) });
  assert.equal(duplicate.status, 409); assert.equal(duplicate.body.error.code, 'ORCAMENTO_ALREADY_CONVERTED');
});

test('HTTP Pedido aplica RBAC fail-closed e isolamento entre empresas', async () => {
  const runtime = fixture();
  assert.equal((await request(runtime.app, '/api/v1/pedidos', { headers: headers({ 'x-actor-id': deniedActorId }) })).status, 403);
  const created = await request(runtime.app, '/api/v1/pedidos', { method: 'POST', headers: headers(), body: JSON.stringify(pedidoPayload) });
  const cross = await request(runtime.app, `/api/v1/pedidos/${created.body.data.id}`, { headers: headers({ 'x-empresa-id': otherEmpresaId }) });
  assert.equal(cross.status, 404); assert.equal(cross.body.error.code, 'PEDIDO_NOT_FOUND');
  const meta = await request(runtime.app, '/api/v1/meta'); assert.equal(meta.body.pedido.backendHttp, true); assert.equal(meta.body.pedido.frontendHttp, true);
});

test('HTTP Pedido exige motivo e preserva pedido historico e isolamento quando invalido', async()=>{
 const runtime=fixture();
 const created=await request(runtime.app,'/api/v1/pedidos',{method:'POST',headers:headers(),body:JSON.stringify(pedidoPayload)});
 assert.equal(created.status,201);const id=created.body.data.id,path=`/api/v1/pedidos/${id}/cancelar`;
 const read=async()=>({row:(await request(runtime.app,`/api/v1/pedidos/${id}`,{headers:headers()})).body.data,history:(await request(runtime.app,`/api/v1/pedidos/${id}/historico`,{headers:headers()})).body.data});
 const before=await read();
 for(const body of [{},{motivo:null},{motivo:''},{motivo:'  '},{motivo:'ab'},{motivo:9},{motivo:'a'.repeat(501)}]){
  const result=await request(runtime.app,path,{method:'POST',headers:headers(),body:JSON.stringify(body)});
  assert.equal(result.status,422);assert.deepEqual(await read(),before);
 }
 assert.equal((await request(runtime.app,path,{method:'POST',headers:headers({'x-actor-id':deniedActorId}),body:JSON.stringify({motivo:'Motivo sintetico'})})).status,403);
 assert.equal((await request(runtime.app,path,{method:'POST',headers:headers({'x-empresa-id':otherEmpresaId}),body:JSON.stringify({motivo:'Motivo sintetico'})})).status,404);
 assert.deepEqual(await read(),before);
 const cancelled=await request(runtime.app,path,{method:'POST',headers:headers(),body:JSON.stringify({motivo:'Motivo sintetico autorizado'})});
 assert.equal(cancelled.status,200);assert.equal(cancelled.body.data.status,'CANCELADO');
 assert.equal(cancelled.body.data.numero,before.row.numero);assert.deepEqual(cancelled.body.data.itens,before.row.itens);
 const after=await read();assert.deepEqual(after.history.map((row:any)=>row.status_novo),['EM_ABERTO','CANCELADO']);
 assert.equal(after.history[1].motivo,'Motivo sintetico autorizado');
});


test('HTTP conversão exige local para Entrega e permite Retirada sem local', async () => {
  const localId = '55555555-5555-4555-8555-555555555555';
  const { app } = fixture({ id: localId, ativo: true, endereco_incompleto: false,
    finalidades: [{ ativo: true, finalidade: 'ENTREGA' }] });
  const post = (path: string, payload: unknown) => request(app, path, {
    method: 'POST', headers: headers(), body: JSON.stringify(payload),
  });
  const quote = await post('/api/v1/orcamentos', orcamentoPayload);
  assert.equal(quote.status, 201);
  const path = `/api/v1/orcamentos/${quote.body.data.id}/converter-pedido`;
  const conversion = { tipo_operacao: 'ENTREGA', data_entrega_solicitada: '2027-03-10T00:00:00.000Z' };
  for (const local of [{}, { cliente_local_id: null }]) {
    const response = await post(path, { ...conversion, ...local });
    assert.equal(response.status, 422);
    assert.equal(response.body.error.code, 'PEDIDO_LOCAL_INVALIDO');
  }
  const listed = await request(app, '/api/v1/pedidos', { headers: headers() });
  assert.equal(listed.body.meta.total, 0);
  const delivered = await post(path, { ...conversion, cliente_local_id: localId });
  assert.equal(delivered.status, 201);
  assert.equal(delivered.body.data.cliente_local_id, localId);
  const edited = await request(app, `/api/v1/pedidos/${delivered.body.data.id}`, {
    method: 'PATCH', headers: headers(),
    body: JSON.stringify({ ...pedidoPayload, orcamento_id: quote.body.data.id }),
  });
  assert.equal(edited.status, 422);
  assert.equal(edited.body.error.code, 'PEDIDO_LOCAL_INVALIDO');
  const pickupQuote = await post('/api/v1/orcamentos', orcamentoPayload);
  const pickup = await post(`/api/v1/orcamentos/${pickupQuote.body.data.id}/converter-pedido`,
    { ...conversion, tipo_operacao: 'RETIRADA' });
  assert.equal(pickup.status, 201);
  assert.equal(pickup.body.data.cliente_local_id, null);
});

test('HTTP converte apenas a revisão conferida quando informada pelo cliente', async () => {
  const { app } = fixture();
  const write = (path: string, payload: unknown, method = 'POST') => request(app, path, {
    method, headers: headers(), body: JSON.stringify(payload),
  });
  const quote = await write('/api/v1/orcamentos', orcamentoPayload);
  assert.equal(quote.status, 201);
  const path = `/api/v1/orcamentos/${quote.body.data.id}`;
  const revisao = quote.body.data.revisao;
  const edited = await write(path, { ...orcamentoPayload, revisao,
    itens: [{ ...orcamentoPayload.itens[0], quantidade: '3', requer_producao: true }] }, 'PATCH');
  assert.equal(edited.status, 200);
  const conversion = { tipo_operacao: 'RETIRADA', data_entrega_solicitada: '2027-03-10T00:00:00.000Z' };
  const stale = await write(path + '/converter-pedido', { ...conversion, revisao });
  assert.equal(stale.status, 409);
  assert.equal(stale.body.error.code, 'ORCAMENTO_REVISAO_CONFLITO');
  assert.equal((await request(app, '/api/v1/pedidos', { headers: headers() })).body.meta.total, 0);
  const current = await write(path + '/converter-pedido', { ...conversion, revisao: edited.body.data.revisao });
  assert.equal(current.status, 201);
  assert.equal(current.body.data.itens[0].quantidade, '3.000000');
  assert.equal(current.body.data.itens[0].requer_producao, true);
});
