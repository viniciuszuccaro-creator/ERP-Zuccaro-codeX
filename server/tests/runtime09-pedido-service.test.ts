import assert from 'node:assert/strict';
import test from 'node:test';
import { InMemoryAuditRepository } from '../src/audit/auditRepository.js';
import type { RequestContext } from '../src/audit/types.js';
import { InMemoryRbacGuard } from '../src/db/rbacGuard.js';
import { InMemoryTenantGuard } from '../src/db/tenantGuard.js';
import { InMemoryOrcamentoRepository } from '../src/repositories/inMemoryOrcamentoRepository.js';
import { InMemoryPedidoRepository } from '../src/repositories/inMemoryPedidoRepository.js';
import type { OrcamentoCreate } from '../src/repositories/orcamentoTypes.js';
import type { PedidoCreate } from '../src/repositories/pedidoTypes.js';
import { PedidoService } from '../src/services/pedidoService.js';

const groupId='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',empresaId='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',actorId='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const clienteEmpresaId='11111111-1111-4111-8111-111111111111',clienteId='12111111-1111-4111-8111-111111111111',condicaoId='22222222-2222-4222-8222-222222222222',produtoId='33333333-3333-4333-8333-333333333333',unidadeId='44444444-4444-4444-8444-444444444444';
const ctx:RequestContext={requestId:'req-pedido',actorId,actorEmail:'synthetic@example.invalid',groupId,empresaId};
const direct:PedidoCreate={cliente_empresa_id:clienteEmpresaId,condicao_pagamento_id:condicaoId,tipo_operacao:'ENTREGA',data_entrega_solicitada:'2027-03-10T00:00:00.000Z',itens:[{produto_id:produtoId,unidade_id:unidadeId,descricao:'Produto sintetico',unidade_sigla:'UN',quantidade:'2',preco_unitario:'10',desconto:'0',requer_producao:true}]};
const quote:OrcamentoCreate={cliente_empresa_id:clienteEmpresaId,condicao_pagamento_id:condicaoId,validade_em:'2027-02-10T00:00:00.000Z',itens:[{produto_id:produtoId,unidade_id:unidadeId,descricao:'Produto sintetico',unidade_sigla:'UN',quantidade:'2',preco_unitario:'10',desconto:'0'}]};

function fixture(local: unknown = { id: 'local', ativo: true }) {
  const repo=new InMemoryPedidoRepository(),orcamentos=new InMemoryOrcamentoRepository(),audit=new InMemoryAuditRepository(),tenant=new InMemoryTenantGuard(),rbac=new InMemoryRbacGuard();
  tenant.link(empresaId,groupId);
  rbac.link({actorId,groupId,permissions:{Comercial:{pedido: ['visualizar','criar', 'aprovar','editar','cancelar','converter-pedido','alterar-status']}}});
  const service=new PedidoService(repo,orcamentos,audit,tenant,rbac,
    {
      getEmpresaLinkById:async()=>({id:clienteEmpresaId,cliente_id:clienteId,ativo:true,bloqueado:false,habilitado_operacao:true} as never),
      getEmpresaLink:async(_scope: unknown, requestedClienteId: string)=>(
        requestedClienteId===clienteId
          ? ({id:clienteEmpresaId,cliente_id:clienteId,ativo:true,bloqueado:false,habilitado_operacao:true} as never)
          : null
      ),
    },
    {getById:async()=>({id:produtoId,ativo:true,unidade_medida_id:unidadeId} as never)},
    {getById:async()=>({id:unidadeId,ativo:true} as never)},
    {get:async()=>({id:condicaoId,ativo:true} as never)},
    {get:async()=>local as never},
    {get:async()=>({id:'obra',ativo:true} as never)},
    {get:async()=>({id:'tabela',ativo:true} as never)},
    {resolveSalePrice:async()=>({preco:'10.000000',tabela_preco_id:'tabela'})},
  );
  return {service,repo,orcamentos,audit,rbac,tenant};
}

test('PedidoService cria lista consulta atualiza e audita sem aceitar total do cliente',async()=>{const f=fixture();const created=await f.service.create(ctx,direct);assert.equal(created.total,'20.000000');await assert.rejects(f.service.create(ctx,{...direct,total:'999'}),/Invalid Pedido payload/);assert.equal((await f.service.list(ctx)).meta.total,1);assert.equal((await f.service.get(ctx,created.id)).id,created.id);const updated=await f.service.update(ctx,created.id,{...direct,itens:[{...direct.itens[0],quantidade:'3'}]});assert.equal(updated.numero,created.numero);assert.equal(updated.total,'30.000000');assert.deepEqual((await f.audit.listByEntity('Pedido',created.id)).map(row=>row.action),['create','update']);});

