import type { StorageUploadRequest } from '../src/services/storagePort.ts';
import {entregaItemSchema,sumQty} from '../src/repositories/expedicaoTypes.ts';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { SupabaseStorageAdapter } from '../src/services/supabaseStorageAdapter.ts';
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

const entregaPayload = {
  pedido_numero: 'PED-SYN-001',
  cliente_nome: 'Cliente Sintetico',
  cidade: 'Campinas',
  tipo_frete: 'ENTREGA',
  data_entrega_solicitada: '2027-04-01T12:00:00.000Z',
  itens: [
    { descricao: 'Barra 3/8', unidade_sigla: 'UN', quantidade_pedida: '10' },
    { descricao: 'Barra 1/2', unidade_sigla: 'UN', quantidade_pedida: '5' },
  ],
  idempotency_key: 'entrega-syn-001',
};

const checklistSep = {
  conferiu_quantidade: true,
  conferiu_qualidade: true,
  conferiu_embalagem: true,
  conferiu_etiquetas: true,
  conferiu_documentos: true,
};

const checklistRom = {
  documentos_ok: true,
  veiculo_ok: true,
  carga_conferida: true,
  combustivel_ok: true,
};

function permissionsFull() {
  return {
    Expedicao: {
      entrega: ['visualizar', 'criar', 'editar', 'conferir', 'expedir', 'entregar', 'ocorrencia', 'cancelar'],
      romaneio: ['visualizar', 'criar', 'editar'],
      separacao: ['visualizar', 'criar', 'editar', 'conferir'],
    },
  };
}

function fixture(extra: Record<string, unknown> = {}) {
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'false' });
  const tenant = new InMemoryTenantGuard();
  tenant.link(empresaId, groupId);
  tenant.link(otherEmpresaId, groupId);
  const rbac = new InMemoryRbacGuard();
  rbac.link({ actorId, groupId, permissions: permissionsFull() });
  rbac.link({ actorId: deniedActorId, groupId, permissions: { Expedicao: { entrega: [], romaneio: [], separacao: [] } } });
  return createApp({
    config,
    db: createDbClient(config),
    useMemory: true,
    tenantGuard: tenant,
    rbacGuard: rbac,
    ...extra,
  });
}

function headers(overrides: Record<string, string> = {}) {
  return {
    'content-type': 'application/json',
    'x-group-id': groupId,
    'x-empresa-id': empresaId,
    'x-actor-id': actorId,
    ...overrides,
  };
}

async function request(app: ReturnType<typeof createApp>['app'], path: string, init: RequestInit = {}) {
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  try {
    const response = await fetch(`http://127.0.0.1:${address.port}${path}`, init);
    return { status: response.status, body: await response.json() as any };
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  }
}

async function seedPronto(runtime: ReturnType<typeof createApp>, key = 'seed-a') {
  const created = await request(runtime.app, '/api/v1/entregas', {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ ...entregaPayload, idempotency_key: key }),
  });
  assert.equal(created.status, 201);
  const id = created.body.data.id;
  const sep = await request(runtime.app, `/api/v1/entregas/${id}/separacao`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      confirmed: true,
      checklist: checklistSep,
      itens: [
        { descricao: 'Barra 3/8', unidade_sigla: 'UN', quantidade_pedida: '10', quantidade_separada: '10' },
        { descricao: 'Barra 1/2', unidade_sigla: 'UN', quantidade_pedida: '5', quantidade_separada: '5' },
      ],
      idempotency_key: `sep-${key}`,
    }),
  });
  assert.equal(sep.status, 201);
  assert.equal(sep.body.data.entrega.status, 'Pronto para Expedir');
  return { id, created: created.body.data, sep: sep.body.data };
}

