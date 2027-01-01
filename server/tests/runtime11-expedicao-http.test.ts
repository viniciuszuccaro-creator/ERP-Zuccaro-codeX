import { InMemoryExpedicaoRepository } from '../src/repositories/inMemoryExpedicaoRepository.js';
import {entregaItemSchema,sumQty} from '../src/repositories/expedicaoTypes.ts';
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
    return { status: response.status, body: await response.json() as any, requestId: response.headers.get('x-request-id') };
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
test('HTTP API conta JSON inválido no limite de requisições', async () => {
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'false', RATE_LIMIT_MAX: '1' });
  const runtime = fixture({ config });
  const enviar = () => request(runtime.app, '/api/v1/entregas', {
    method: 'POST', headers: headers(), body: 'json-sintetico-invalido',
  });
  assert.equal((await enviar()).status, 400);
  const bloqueado = await enviar();
  assert.equal(bloqueado.status, 429);
  assert.equal(bloqueado.body.error.code, 'RATE_LIMIT_EXCEEDED');
  assert.ok(bloqueado.requestId);
  assert.equal(bloqueado.body.error.requestId, bloqueado.requestId);
});

test('HTTP API responde a JSON inválido e corpo grande sem devolver o conteúdo', async () => {
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'false', BODY_LIMIT: '1kb' });
  const runtime = fixture({ config });
  const enviar = (body: string, requestId?: string) => request(runtime.app, '/api/v1/entregas', {
    method: 'POST', headers: headers(requestId ? { 'x-request-id': requestId } : {}), body,
  });
  const invalido = await enviar('dado-sintetico-invalido', 'cliente.sintetico:123');
  assert.equal(invalido.status, 400);
  assert.equal(invalido.body.error.code, 'INVALID_JSON');
  assert.equal(invalido.requestId, 'cliente.sintetico:123');
  assert.equal(invalido.body.error.requestId, invalido.requestId);
  assert.ok(!JSON.stringify(invalido.body).includes('dado-sintetico-invalido'));

  const idExcessivo = 'x'.repeat(129);
  const grande = await enviar(JSON.stringify({ dado: 'x'.repeat(2048) }), idExcessivo);
  assert.equal(grande.status, 413);
  assert.equal(grande.body.error.code, 'PAYLOAD_TOO_LARGE');
  assert.match(grande.requestId ?? '', /^[0-9a-f-]{36}$/i);
  assert.notEqual(grande.requestId, idExcessivo);
  assert.equal(grande.body.error.requestId, grande.requestId);
});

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

  const conflitoRegistro = await request(runtime.app, `/api/v1/entregas/${id}/registrar`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ confirmed: true, modo: 'ocorrencia', motivo: 'Teste', idempotency_key: 'reg-parcial-1' }),
  });
  assert.equal(conflitoRegistro.status, 409);
  assert.equal(conflitoRegistro.body.error.code, 'ENTREGA_IDEMPOTENCY_CONFLICT');
  const preservada = await request(runtime.app, `/api/v1/entregas/${id}`, { headers: headers() });
  assert.equal(preservada.body.data.status, 'Entrega Parcial');

  const comprovanteAssinado = {
    nome_recebedor: 'Recebedor',
    assinatura_digital: 'data:image/png;base64,' + 'AAAA'.repeat(600),
    data_hora_recebimento: '2026-01-01T12:00:00.000Z',
    latitude_entrega: 0,
    longitude_entrega: null,
  };
  const total = await request(runtime.app, `/api/v1/entregas/${id}/registrar`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      confirmed: true,
      modo: 'total',
      comprovante: comprovanteAssinado,
      idempotency_key: 'reg-total-1',
    }),
  });
  assert.equal(total.status, 200);
  assert.equal(total.body.data.entrega.status, 'Entregue');
  const ocorrenciaAposEncerramento = await request(runtime.app, `/api/v1/entregas/${id}/registrar`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ confirmed: true, modo: 'ocorrencia', motivo: 'Teste', idempotency_key: 'ocor-encerrada' }),
  });
  assert.equal(ocorrenciaAposEncerramento.status, 409);
  assert.equal(ocorrenciaAposEncerramento.body.error.code, 'ENTREGA_STATE_CONFLICT');
  const releitura = await request(runtime.app, `/api/v1/entregas/${id}`, { headers: headers() });
  assert.equal(releitura.status, 200);
  assert.equal(releitura.body.data.status, 'Entregue');
  for (const [campo, valor] of Object.entries(comprovanteAssinado)) {
    assert.equal(releitura.body.data.comprovante_entrega[campo], valor);
  }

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

  const despachoAlterado = await request(runtime.app, '/api/v1/romaneios', {
    method: 'POST', headers: headers(),
    body: JSON.stringify({ ...romPayload, despachar: false }),
  });
  assert.equal(despachoAlterado.status, 409);
  assert.equal(despachoAlterado.body.error.code, 'ROMANEIO_IDEMPOTENCY_CONFLICT');

  const outraEntrega = await seedPronto(runtime, 'idem-rom-outra');
  const conflito = await request(runtime.app, '/api/v1/romaneios', {
    method: 'POST', headers: headers(),
    body: JSON.stringify({ ...romPayload, entregas_ids: [outraEntrega.id] }),
  });
  assert.equal(conflito.status, 409);
  assert.equal(conflito.body.error.code, 'ROMANEIO_IDEMPOTENCY_CONFLICT');
  const preservada = await request(runtime.app, `/api/v1/entregas/${outraEntrega.id}`, { headers: headers() });
  assert.equal(preservada.body.data.romaneio_id, null);

  const meta = await request(runtime.app, '/api/v1/meta');
  assert.equal(meta.body.expedicao.backendHttp, true);
  assert.equal(meta.body.expedicao.pedidoEstoqueSideEffects, 'reserved');
});