test('Pedido validates complete active ENTREGA purpose and preserves selected local on reopen', async () => {
 const id='55555555-5555-4555-8555-555555555555';
 const local={id,ativo:true,endereco_incompleto:false,finalidades:[{ativo:true,finalidade:'ENTREGA'}]};
 for(const change of [{ativo:false},{endereco_incompleto:true},{endereco_incompleto:undefined},
  {finalidades:[{ativo:true,finalidade:'FISCAL'}]},{finalidades:[{ativo:false,finalidade:'ENTREGA'}]}]){
  const f=fixture({...local,...change});
  await assert.rejects(f.service.create(ctx,{...direct,cliente_local_id:id}),{code:'PEDIDO_LOCAL_INVALIDO'});
  assert.equal((await f.service.list(ctx)).meta.total,0);
 }
 const f=fixture(local); const order=await f.service.create(ctx,{...direct,cliente_local_id:id});
 assert.equal(order.cliente_local_id,id);
 assert.equal((await f.service.get(ctx,order.id)).cliente_local_id,id);
 const edited=await f.service.update(ctx,order.id,{...direct,cliente_local_id:id,observacoes:'Synthetic reopen'});
 assert.equal(edited.cliente_local_id,id);
});

test('Pedido direto reexecuta a mesma chave sem duplicar, mas rejeita payload divergente',async()=>{
  const f=fixture();
  const input={...direct,idempotency_key:'55555555-5555-4555-8555-555555555555'};
  const first=await f.service.create(ctx,input);
  const replay=await f.service.create({...ctx,requestId:'retry-after-lost-response'},input);
  assert.equal(replay.id,first.id);
  assert.equal((await f.repo.list({groupId,empresaId})).total,1);
  assert.equal((await f.audit.listByEntity('Pedido',first.id)).filter(row=>row.action==='create').length,1);
  f.rbac.link({actorId,groupId,permissions:{Comercial:{pedido:['criar']}}});
  assert.equal((await f.service.create({...ctx,requestId:'retry-create-only'},input)).id,first.id);
  const otherActor='eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  f.rbac.link({actorId:otherActor,groupId,permissions:{Comercial:{pedido:['criar']}}});
  await assert.rejects(f.service.create({...ctx,actorId:otherActor},input),(error:any)=>error.statusCode===409&&error.code==='PEDIDO_IDEMPOTENCY_CONFLICT');
  await assert.rejects(f.service.create(ctx,{...input,itens:[{...input.itens[0],quantidade:'3'}]}),(error:any)=>error.statusCode===409&&error.code==='PEDIDO_IDEMPOTENCY_CONFLICT');
  assert.equal((await f.repo.list({groupId,empresaId})).total,1);
  await assert.rejects(f.service.create({...ctx,actorId:'dddddddd-dddd-4ddd-8ddd-dddddddddddd'},input),(error:any)=>error.statusCode===403);
  f.rbac.link({actorId,groupId,permissions:{Comercial:{pedido:['editar']}}});
  await assert.rejects(f.service.update(ctx,first.id,input),(error:any)=>error.statusCode===422);
});

test('cinco retries concorrentes da mesma intenção geram um Pedido e uma auditoria',async()=>{
  const f=fixture();
  const input={...direct,idempotency_key:'66666666-6666-4666-8666-666666666666'};
  const results=await Promise.all(Array.from({length:5},(_,index)=>f.service.create({...ctx,requestId:`parallel-${index}`},input)));
  assert.equal(new Set(results.map(row=>row.id)).size,1);
  assert.equal((await f.repo.list({groupId,empresaId})).total,1);
  assert.equal((await f.audit.listByEntity('Pedido',results[0].id)).filter(row=>row.action==='create').length,1);
});