// Camada: MOCK in-memory (useMemory=true) — ≠ PostgreSQL. Ver runtime11-expedicao-pglite.test.ts para PG.
test('HTTP Expedicao (mock in-memory): ciclo separacao → romaneio/despacho → parcial → total → historico + auditoria', async () => {
  const runtime = fixture();
  const { id } = await seedPronto(runtime, 'ciclo-1');

  const rom = await request(runtime.app, '/api/v1/romaneios', {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      confirmed: true,
      motorista_nome: 'Motorista Syn',
      veiculo: 'Truck Syn',
      placa: 'SYN1A23',
      checklist_saida: checklistRom,
      entregas_ids: [id],
      despachar: true,
      idempotency_key: 'rom-ciclo-1',
    }),
  });
  assert.equal(rom.status, 201);
  assert.equal(rom.body.data.reused, false);
  assert.equal(rom.body.data.pedidoSideEffect, 'reserved');
  assert.equal(rom.body.data.estoqueSideEffect, 'reserved');
  assert.equal(rom.body.data.entregas[0].status, 'Saiu para Entrega');

  const auditBeforeInvalidPhotos = await runtime.auditRepo.listByEntity('Entrega', id);
  for (const [modo, foto] of [
    ['total', 'local://foto.png'],
    ['parcial', 'sem-anexo'],
    ['total', 'https://example.test/foto-nao-confirmada.png'],
  ]) {
    const invalid = await request(runtime.app, `/api/v1/entregas/${id}/registrar`, {
      method: 'POST', headers: headers(),
      body: JSON.stringify({
        confirmed: true, modo,
        ...(modo === 'parcial' ? { quantidade_entregue: '7' } : {}),
        comprovante: { nome_recebedor: 'Recebedor', foto_comprovante: foto },
      }),
    });
    assert.equal(invalid.status, 422, `${modo}: a foto sem confirmação deve ser recusada`);
    const unchanged = await request(runtime.app, `/api/v1/entregas/${id}`, { headers: headers() });
    assert.equal(unchanged.body.data.status, 'Saiu para Entrega');
    assert.equal(unchanged.body.data.comprovante_entrega.foto_comprovante, undefined);
    assert.deepEqual(await runtime.auditRepo.listByEntity('Entrega', id), auditBeforeInvalidPhotos);
  }

  const parcial = await request(runtime.app, `/api/v1/entregas/${id}/registrar`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      confirmed: true,
      modo: 'parcial',
      quantidade_entregue: '7',
      comprovante: { nome_recebedor: 'Recebedor', documento_recebedor: '123' },
      idempotency_key: 'reg-parcial-1',
    }),
  });
  assert.equal(parcial.status, 200);
  assert.equal(parcial.body.data.entrega.status, 'Entrega Parcial');

  const total = await request(runtime.app, `/api/v1/entregas/${id}/registrar`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      confirmed: true,
      modo: 'total',
      comprovante: { nome_recebedor: 'Recebedor', documento_recebedor: '123', foto_comprovante: 'data:image/png;base64,xx' },
      idempotency_key: 'reg-total-1',
    }),
  });
  assert.equal(total.status, 200);
  assert.equal(total.body.data.entrega.status, 'Entregue');

  const history = await request(runtime.app, `/api/v1/entregas/${id}/historico`, { headers: headers() });
  assert.ok(history.body.data.map((h: { status_novo: string }) => h.status_novo).includes('ENTREGUE'));
  const audits = await runtime.auditRepo.listByEntity('Entrega', id);
  assert.ok(audits.some((a) => a.action === 'create'));
  assert.ok(audits.some((a) => a.action === 'change_status'));
});