test('HTTP Expedicao reaproveita romaneio que ficou visível após bloquear entregas', async (t) => {
  const runtime = fixture();
  const { id } = await seedPronto(runtime, 'rom-concorrente');
  const payload = {
    confirmed: true, motorista_nome: 'M', veiculo: 'V', placa: 'ABC1D23',
    checklist_saida: checklistRom, entregas_ids: [id], idempotency_key: 'rom-concorrente',
  };
  const post = () => request(runtime.app, '/api/v1/romaneios', {
    method: 'POST', headers: headers(), body: JSON.stringify(payload),
  });
  const created = await post();
  assert.equal(created.status, 201);

  const proto = InMemoryExpedicaoRepository.prototype;
  const findByIdem = proto.getRomaneioByIdempotency;
  const findBySet = proto.getRomaneioByEntregasKey;
  let locked = false;
  const lock = proto.getEntregaForUpdate;
  t.mock.method(proto, 'getEntregaForUpdate', function (this: InMemoryExpedicaoRepository, ...args: Parameters<typeof lock>) {
    locked = true;
    return lock.apply(this, args);
  });
  t.mock.method(proto, 'getRomaneioByIdempotency', function (this: InMemoryExpedicaoRepository, ...args: Parameters<typeof findByIdem>) {
    return locked ? findByIdem.apply(this, args) : Promise.resolve(null);
  });
  t.mock.method(proto, 'getRomaneioByEntregasKey', function (this: InMemoryExpedicaoRepository, ...args: Parameters<typeof findBySet>) {
    return locked ? findBySet.apply(this, args) : Promise.resolve(null);
  });
  const repeated = await post();
  assert.equal(repeated.status, 201);
  assert.equal(repeated.body.data.reused, true);
  assert.equal(repeated.body.data.romaneio.id, created.body.data.romaneio.id);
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

  const motivoLongo = "Motivo operacional detalhado. ".repeat(16).trim();
  const ocorr = await request(runtime.app, `/api/v1/entregas/${id}/registrar`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      confirmed: true,
      modo: 'ocorrencia',
      motivo: motivoLongo,
      idempotency_key: `reg:${id}:ocorrencia:${motivoLongo}`,
    }),
  });
  assert.equal(ocorr.status, 200);
  assert.equal(ocorr.body.data.entrega.status, 'Entrega Frustrada');

  const dev = await request(runtime.app, `/api/v1/entregas/${id}/devolucao`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      confirmed: true,
      motivo: motivoLongo,
      acao: 'devolver_estoque',
      quantidade_devolvida: '4',
      idempotency_key: `dev:${id}:${motivoLongo}:devolver_estoque`,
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