test('conversao Orcamento Pedido e transacional idempotente e preserva snapshots',async()=>{const f=fixture();const original=await f.orcamentos.create({groupId,empresaId},quote);const order=await f.service.convert(ctx,original.id,{tipo_operacao:'RETIRADA',data_entrega_solicitada:'2027-03-10T00:00:00.000Z'});assert.equal(order.orcamento_id,original.id);assert.equal(order.numero,'00000001');assert.equal(order.total,original.total);assert.equal(order.itens[0].descricao,original.itens[0].descricao);assert.equal((await f.orcamentos.get({groupId,empresaId},original.id))?.status,'EM_ABERTO');await assert.rejects(f.service.convert(ctx,original.id,{tipo_operacao:'RETIRADA',data_entrega_solicitada:'2027-03-10T00:00:00.000Z'}),(error:any)=>error.statusCode===409&&error.code==='ORCAMENTO_ALREADY_CONVERTED');assert.equal((await f.repo.list({groupId,empresaId})).total,1);});

test('workflow Pedido bloqueia transicoes invalidas e registra historico Finalizado',async()=>{const f=fixture();const order=await f.service.create(ctx,direct);await assert.rejects(f.service.transition(ctx,order.id,'FINALIZADO'),(error:any)=>error.statusCode===409);await f.service.transition(ctx,order.id,'EM_PRODUCAO');await f.service.transition(ctx,order.id,'PRONTO_ENTREGA');const final=await f.service.transition(ctx,order.id,'FINALIZADO');assert.equal(final.status,'FINALIZADO');assert.deepEqual((await f.service.history(ctx,order.id)).map(row=>row.status_novo),['EM_ABERTO','EM_PRODUCAO','PRONTO_ENTREGA','FINALIZADO']);await assert.rejects(f.service.cancel(ctx,order.id,'cancelar'),(error:any)=>error.statusCode===409);});

test('PedidoService falha fechado em tenant e RBAC',async()=>{const f=fixture();await assert.rejects(f.service.list({...ctx,actorId:'dddddddd-dddd-4ddd-8ddd-dddddddddddd'}),(error:any)=>error.statusCode===403);await assert.rejects(f.service.list({...ctx,empresaId:'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'}));await assert.rejects(f.service.get(ctx,'invalido'),(error:any)=>error.statusCode===400);});
test('Pedido revalida criar editar status cancelar e conversao sem efeitos quando permissao muda',async()=>{
 for(const action of ['criar','editar','alterar-status','cancelar','converter-pedido'])for(const revokeAt of [2,3]){
  const f=fixture(),order=await f.service.create(ctx,direct),original=await f.orcamentos.create({groupId,empresaId},quote);
  const before={orders:await f.repo.list({groupId,empresaId}),history:await f.repo.history({groupId,empresaId},order.id),audit:await f.audit.listByEntity('Pedido',order.id)};
  const allowed=f.rbac.assertAllowed.bind(f.rbac);let calls=0;
  f.rbac.assertAllowed=async(...args:any[])=>{if(args[3]===action&&++calls===revokeAt)throw Object.assign(Error('synthetic revoked permission'),{code:'PERMISSION_DENIED'});return(allowed as any)(...args);};
  const run=()=>action==='criar'?f.service.create(ctx,direct):action==='editar'?f.service.update(ctx,order.id,direct):action==='alterar-status'?f.service.transition(ctx,order.id,'EM_PRODUCAO'):action==='cancelar'?f.service.cancel(ctx,order.id,'Synthetic cancellation'):f.service.convert(ctx,original.id,{tipo_operacao:'RETIRADA',data_entrega_solicitada:direct.data_entrega_solicitada});
  await assert.rejects(run,e=>e.code==='PERMISSION_DENIED');assert.equal(calls,revokeAt);
  assert.deepEqual({orders:await f.repo.list({groupId,empresaId}),history:await f.repo.history({groupId,empresaId},order.id),audit:await f.audit.listByEntity('Pedido',order.id)},before);
  f.rbac.assertAllowed=allowed;assert.equal((await f.service.create(ctx,direct)).numero,'00000002');
 }
});
test('Pedido captura tenant e ator antes da espera sem seguir alteracao do chamador',async()=>{
 const f=fixture(),caller={...ctx},transaction=f.repo.withTransaction.bind(f.repo);
 f.repo.withTransaction=fn=>transaction(async tx=>{caller.groupId='eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';caller.actorId='dddddddd-dddd-4ddd-8ddd-dddddddddddd';return fn(tx);});
 const order=await f.service.create(caller,direct);assert.equal(order.group_id,ctx.groupId);assert.equal(order.vendedor_id,ctx.actorId);
 assert.equal((await f.audit.listByEntity('Pedido',order.id))[0].actorId,ctx.actorId);
});