test('HTTP Expedicao (mock in-memory): idempotencia create/romaneio/retry e isolamento empresa + RBAC fail-closed', async () => {
  const runtime = fixture();
  const first = await request(runtime.app, '/api/v1/entregas', {
    method: 'POST', headers: headers(), body: JSON.stringify({ ...entregaPayload, idempotency_key: 'idem-ent-1' }),
  });
  const second = await request(runtime.app, '/api/v1/entregas', {
    method: 'POST', headers: headers(), body: JSON.stringify({ ...entregaPayload, idempotency_key: 'idem-ent-1' }),
  });
  assert.equal(first.status, 201);
  assert.equal(second.status, 201);
  assert.equal(first.body.data.id, second.body.data.id);

  assert.equal((await request(runtime.app, '/api/v1/entregas', { headers: headers({ 'x-actor-id': deniedActorId }) })).status, 403);
  const cross = await request(runtime.app, `/api/v1/entregas/${first.body.data.id}`, {
    headers: headers({ 'x-empresa-id': otherEmpresaId }),
  });
  assert.equal(cross.status, 404);

  const { id } = await seedPronto(runtime, 'idem-rom');
  const romPayload = {
    confirmed: true,
    motorista_nome: 'M',
    veiculo: 'V',
    placa: 'ABC1D23',
    checklist_saida: checklistRom,
    entregas_ids: [id],
    despachar: true,
    idempotency_key: 'rom-idem-1',
  };
  const r1 = await request(runtime.app, '/api/v1/romaneios', { method: 'POST', headers: headers(), body: JSON.stringify(romPayload) });
  const r2 = await request(runtime.app, '/api/v1/romaneios', { method: 'POST', headers: headers(), body: JSON.stringify(romPayload) });
  assert.equal(r1.status, 201);
  assert.equal(r2.status, 201);
  assert.equal(r2.body.data.reused, true);
  assert.equal(r1.body.data.romaneio.id, r2.body.data.romaneio.id);

  const meta = await request(runtime.app, '/api/v1/meta');
  assert.equal(meta.body.expedicao.backendHttp, true);
  assert.equal(meta.body.expedicao.pedidoEstoqueSideEffects, 'reserved');
});

test('HTTP Expedicao: parcial e devolucao nao ultrapassam total nem duplicam item', async () => {
  const runtime = fixture();
  const { id, created } = await seedPronto(runtime, 'limites-qtd');
  const rom = await request(runtime.app, '/api/v1/romaneios', {
    method: 'POST', headers: headers(), body: JSON.stringify({
      confirmed: true, motorista_nome: 'M', veiculo: 'V', placa: 'ABC1D23',
      checklist_saida: checklistRom, entregas_ids: [id], despachar: true,
      idempotency_key: 'rom-limites-qtd',
    }),
  });
  assert.equal(rom.status, 201);
  const overPartial = await request(runtime.app, `/api/v1/entregas/${id}/registrar`, {
    method: 'POST', headers: headers(), body: JSON.stringify({ confirmed: true, modo: 'parcial',
      quantidade_entregue: '16', comprovante: { nome_recebedor: 'R', documento_recebedor: '123' } }),
  });
  assert.equal(overPartial.status, 422);
  assert.equal(overPartial.body.error.code, 'PARCIAL_QTY_EXCEEDS_TOTAL');
  const partial = await request(runtime.app, `/api/v1/entregas/${id}/registrar`, {
    method: 'POST', headers: headers(), body: JSON.stringify({ confirmed: true, modo: 'parcial',
      quantidade_entregue: '7', comprovante: { nome_recebedor: 'R', documento_recebedor: '123' } }),
  });
  assert.equal(partial.status, 200);
  const overReturn = await request(runtime.app, `/api/v1/entregas/${id}/devolucao`, {
    method: 'POST', headers: headers(), body: JSON.stringify({ confirmed: true, motivo: 'Retorno', acao: 'repor',
      quantidade_devolvida: '16' }),
  });
  assert.equal(overReturn.status, 422);
  assert.equal(overReturn.body.error.code, 'DEVOLUCAO_QTY_EXCEEDS_TOTAL');
  const duplicateItem = await request(runtime.app, `/api/v1/entregas/${id}/devolucao`, {
    method: 'POST', headers: headers(), body: JSON.stringify({ confirmed: true, motivo: 'Retorno', acao: 'repor',
      itens: [{ item_id: created.itens[0].id, quantidade_devolvida: '1' },
        { item_id: created.itens[0].id, quantidade_devolvida: '1' }] }),
  });
  assert.equal(duplicateItem.status, 422);
  assert.equal(duplicateItem.body.error.code, 'DEVOLUCAO_ITEM_QTY_INVALIDA');
});