test('Pedido get/list/history nao promovem ator trocado durante espera de tenant', async () => {
  for (const method of ['get', 'list', 'history'] as const) {
    const f = fixture();
    const row = await f.service.create(ctx, direct);
    const caller = { ...ctx, actorId: '99999999-9999-4999-8999-999999999999' };
    const pending = method === 'get' ? f.service.get(caller, row.id)
      : method === 'list' ? f.service.list(caller) : f.service.history(caller, row.id);
    caller.actorId = ctx.actorId;
    await assert.rejects(pending, error => error instanceof Error
      && 'code' in error && error.code === 'PERMISSION_DENIED', method);
    assert.equal((await f.repo.list({ groupId, empresaId })).total, 1);
    assert.equal((await f.audit.listByEntity('Pedido', row.id)).length, 1);
  }
});

test('Pedido reabertura lista e historico preservam contexto capturado', async () => {
  const f = fixture();
  const row = await f.service.create(ctx, direct);
  const caller = { ...ctx };
  const pendingGet = f.service.get(caller, row.id);
  const pendingList = f.service.list(caller);
  const pendingHistory = f.service.history(caller, row.id);
  caller.groupId = '99999999-9999-4999-8999-999999999999';
  caller.empresaId = caller.groupId;
  caller.actorId = caller.groupId;
  const [reopened, page, history] = await Promise.all([pendingGet, pendingList, pendingHistory]);
  assert.equal(reopened.id, row.id);
  assert.equal(page.data[0].id, row.id);
  assert.equal(history[0].status_novo, 'EM_ABERTO');
});

test('Pedido exige motivo explicito de cancelamento sem efeitos em tentativas invalidas', async()=>{
  const f=fixture(), order=await f.service.create(ctx,direct);
  const scope={groupId,empresaId};
  const snapshot=async()=>({row:await f.service.get(ctx,order.id),history:await f.repo.history(scope,order.id),audit:await f.audit.listByEntity('Pedido',order.id)});
  const before=await snapshot();
  for(const motivo of [undefined,null,'','  ','ab',' x ',123,{},'a'.repeat(501)]){
    await assert.rejects(f.service.cancel(ctx,order.id,motivo),(error:any)=>error.statusCode===422&&error.code==='VALIDATION_ERROR');
    assert.deepEqual(await snapshot(),before);
  }
  const cancelled=await f.service.cancel(ctx,order.id,'Cancelamento solicitado em teste');
  assert.equal(cancelled.status,'CANCELADO');
  assert.deepEqual(cancelled.itens,order.itens);
  assert.equal(cancelled.numero,order.numero);
  assert.deepEqual((await f.audit.listByEntity('Pedido',order.id)).map(row=>row.action),['create','change_status']);
  await assert.rejects(f.service.cancel(ctx,order.id,'Cancelamento repetido'),(error:any)=>error.statusCode===409);
});

test('Pedido.list por clienteId resolve vínculo sem Cadastros.cliente_empresa e pagina', async () => {
  const f = fixture();
  await f.service.create(ctx, direct);
  await f.service.create(ctx, { ...direct, itens: [{ ...direct.itens[0], quantidade: '1' }] });
  const page = await f.service.list(ctx, { clienteId, limit: 1, offset: 0 });
  assert.equal(page.meta.total, 2);
  assert.equal(page.data.length, 1);
  assert.equal(page.meta.hasMore, true);
  const page2 = await f.service.list(ctx, { clienteId, limit: 1, offset: 1 });
  assert.equal(page2.data.length, 1);
  assert.equal(page2.meta.hasMore, false);
  assert.notEqual(page.data[0].id, page2.data[0].id);
  const empty = await f.service.list(ctx, { clienteId: '99999999-9999-4999-8999-999999999999' });
  assert.equal(empty.meta.total, 0);
  assert.deepEqual(empty.data, []);
  // Fixture RBAC só tem Comercial.pedido — list por clienteId não exige cliente_empresa.
  await assert.rejects(
    f.service.list(ctx, { clienteId, clienteEmpresaId }),
    (error: any) => error.statusCode === 422,
  );
});

test('Pedido.list por clienteId preserva histórico quando vínculo ClienteEmpresa está inativo', async () => {
  let linkAtivo = true;
  const repo = new InMemoryPedidoRepository();
  const orcamentos = new InMemoryOrcamentoRepository();
  const audit = new InMemoryAuditRepository();
  const tenant = new InMemoryTenantGuard();
  const rbac = new InMemoryRbacGuard();
  tenant.link(empresaId, groupId);
  rbac.link({ actorId, groupId, permissions: { Comercial: { pedido: ['visualizar', 'criar', 'editar', 'cancelar', 'alterar-status'] } } });
  const service = new PedidoService(
    repo,
    orcamentos,
    audit,
    tenant,
    rbac,
    {
      getEmpresaLinkById: async () =>
        ({ id: clienteEmpresaId, cliente_id: clienteId, ativo: linkAtivo, bloqueado: false, habilitado_operacao: true } as never),
      getEmpresaLink: async (_scope: unknown, requestedClienteId: string) =>
        (requestedClienteId === clienteId
          ? ({ id: clienteEmpresaId, cliente_id: clienteId, ativo: linkAtivo, bloqueado: false, habilitado_operacao: true } as never)
          : null),
    },
    { getById: async () => ({ id: produtoId, ativo: true, unidade_medida_id: unidadeId } as never) },
    { getById: async () => ({ id: unidadeId, ativo: true } as never) },
    { get: async () => ({ id: condicaoId, ativo: true } as never) },
    { get: async () => ({ id: 'local', ativo: true } as never) },
    { get: async () => ({ id: 'obra', ativo: true } as never) },
    { get: async () => ({ id: 'tabela', ativo: true } as never) },
    { resolveSalePrice: async () => ({ preco: '10.000000', tabela_preco_id: 'tabela' }) },
  );
  const created = await service.create(ctx, direct);
  assert.equal((await service.list(ctx, { clienteId })).meta.total, 1);
  linkAtivo = false;
  const afterSoft = await service.list(ctx, { clienteId });
  assert.equal(afterSoft.meta.total, 1);
  assert.equal(afterSoft.data[0].id, created.id);
  // Create com vínculo inativo continua bloqueado.
  await assert.rejects(
    service.create(ctx, { ...direct, itens: [{ ...direct.itens[0], quantidade: '1' }] }),
    (error: any) => error.statusCode === 422 && error.code === 'PEDIDO_CLIENTE_INVALIDO',
  );
  // Update/edição indevida também bloqueia com vínculo inativo.
  await assert.rejects(
    service.update(ctx, created.id, { ...direct, itens: [{ ...direct.itens[0], quantidade: '3' }] }),
    (error: any) => error.statusCode === 422 && error.code === 'PEDIDO_CLIENTE_INVALIDO',
  );
  // Ausência de vínculo → lista vazia (não amplia permissão).
  const semVinculo = await service.list(ctx, { clienteId: '99999999-9999-4999-8999-999999999999' });
  assert.equal(semVinculo.meta.total, 0);
  assert.deepEqual(semVinculo.data, []);
  // Outro tenant/empresa: fail-closed (sem acesso cruzado ao histórico).
  await assert.rejects(
    service.list({ ...ctx, empresaId: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee' }, { clienteId }),
  );
});

test('Pedido summary preserves exact metadata and rejects invalid filters before reading orders', async () => {
  const f = fixture();
  const period = { periodoInicio: '2040-01-01T00:00:00.000Z', periodoFim: '2040-02-01T00:00:00.000Z', incluirResumo: 'true', excluirCancelados: 'true' };
  let calls = 0; let filters: unknown;
  f.repo.list = async (_scope, _limit, _offset, _executor, received) => {
    calls++; filters = received;
    return { rows: [], total: 201, resumo: { valor_total: '0.000201', ticket_medio: '0.000001' } };
  };
  const result = await f.service.list(ctx, period);
  assert.equal(calls, 1);
  assert.equal(result.meta.total, 201);
  assert.equal(result.meta.resumo?.quantidade, 201);
  assert.equal(result.meta.resumo?.valor_total, '0.000201');
  assert.equal(result.meta.resumo?.ticket_medio, '0.000001');
  assert.equal(result.meta.resumo?.natureza, 'valor_de_pedidos');
  assert.deepEqual(filters, { search: undefined, status: undefined, clienteEmpresaId: undefined, tipoOperacao: undefined,
    periodoInicio: period.periodoInicio, periodoFim: period.periodoFim, incluirResumo: true, excluirCancelados: true });
  for (const invalid of [
    { incluirResumo: true }, { ...period, periodoFim: undefined }, { ...period, periodoInicio: 'not-a-date' },
    { ...period, periodoFim: period.periodoInicio }, { ...period, incluirResumo: 'maybe' },
    { ...period, excluirCancelados: ['true'] }, { ...period, periodoInicio: ['2040-01-01'] },
  ]) {
    await assert.rejects(f.service.list(ctx, invalid), error => error instanceof Error && 'code' in error && error.code === 'VALIDATION_ERROR');
  }
  assert.equal(calls, 1, 'invalid report filters must never fall back to a wide order read');
});

test('Pedido summary reports missing source instead of zero, and revalidates permission after read', async () => {
  const period = { periodoInicio: '2040-01-01T00:00:00.000Z', periodoFim: '2040-02-01T00:00:00.000Z', incluirResumo: true };
  const absent = fixture();
  await assert.rejects(absent.service.list(ctx, period), { code: 'PEDIDO_RESUMO_UNAVAILABLE', statusCode: 503 });
  const f = fixture();
  const caller = { ...ctx };
  f.repo.list = async () => {
    caller.groupId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
    caller.actorId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
    f.rbac.link({ actorId, groupId, permissions: { Comercial: { pedido: [] } } });
    return { rows: [], total: 0, resumo: { valor_total: '0.000000', ticket_medio: '0.000000' } };
  };
  await assert.rejects(f.service.list(caller, period), { code: 'PERMISSION_DENIED' });
  await assert.rejects(f.service.list({ ...ctx, empresaId: null }, period), { code: 'EMPRESA_ID_REQUIRED' });
  assert.equal((await f.audit.listByEntity('Pedido', 'unwritten')).length, 0);
});

test('Pedido Group summary: exact weighted totals, no page reads, frozen caller and canonical detail', async () => {
  const f = fixture(); const second='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  f.tenant.link(second,groupId);
  const caller: RequestContext={...ctx,empresaId:null,scopeType:'grupo'};
  const ids=[empresaId,second]; let activeCompany=''; let reads=0; let snapshots=0;
  const executor={query:async(sql:string,params?:unknown[])=>{
    assert.doesNotMatch(sql,/^\s*(INSERT|UPDATE|DELETE)/i);
    if(params?.length===2)activeCompany=String(params[1]);
    return {rows:[],command:'SELECT',rowCount:0,oid:0,fields:[]};
  }};
  Object.assign(f.repo,{withTransaction:async(fn:(q?:typeof executor)=>Promise<unknown>,options?:{readOnlySnapshot?:true})=>{
    assert.equal(options?.readOnlySnapshot,true); snapshots++;return fn(executor);
  }});
  f.repo.list=async(scope,limit,offset,q,filters)=>{
    assert.equal(scope.groupId,groupId);assert.equal(scope.empresaId,activeCompany);
    assert.equal(limit,0);assert.equal(offset,0);assert.equal(q,executor);
    assert.equal(filters?.incluirResumo,true);assert.equal(filters?.excluirCancelados,true);
    reads++;caller.groupId='eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
    return scope.empresaId===empresaId
      ? {rows:[],total:201,resumo:{valor_total:'0.000201',ticket_medio:'0.000001'}}
      : {rows:[],total:2,resumo:{valor_total:'0.000007',ticket_medio:'0.000004'}};
  };
  const period={limit:0,offset:0,incluirResumo:true,excluirCancelados:true,periodoInicio:'2040-01-01T00:00:00Z',periodoFim:'2040-02-01T00:00:00Z'};
  const result=await f.service.list(caller,period,undefined,false,async()=>ids);
  assert.deepEqual(result.data,[]);assert.equal(result.meta.modo,'somente_resumo');
  assert.equal(result.meta.total,203);assert.equal(result.meta.hasMore,false);
  assert.equal(result.meta.resumo?.valor_total,'0.000208');
  assert.equal(result.meta.resumo?.ticket_medio,'0.000001','weighted total/count, never average of company averages');
  assert.equal(result.meta.resumo?.escopo,'grupo');assert.equal(result.meta.resumo?.consistencia,'snapshot_unico');
  assert.deepEqual(result.meta.resumo?.empresas?.map(r=>r.empresa_id).sort(),ids.sort());
  assert.equal(reads,2);assert.equal(snapshots,1);assert.equal((await f.audit.listByEntity('Pedido','unused')).length,0);
});

test('Pedido Group summary: missing verified source, invalid filters and company-only or foreign profiles fail closed', async () => {
  const f=fixture();const group={...ctx,empresaId:null,scopeType:'grupo' as const};
  const options={limit:0,incluirResumo:true,periodoInicio:'2040-01-01T00:00:00Z',periodoFim:'2040-02-01T00:00:00Z'};
  await assert.rejects(f.service.list(group,options),{code:'PEDIDO_RESUMO_UNAVAILABLE'});
  for(const bad of [{...options,offset:1},{...options,offset:-1},{...options,periodoFim:undefined},{...options,status:'forged'},{...options,excluirCancelados:'maybe'}]){
    await assert.rejects(f.service.list(group,bad,undefined,false,async()=>[]),{code:'VALIDATION_ERROR'});
  }
  await assert.rejects(f.service.list(group,options,undefined,false,async()=>Array(101).fill(empresaId)),{code:'PEDIDO_RESUMO_UNAVAILABLE'});
  f.rbac.link({actorId,groupId,empresaId,permissions:{Comercial:{pedido:['visualizar']}}});
  await assert.rejects(f.service.list(group,options,undefined,false,async()=>[empresaId]),{code:'PERMISSION_DENIED'});
  await assert.rejects(f.service.list({...group,groupId:'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'},options,undefined,false,async()=>[]),{code:'PERMISSION_DENIED'});
});

test('Pedido Group summary: post-snapshot permission revocation and changed company set discard the result', async () => {
  for(const revoked of [true,false]){
    const f=fixture(); const group={...ctx,empresaId:null,scopeType:'grupo' as const};
    let done=false;
    const executor={query:async()=>({rows:[],command:'SELECT',rowCount:0,oid:0,fields:[]})};
    Object.assign(f.repo,{withTransaction:async(fn:(q?:typeof executor)=>Promise<unknown>)=>{
      const result=await fn(executor);done=true;
      if(revoked)f.rbac.link({actorId,groupId,permissions:{Comercial:{pedido:[]}}});
      return result;
    }});
    f.repo.list=async()=>({rows:[],total:0,resumo:{valor_total:'0.000000',ticket_medio:'0.000000'}});
    const options={limit:0,incluirResumo:true,periodoInicio:'2040-01-01T00:00:00Z',periodoFim:'2040-02-01T00:00:00Z'};
    await assert.rejects(f.service.list(group,options,undefined,false,async()=>done?[]:[empresaId]),
      {code:revoked?'PERMISSION_DENIED':'PEDIDO_SCOPE_CHANGED'});
  }
});

test('conversão preserva Produção e a modalidade final do orçamento', async () => {
  for (const [tipo, pronto] of [['ENTREGA', 'PRONTO_ENTREGA'], ['RETIRADA', 'PRONTO_RETIRADA']] as const) {
    const localId = '55555555-5555-4555-8555-555555555555';
    const f = fixture({ id: localId, ativo: true, endereco_incompleto: false,
      finalidades: [{ ativo: true, finalidade: 'ENTREGA' }] });
    const delivery = tipo === 'ENTREGA' ? { cliente_local_id: localId } : {};
    const scope = { groupId, empresaId };
    const created = await f.orcamentos.create(scope, {
      ...quote,
      itens: [{ ...quote.itens[0], requer_producao: true }],
    });
    assert.equal((await f.orcamentos.get(scope, created.id))?.itens[0].requer_producao, true);
    const order = await f.service.convert(ctx, created.id, {
      tipo_operacao: tipo,
      ...delivery,
      data_entrega_solicitada: direct.data_entrega_solicitada,
    });
    assert.equal(order.tipo_operacao, tipo);
    assert.equal(order.itens[0].requer_producao, true);
    for (const requer_producao of [false, undefined]) {
      const edited = await f.service.update(ctx, order.id, {
        ...direct,
        orcamento_id: created.id,
        tipo_operacao: tipo,
        ...delivery,
        itens: [{ ...quote.itens[0], preco_unitario: order.itens[0].preco_unitario, requer_producao }],
      });
      assert.equal(edited.itens[0].requer_producao, true);
    }
    assert.equal((await f.service.get(ctx, order.id)).itens[0].requer_producao, true);
    await assert.rejects(f.service.transition(ctx, order.id, pronto), { statusCode: 409 });
    await f.service.transition(ctx, order.id, 'EM_PRODUCAO');
    assert.equal((await f.service.transition(ctx, order.id, pronto)).status, pronto);
  }
});