test('HTTP Expedicao: conferencia associa itens por identidade apesar da ordem PostgreSQL e bloqueia omissao', async () => {
  const runtime = fixture();
  const created = await request(runtime.app, '/api/v1/entregas', {
    method: 'POST', headers: headers(), body: JSON.stringify({ ...entregaPayload, idempotency_key: 'sep-swapped-lines' }),
  });
  assert.equal(created.status, 201);
  const id = created.body.data.id;
  const postSep = (itens: unknown[]) => request(runtime.app, `/api/v1/entregas/${id}/separacao`, {
    method: 'POST', headers: headers(), body: JSON.stringify({ confirmed: true, checklist: checklistSep, itens }),
  });
  const missing = await postSep([
    { descricao: 'Barra 3/8', unidade_sigla: 'UN', quantidade_pedida: '10', quantidade_separada: '10' },
  ]);
  assert.equal(missing.status, 422);
  assert.equal(missing.body.error.code, 'SEPARACAO_ITENS_INCOMPLETOS');
  const afterFailure = await runtime.expedicaoService.getEntrega({ groupId, empresaId, actorId, requestId: 'sep-swapped' }, id);
  assert.equal(Number(afterFailure.itens[0].quantidade_separada), 0);
  const corrected = await postSep([
    { descricao: 'Barra 1/2', unidade_sigla: 'UN', quantidade_pedida: '5', quantidade_separada: '5' },
    { descricao: 'Barra 3/8', unidade_sigla: 'UN', quantidade_pedida: '10', quantidade_separada: '10' },
  ]);
  assert.equal(corrected.status, 201);
  assert.equal(corrected.body.data.entrega.status, 'Pronto para Expedir');
  const persisted = await runtime.expedicaoService.getEntrega({ groupId, empresaId, actorId, requestId: 'sep-swapped' }, id);
  assert.deepEqual(persisted.itens.map((item) => [item.descricao, Number(item.quantidade_separada)]).sort(),
    [['Barra 1/2', 5], ['Barra 3/8', 10]]);
});

test('HTTP Expedicao: pareamento global independe da ordem e duplicatas idênticas preservam ordem estável', async () => {
  const runtime = fixture();
  const create = (key: string, itens: unknown[]) => request(runtime.app, '/api/v1/entregas', {
    method: 'POST', headers: headers(), body: JSON.stringify({ ...entregaPayload, idempotency_key: key, itens }),
  });
  const separate = (id: string, itens: unknown[]) => request(runtime.app, `/api/v1/entregas/${id}/separacao`, {
    method: 'POST', headers: headers(), body: JSON.stringify({ confirmed: true, checklist: checklistSep, itens }),
  });
  const distinct = await create('sep-global-order', [
    { descricao: 'Linha A', unidade_sigla: 'UN', quantidade_pedida: '2' },
    { descricao: 'Linha B', unidade_sigla: 'UN', quantidade_pedida: '2' },
  ]);
  assert.equal(distinct.status, 201);
  const global = await separate(distinct.body.data.id, [
    { unidade_sigla: 'UN', quantidade_pedida: '2', quantidade_separada: '2' },
    { descricao: 'Linha A', unidade_sigla: 'UN', quantidade_pedida: '2', quantidade_separada: '2' },
  ]);
  assert.equal(global.status, 201, JSON.stringify(global.body));

  const duplicates = await create('sep-duplicate-lines', [
    { descricao: 'Linha igual', unidade_sigla: 'UN', quantidade_pedida: '2' },
    { descricao: 'Linha igual', unidade_sigla: 'UN', quantidade_pedida: '2' },
  ]);
  assert.equal(duplicates.status, 201);
  const id = duplicates.body.data.id;
  const generic = [
    { descricao: 'Linha igual', unidade_sigla: 'UN', quantidade_pedida: '2', quantidade_separada: '1' },
    { descricao: 'Linha igual', unidade_sigla: 'UN', quantidade_pedida: '2', quantidade_separada: '2' },
  ];
  const exact = await separate(id, generic);
  assert.equal(exact.status, 201, JSON.stringify(exact.body));
  const persisted = await runtime.expedicaoService.getEntrega({ groupId, empresaId, actorId, requestId: 'duplicate-lines' }, id);
  assert.deepEqual(persisted.itens.map((item) => [item.id, Number(item.quantidade_separada)]).sort(),
    duplicates.body.data.itens.map((item: { id: string }, index: number) => [item.id, index === 0 ? 1 : 2]).sort());
  const ambiguousDelivery = await create('sep-ambiguous-different-lines', [
    { descricao: 'Linha A', unidade_sigla: 'UN', quantidade_pedida: '2' },
    { descricao: 'Linha B', unidade_sigla: 'UN', quantidade_pedida: '2' },
  ]);
  assert.equal(ambiguousDelivery.status, 201);
  const ambiguous = await separate(ambiguousDelivery.body.data.id, [
    { unidade_sigla: 'UN', quantidade_pedida: '2', quantidade_separada: '1' },
    { unidade_sigla: 'UN', quantidade_pedida: '2', quantidade_separada: '2' },
  ]);
  assert.equal(ambiguous.status, 422);
  assert.equal(ambiguous.body.error.code, 'SEPARACAO_ITEM_DIVERGENTE');
});

test('HTTP Expedicao (mock in-memory): ocorrencia + devolucao + falha intermediaria estoque faz rollback', async () => {
  const runtime = fixture({
    expedicaoEstoquePort: {
      async onDespacho() { return 'failed' as const; },
      async onDevolucao() { return 'reserved' as const; },
    },
  });
  const { id } = await seedPronto(runtime, 'fail-estoque');
  const rom = await request(runtime.app, '/api/v1/romaneios', {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      confirmed: true,
      motorista_nome: 'M',
      veiculo: 'V',
      placa: 'XYZ9Z99',
      checklist_saida: checklistRom,
      entregas_ids: [id],
      despachar: true,
      idempotency_key: 'rom-fail-1',
    }),
  });
  assert.equal(rom.status, 502);
  assert.equal(rom.body.error.code, 'ESTOQUE_SIDE_EFFECT_FAILED');

  const after = await request(runtime.app, `/api/v1/entregas/${id}`, { headers: headers() });
  assert.equal(after.status, 200);
  assert.equal(after.body.data.status, 'Pronto para Expedir');
  assert.equal(after.body.data.romaneio_id, null);

  const listed = await request(runtime.app, '/api/v1/romaneios', { headers: headers() });
  assert.equal(listed.body.meta.total, 0);
});

test('HTTP Expedicao (mock in-memory): concorrencia de create na mesma empresa gera numeros distintos; retry parcial idempotente', async () => {
  const runtime = fixture();
  const payloads = [1, 2, 3].map((n) => ({
    ...entregaPayload,
    idempotency_key: `conc-${n}`,
    pedido_numero: `PED-C-${n}`,
  }));
  const results = await Promise.all(payloads.map((body) => request(runtime.app, '/api/v1/entregas', {
    method: 'POST', headers: headers(), body: JSON.stringify(body),
  })));
  for (const r of results) assert.equal(r.status, 201);
  const numeros = new Set(results.map((r) => r.body.data.numero));
  assert.equal(numeros.size, 3);

  const { id } = await seedPronto(runtime, 'parcial-retry');
  await request(runtime.app, '/api/v1/romaneios', {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      confirmed: true,
      motorista_nome: 'M',
      veiculo: 'V',
      placa: 'RET1A11',
      checklist_saida: checklistRom,
      entregas_ids: [id],
      despachar: true,
      idempotency_key: 'rom-parcial-retry',
    }),
  });
  const p1 = await request(runtime.app, `/api/v1/entregas/${id}/registrar`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      confirmed: true,
      modo: 'parcial',
      quantidade_entregue: '4',
      comprovante: { nome_recebedor: 'X', documento_recebedor: '1' },
      idempotency_key: 'parcial-same',
    }),
  });
  const p2 = await request(runtime.app, `/api/v1/entregas/${id}/registrar`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      confirmed: true,
      modo: 'parcial',
      quantidade_entregue: '4',
      comprovante: { nome_recebedor: 'X', documento_recebedor: '1' },
      idempotency_key: 'parcial-same',
    }),
  });
  assert.equal(p1.status, 200);
  assert.equal(p2.status, 200);
  assert.equal(p2.body.data.reused, true);

  const ocorr = await request(runtime.app, `/api/v1/entregas/${id}/registrar`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      confirmed: true,
      modo: 'ocorrencia',
      motivo: 'Cliente ausente',
      idempotency_key: 'ocor-1',
    }),
  });
  assert.equal(ocorr.status, 200);
  assert.equal(ocorr.body.data.entrega.status, 'Entrega Frustrada');

  const dev = await request(runtime.app, `/api/v1/entregas/${id}/devolucao`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      confirmed: true,
      motivo: 'Recusa',
      acao: 'devolver_estoque',
      quantidade_devolvida: '4',
      idempotency_key: 'dev-1',
    }),
  });
  assert.equal(dev.status, 200);
  assert.equal(dev.body.data.entrega.status, 'Devolvido');
  assert.equal(dev.body.data.estoqueSideEffect, 'reserved');
});

test('Expedicao preserva quantidade decimal do schema ao total e rejeita overflow sem Number',()=>{
 const item=entregaItemSchema.parse({descricao:'Precision synthetic',unidade_sigla:'UN',quantidade_pedida:'999999999999.000001'});
 assert.equal(item.quantidade_pedida,'999999999999.000001');assert.equal(sumQty(['999999999999','0.000001']),item.quantidade_pedida);
 assert.equal(entregaItemSchema.parse({...item,quantidade_pedida:'001,1234567'}).quantidade_pedida,'1.123457');
 assert.equal(entregaItemSchema.parse({...item,quantidade_pedida:1.25}).quantidade_pedida,'1.250000');
 assert.equal(entregaItemSchema.parse({...item,quantidade_pedida:999999999999}).quantidade_pedida,'999999999999.000000');
 assert.equal(entregaItemSchema.safeParse({...item,quantidade_pedida:999999999999.0001}).success,false);
 assert.equal(entregaItemSchema.safeParse({...item,quantidade_pedida:'1000000000000'}).success,false);
 assert.equal(entregaItemSchema.safeParse({...item,quantidade_pedida:'NaN'}).success,false);
 assert.throws(()=>sumQty(['999999999999.999999','0.000001']),/precision/);
});
test('HTTP Expedicao: micros exatos em separacao parcial retry e devolucao',async()=>{
 const runtime=fixture(),quantidade='999999999999.000001';
 const post=(path:string,body:any)=>request(runtime.app,path,{method:'POST',headers:headers(),body:JSON.stringify(body)});
 const created=await post('/api/v1/entregas',{...entregaPayload,idempotency_key:'precision-flow',itens:[{descricao:'Precision',unidade_sigla:'UN',quantidade_pedida:quantidade}]});
 assert.equal(created.status,201);const id=created.body.data.id;
 const canonical=await runtime.expedicaoService.getEntrega({groupId,empresaId,actorId,requestId:'precision'},id);
 assert.equal(canonical.quantidade_total,quantidade);
 const sep=await post(`/api/v1/entregas/${id}/separacao`,{confirmed:true,checklist:checklistSep,itens:[{descricao:'Precision',unidade_sigla:'UN',quantidade_pedida:quantidade,quantidade_separada:quantidade}]});
 assert.equal(sep.status,201,JSON.stringify(sep.body));
 const dispatched=await post('/api/v1/romaneios',{confirmed:true,motorista_nome:'Synthetic',veiculo:'Synthetic',placa:'SYN1A23',checklist_saida:checklistRom,entregas_ids:[id],despachar:true});
 assert.equal(dispatched.status,201,JSON.stringify(dispatched.body));
 const partial={confirmed:true,modo:'parcial',quantidade_entregue:'999999999998.000001',comprovante:{nome_recebedor:'Synthetic',documento_recebedor:'123'}};
 const first=await post(`/api/v1/entregas/${id}/registrar`,partial);assert.equal(first.status,200);
 const second=await post(`/api/v1/entregas/${id}/registrar`,{...partial,quantidade_entregue:'999999999998.000002'});assert.equal(second.status,200);assert.equal(second.body.data.reused,false);
 assert.equal(second.body.data.entrega.entrega_parcial.quantidade_entregue_decimal,'999999999998.000002');
 const retry=await post(`/api/v1/entregas/${id}/registrar`,{...partial,quantidade_entregue:'999999999998.000002'});assert.equal(retry.body.data.reused,true);
 const reduced=await post(`/api/v1/entregas/${id}/registrar`,partial);assert.equal(reduced.status,422);
 const returned=await post(`/api/v1/entregas/${id}/devolucao`,{confirmed:true,motivo:'Synthetic reverse',acao:'devolver_estoque',quantidade_devolvida:'0.000001'});
 assert.equal(returned.status,200,JSON.stringify(returned.body));assert.equal(returned.body.data.entrega.logistica_reversa.quantidade_devolvida_decimal,'0.000001');
});

test('delivery proof upload signs only a server-created key for the authorized delivery', async () => {
  const signedKeys: string[] = [];
  const runtime = fixture({ storagePort: {
    async createSignedUploadUrl(input: { storageKey: string }) {
      signedKeys.push(input.storageKey);
      return { url: 'https://upload.example.test/signed', expiresAt: '2027-04-01T12:01:00Z', requiredHeaders: {} };
    },
  } });
  const { id } = await seedPronto(runtime, 'proof-upload');
  const path = `/api/v1/entregas/${id}/comprovante/foto/upload`;
  const photo = { mimeType: 'image/png', sizeBytes: 123, sha256: 'a'.repeat(64) };
  const post = (body = photo, overrides: Record<string, string> = {}) =>
    request(runtime.app, path, { method: 'POST', headers: headers(overrides), body: JSON.stringify(body) });

  assert.equal((await post(photo, { 'x-actor-id': deniedActorId })).status, 403);
  assert.equal((await post(photo, { 'x-empresa-id': otherEmpresaId })).status, 404);
  assert.equal((await post({ ...photo, mimeType: 'application/pdf' })).status, 422);
  assert.deepEqual(signedKeys, []);

  const response = await post();
  assert.equal(response.status, 200);
  assert.ok(signedKeys[0]?.startsWith(`groups/${groupId}/companies/${empresaId}/deliveries/${id}/images/`));
  assert.equal(response.body.data.storageKey, signedKeys[0]);
});

test('delivery proof confirmation requires the exact object and a clean scanner result', async () => {
  let confirms = 0;
  const downloads: string[] = [];
  let verdict = 'INFECTED';
  const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/qZkAAAAASUVORK5CYII=', 'base64');
  const objects = new Map<string, Buffer>();
  const storagePort = new SupabaseStorageAdapter({
    internalUrl: 'https://internal.example.test', publicUrl: 'https://public.example.test',
    serviceRoleKey: 'synthetic-key', privateBucket: 'private', maxBytes: 1024,
    async fetchImpl(input) {
      const path = new URL(String(input)).pathname;
      if (path.includes('/object/upload/sign/')) {
        return Response.json({ url: path.replace('/storage/v1', '') + '?token=synthetic' });
      }
      if (path.includes('/object/authenticated/private/')) {
        confirms += 1;
        const bytes = objects.get(path.split('/object/authenticated/private/')[1]);
        return bytes ? new Response(new Uint8Array(bytes), { headers: { 'content-type': 'image/png' } })
          : new Response(null, { status: 404 });
      }
      assert.ok(path.includes('/object/sign/private/'));
      downloads.push(path.split('/object/sign/private/')[1]);
      return Response.json({ signedURL: path.replace('/storage/v1', '') + '?token=synthetic' });
    },
  });
  const runtime = fixture({
    storagePort,
    malwareScanPort: {
      async scan(upload: StorageUploadRequest) {
        return { ...upload, version: 1, verdict, scanner: 'synthetic', scannedAt: new Date().toISOString() };
      },
    },
  });
  const { id } = await seedPronto(runtime, 'proof-confirm');
  const dispatched = await request(runtime.app, '/api/v1/romaneios', {
    method: 'POST', headers: headers(), body: JSON.stringify({
      confirmed: true, motorista_nome: 'Motorista Syn', veiculo: 'Truck Syn',
      placa: 'SYN1A23', checklist_saida: checklistRom, entregas_ids: [id], despachar: true,
    }),
  });
  assert.equal(dispatched.status, 201);
  const register = (modo: 'total' | 'parcial', comprovante: Record<string, string> = { nome_recebedor: 'Recebedor' }) =>
    request(runtime.app, `/api/v1/entregas/${id}/registrar`, {
      method: 'POST', headers: headers(), body: JSON.stringify({
        confirmed: true, modo, comprovante,
        ...(modo === 'parcial' ? { quantidade_entregue: '4' } : {}),
      }),
    });
  assert.equal((await register('parcial')).status, 422);
  assert.equal((await register('parcial', {
    nome_recebedor: 'Recebedor', foto_confirmada: 'referencia-informada-pelo-cliente',
  })).status, 422);
  const path = `/api/v1/entregas/${id}/comprovante/foto/confirmar`;
  const metadata = { mimeType: 'image/png', sizeBytes: image.length, sha256: createHash('sha256').update(image).digest('hex') };
  const reserved = await request(runtime.app, `/api/v1/entregas/${id}/comprovante/foto/upload`, {
    method: 'POST', headers: headers(), body: JSON.stringify(metadata),
  });
  assert.equal(reserved.status, 200);
  const storageKey = reserved.body.data.storageKey;
  assert.ok(reserved.body.data.url.startsWith('https://public.example.test/'));
  const photo = { ...metadata, storageKey };
  const post = (body = photo) => request(runtime.app, path, {
    method: 'POST', headers: headers(), body: JSON.stringify(body),
  });
  assert.equal((await post({ ...photo, storageKey: storageKey.replace(empresaId, otherEmpresaId) })).status, 422);
  assert.equal(confirms, 0);
  const readPhoto = (overrides = {}) => request(runtime.app, `/api/v1/entregas/${id}/comprovante/foto`, {
    headers: headers(overrides),
  });
  assert.equal((await readPhoto()).status, 404);
  assert.equal((await post()).status, 422);
  objects.set(storageKey, image);
  assert.equal((await post({ ...photo, sha256: '0'.repeat(64) })).status, 422);
  assert.equal((await post()).status, 422);
  verdict = 'CLEAN';
  const response = await post();
  assert.equal(response.status, 200);
  assert.equal(response.body.data.storageKey, storageKey);
  assert.equal(confirms, 4);
  const detail = await request(runtime.app, `/api/v1/entregas/${id}`, { headers: headers() });
  assert.equal(detail.status, 200);
  assert.equal(detail.body.data.comprovante_entrega.foto_confirmada, storageKey);
  assert.equal((await readPhoto({ 'x-empresa-id': otherEmpresaId })).status, 404);
  assert.deepEqual(downloads, []);
  const opened = await readPhoto();
  assert.equal(opened.status, 200);
  assert.equal(opened.body.data.url, `https://public.example.test/storage/v1/object/sign/private/${storageKey}?token=synthetic`);
  assert.deepEqual(downloads, [storageKey]);
  const events = await runtime.auditRepo.listByEntity('Entrega', id);
  assert.equal((await post()).status, 200);
  assert.deepEqual(await runtime.auditRepo.listByEntity('Entrega', id), events);
  const partial = await register('parcial');
  assert.equal(partial.status, 200);
  assert.equal(partial.body.data.entrega.status, 'Entrega Parcial');
  const total = await register('total');
  assert.equal(total.status, 200);
  assert.equal(total.body.data.entrega.status, 'Entregue');
  assert.equal(total.body.data.entrega.comprovante_entrega.foto_confirmada, storageKey);


});

test('private delivery storage is wired only with explicit, complete configuration', () => {
  const settings = {
    NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'false',
    SUPABASE_URL: 'https://internal.example.test',
    SUPABASE_STORAGE_PUBLIC_URL: 'https://public.example.test',
    SUPABASE_SERVICE_ROLE_KEY: 'synthetic-key',
    SUPABASE_STORAGE_PRIVATE_BUCKET: 'private',
    EXPEDICAO_CLAMD_SOCKET: '/run/clamav/clamd.sock',
  };
  assert.equal(loadConfig(settings).expedicaoPhotoStorage, undefined);
  const enabled = { ...settings, ENABLE_EXPEDICAO_PRIVATE_PHOTOS: 'true' };
  assert.throws(() => loadConfig({ ...enabled, EXPEDICAO_CLAMD_SOCKET: 'relative.sock' }), /absolute ClamAV socket/);
  assert.throws(() => loadConfig({ ...enabled, SUPABASE_SERVICE_ROLE_KEY: undefined }), /require Supabase storage/);
  const config = loadConfig(enabled);
  assert.equal(config.expedicaoPhotoStorage?.clamdSocketPath, settings.EXPEDICAO_CLAMD_SOCKET);
  assert.ok(fixture({ config }).app);
});
