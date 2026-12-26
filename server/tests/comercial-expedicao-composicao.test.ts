import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { localCrmFixture } from './helpers/crmFixture.ts';
import { realCrmFixture } from './helpers/crmPostgresFixture.ts';
import { createApp } from '../src/app.ts';
import { loadConfig } from '../src/config/env.ts';
import { SEED_IDS as ID } from '../scripts/seedDevIds.ts';
import { PostgresExpedicaoEstoquePort, PostgresExpedicaoPedidoPort } from '../src/integrations/expedicaoPersistentPorts.ts';
import { projetarParcelasFaturamento, quantizarTotalPedidoParaFaturamento } from '../src/services/faturamentoParcelasPolicy.ts';
import { PostgresAuditRepository } from '../src/audit/auditRepository.ts';
import type { DbClient, DbQueryExecutor } from '../src/db/client.ts';
import { createPoolDbClient } from '../src/db/client.ts';

// The same synthetic journey runs locally and in the mandatory isolated PostgreSQL job.
async function journey(f: Awaited<ReturnType<typeof localCrmFixture>>, postgres?: Awaited<ReturnType<typeof realCrmFixture>>) {
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'false', DATABASE_URL: 'postgresql://synthetic@localhost/erp_test', ENABLE_CRM_HTTP: 'true' });
  const runtime = createApp({ config, db: f.admin, useMemory: false,
    expedicaoPedidoPort: new PostgresExpedicaoPedidoPort(), expedicaoEstoquePort: new PostgresExpedicaoEstoquePort() });
  const ctx = { groupId: ID.groupA, empresaId: ID.empresaA, actorId: ID.runtimeActorA, requestId: 'synthetic-composition' };
  const denied = { ...ctx, actorId: randomUUID() };
  // Existing, proven synthetic Cliente master and company link; no operational import.
  const client = await runtime.clienteService.get(ctx, ID.clientePjA);
  assert.equal(client.id, ID.clientePjA);
  const link = await runtime.clienteService.getEmpresaLink(ctx, client.id, ID.empresaA);
  const input = { cliente_empresa_id: link.id, condicao_pagamento_id: ID.condicaoPagamentoA,
    validade_em: '2027-06-01T00:00:00.000Z', itens: [{ produto_id: ID.produtoA, unidade_id: ID.unidadeA,
      descricao: 'Synthetic composition', unidade_sigla: 'KG', quantidade: '2', preco_unitario: '999', desconto: '0' }] };
  const quote = await runtime.orcamentoService.create(ctx, input);
  assert.notEqual(quote.itens[0].preco_unitario, '999.000000');
  const edited = await runtime.orcamentoService.update(ctx, quote.id, { ...input, itens: [{ ...input.itens[0], quantidade: '3' }] });
  const conversion = { tipo_operacao: 'ENTREGA', data_entrega_solicitada: '2027-06-01T00:00:00.000Z' };
  const attempts = await Promise.allSettled(Array.from({ length: 3 }, () => runtime.pedidoService.convert(ctx, quote.id, conversion)));
  assert.equal(attempts.filter(r => r.status === 'fulfilled').length, 1);
  for (const r of attempts) if (r.status === 'rejected') assert.equal(r.reason.statusCode, 409);
  const order = (attempts.find(r => r.status === 'fulfilled') as PromiseFulfilledResult<any>).value;
  assert.equal(order.total, edited.total);
  assert.equal(order.itens[0].preco_unitario, edited.itens[0].preco_unitario);
  await runtime.pedidoService.update(ctx, order.id, { cliente_empresa_id: link.id, condicao_pagamento_id: ID.condicaoPagamentoA, ...conversion, orcamento_id: quote.id,
    itens: order.itens.map(({ produto_id, unidade_id, descricao, unidade_sigla, quantidade, preco_unitario, desconto, requer_producao }) =>
      ({ produto_id, unidade_id, descricao, unidade_sigla, quantidade, preco_unitario, desconto, requer_producao })) });
  assert.equal(order.itens.some(i => i.requer_producao), false);
  await runtime.pedidoService.transition(ctx, order.id, 'PRONTO_ENTREGA');
  const deliveryInput = { pedido_id: order.id, pedido_numero: order.numero, cliente_empresa_id: link.id,
    tipo_frete: 'ENTREGA', data_entrega_solicitada: conversion.data_entrega_solicitada, idempotency_key: 'composition-delivery',
    itens: order.itens.map(i => ({ produto_id: i.produto_id, descricao: i.descricao, unidade_sigla: i.unidade_sigla, quantidade_pedida: i.quantidade })) };
  await assert.rejects(() => runtime.expedicaoService.createEntrega(denied, deliveryInput), (e: any) => e.statusCode === 403);
  await assert.rejects(() => runtime.expedicaoService.createEntrega({ ...ctx, empresaId: ID.empresaB }, deliveryInput));
  const count = async (table: string) => Number((await f.admin.query('SELECT count(*)::text AS n FROM ' + table)).rows[0].n);
  const before = await count('entregas');
  const revokedRuntime = createApp({ config, useMemory: false, db: { ...f.admin,
    withTransaction: fn => f.admin.withTransaction(async executor => {
      await executor.query("UPDATE profiles SET permissoes='{}'::jsonb WHERE id=$1", [ctx.actorId]);
      return fn(executor);
    }) } });
  await assert.rejects(() => revokedRuntime.expedicaoService.createEntrega(ctx, deliveryInput), (e: any) => e.statusCode === 403);
  assert.equal(await count('entregas'), before);
  await f.exec("CREATE FUNCTION composition_audit_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.entity='Entrega' AND NEW.action='create' THEN RAISE EXCEPTION 'synthetic audit failure'; END IF; RETURN NEW; END $$; CREATE TRIGGER composition_audit_failure BEFORE INSERT ON audit_logs FOR EACH ROW EXECUTE PROCEDURE composition_audit_failure();");
  await assert.rejects(() => runtime.expedicaoService.createEntrega(ctx, deliveryInput));
  assert.equal(await count('entregas'), before);
  await f.exec('DROP TRIGGER composition_audit_failure ON audit_logs; DROP FUNCTION composition_audit_failure();');
  const delivery = await runtime.expedicaoService.createEntrega(ctx, deliveryInput);
  const replay = await runtime.expedicaoService.createEntrega(ctx, deliveryInput);
  assert.equal(replay.id, delivery.id);
  assert.equal(await count('entregas'), before + 1);
  const persisted = await runtime.expedicaoService.getEntrega(ctx, delivery.id);
  const checklist = { conferiu_quantidade: true, conferiu_qualidade: true, conferiu_embalagem: true, conferiu_etiquetas: true, conferiu_documentos: true };
  await runtime.expedicaoService.concluirSeparacao(ctx, delivery.id, { confirmed: true, checklist,
    itens: persisted.itens.map(i => ({ item_id: i.id, produto_id: i.produto_id, descricao: i.descricao,
      unidade_sigla: i.unidade_sigla, quantidade_pedida: i.quantidade_pedida, quantidade_separada: i.quantidade_pedida })),
    idempotency_key: 'composition-separation' });
  // Explicit synthetic opening balance only in this disposable fixture.
  await f.admin.query('INSERT INTO expedicao_estoque_saldos(group_id,empresa_id,produto_id,quantidade) VALUES($1,$2,$3,20)', [ID.groupA, ID.empresaA, ID.produtoA]);
  const manifestInput = { confirmed: true, motorista_nome: 'Synthetic driver', veiculo: 'Synthetic vehicle', placa: 'SYN0000',
    checklist_saida: { documentos_ok: true, veiculo_ok: true, carga_conferida: true, combustivel_ok: true },
    entregas_ids: [delivery.id], despachar: true, idempotency_key: 'composition-manifest' };
  const manifest = await runtime.expedicaoService.criarRomaneioDespacho(ctx, manifestInput);
  const repeated = await runtime.expedicaoService.criarRomaneioDespacho(ctx, manifestInput);
  assert.equal(repeated.romaneio.id, manifest.romaneio.id);
  const balance = async () => String((await f.admin.query('SELECT quantidade::text AS n FROM expedicao_estoque_saldos WHERE group_id=$1 AND empresa_id=$2 AND produto_id=$3', [ID.groupA, ID.empresaA, ID.produtoA])).rows[0].n);
  assert.equal(Number(await balance()), 17);
  const partial = { confirmed: true, modo: 'parcial', quantidade_entregue: '1.000001', comprovante: { nome_recebedor: 'Synthetic receiver', documento_recebedor: 'synthetic-proof' }, idempotency_key: 'composition-partial' };
  const revokedAfterLock = createApp({ config, useMemory: false, db: { ...f.admin,
    withTransaction: fn => f.admin.withTransaction(executor => fn({
      query: async (sql, params) => {
        const result = await executor.query(sql, params);
        if (/SELECT \* FROM entregas.*FOR UPDATE/.test(sql)) {
          await executor.query("UPDATE profiles SET permissoes='{}'::jsonb WHERE id=$1", [ctx.actorId]);
        }
        return result;
      },
    })) } });
  await assert.rejects(() => revokedAfterLock.expedicaoService.registrarFinal(ctx, delivery.id, partial), (e: any) => e.statusCode === 403);
  assert.equal((await runtime.expedicaoService.getEntrega(ctx, delivery.id)).status, 'Saiu para Entrega');
  await runtime.expedicaoService.registrarFinal(ctx, delivery.id, partial);
  await runtime.expedicaoService.registrarFinal(ctx, delivery.id, partial);
  assert.equal((await runtime.expedicaoService.getEntrega(ctx, delivery.id)).itens[0].quantidade_entregue, '1.000001');
  await assert.rejects(() => runtime.expedicaoService.devolucao(ctx, delivery.id, { confirmed: true, motivo: 'Synthetic excessive return', acao: 'repor',
    itens: [{ item_id: persisted.itens[0].id, quantidade_devolvida: '2' }], idempotency_key: 'composition-excess-return' }), (e: any) => e.code === 'DEVOLUCAO_ITEM_QTY_INVALIDA');
  await runtime.expedicaoService.devolucao(ctx, delivery.id, { confirmed: true, motivo: 'Synthetic return', acao: 'repor',
    itens: [{ item_id: persisted.itens[0].id, quantidade_devolvida: '1' }], idempotency_key: 'composition-return' });
  assert.equal(Number(await balance()), 18);
  const direct = { ...conversion, cliente_empresa_id: link.id, condicao_pagamento_id: ID.condicaoPagamentoA,
    idempotency_key: randomUUID(), itens: [{ ...input.itens[0], requer_producao: false }] };
  const draft = await runtime.pedidoService.create(ctx, direct);
  assert.equal((await runtime.pedidoService.create(ctx, direct)).id, draft.id);
  const cancelled = await runtime.pedidoService.cancel(ctx, draft.id, 'Synthetic cancellation');
  assert.equal(cancelled.status, 'CANCELADO');
  assert.equal(cancelled.itens[0].preco_unitario, draft.itens[0].preco_unitario);
  const central = await runtime.clienteCentral360Service.get(ctx, client.id);
  assert.ok(central);
  assert.deepEqual((await runtime.pedidoService.history(ctx, order.id)).map(h => h.status_novo), ['EM_ABERTO', 'PRONTO_ENTREGA']);
  assert.ok((await runtime.auditRepo.listByEntity('Pedido', order.id)).length >= 3);
  if (postgres) {
    const listener = runtime.app.listen(0, '127.0.0.1');
    try {
      await once(listener, 'listening');
      const address = listener.address();
      assert.ok(address && typeof address !== 'string');
      const endpoint = `http://127.0.0.1:${address.port}/api/v1/pedidos/${order.id}`;
      const headers = { 'x-group-id': ctx.groupId, 'x-empresa-id': ctx.empresaId, 'x-actor-id': ctx.actorId };
      const request = (suffix: string, method = 'GET') => fetch(endpoint + suffix, {
        method, headers, signal: AbortSignal.timeout(5000),
      });
      const before = await runtime.pedidoService.get(ctx, order.id);
      const condition = await runtime.condicaoPagamentoService.get(ctx, before.condicao_pagamento_id);
      const terms = condition.parcelas.map(({ ordem, dias, percentual }) => ({ ordem, dias, percentual }));
      assert.ok(terms.length > 0);
      assert.throws(() => projetarParcelasFaturamento(before.total, '2027-06-01', terms), {
        code: 'FATURAMENTO_TOTAL_NAO_EXPRESSO_EM_CENTAVOS',
      });
      const invoiceTotal = quantizarTotalPedidoParaFaturamento(before.total);
      const projected = projetarParcelasFaturamento(invoiceTotal, '2027-06-01', terms);
      const asCents = (amount: string) => BigInt(amount.replace('.', ''));
      assert.equal(projected.reduce((sum, parcela) => sum + asCents(parcela.valor), 0n), asCents(invoiceTotal));
      const auditBefore = await runtime.auditRepo.listByEntity('Pedido', order.id);
      assert.equal((await request('')).status, 200);
      // Replace this boundary with the positive contract when billing is wired.
      assert.equal((await request('/faturar', 'POST')).status, 404);
      assert.deepEqual(await runtime.pedidoService.get(ctx, order.id), before);
      assert.deepEqual(await runtime.auditRepo.listByEntity('Pedido', order.id), auditBefore);
      await rehearseSettlement(postgres, ctx, order.id, projected);
    } finally {
      await new Promise<void>((resolve, reject) => listener.close(error => error ? reject(error) : resolve()));
    }
  }
}

// Disposable SQL model only; not a migration, HTTP handler or ContaReceber replacement.
async function rehearseSettlement(f: Awaited<ReturnType<typeof realCrmFixture>>, ctx: { groupId: string; empresaId: string; actorId: string; requestId: string },
  orderId: string, installments: ReturnType<typeof projetarParcelasFaturamento>) {
  const identity = [orderId, ctx.groupId, ctx.empresaId];
  const accounting = [randomUUID(), randomUUID()];
  const otherAccounting = [randomUUID(), randomUUID()];
  assert.match(f.role, /^crm_test_role_[a-f0-9]{18}$/);
  const candidate = await readFile(new URL('../schema-candidates/contas_receber_pedido.sql', import.meta.url), 'utf8');
  await assert.rejects(f.exec(candidate), /CONTA_RECEBER_DEPENDENCIA_LOCAL_AUSENTE: centros_custo/);
  await assert.rejects(f.admin.withTransaction(async tx => {
    assert.match(f.schema, /^crm_test_[a-f0-9]{18}$/);
    await tx.query(`SET LOCAL search_path TO "${f.schema}",pg_catalog,public`);
    await tx.query(candidate);
  }), /CONTA_RECEBER_SCHEMA_ISOLADO_OBRIGATORIO/);
  await f.admin.withTransaction(async tx => {
    const { rows: [scope] } = await tx.query('SELECT current_schemas(false)::text[] AS schemas');
    assert.match(scope.schemas[0], /^crm_test_[a-f0-9]{18}$/);
    assert.deepEqual(scope.schemas.slice(1), ['pg_catalog']);
    await tx.query(`CREATE TABLE centros_custo (
      id uuid, group_id uuid, empresa_id uuid, descricao text NOT NULL, PRIMARY KEY(id,group_id,empresa_id));
      CREATE TABLE plano_contas (
      id uuid, group_id uuid, empresa_id uuid, descricao_conta text NOT NULL, PRIMARY KEY(id,group_id,empresa_id))`);
    for (const [table, index] of [['centros_custo', 0], ['plano_contas', 1]] as const) {
      await tx.query(`INSERT INTO ${table} VALUES ($1,$2,$3,'Synthetic A'),($4,$2,$5,'Synthetic B')`,
        [accounting[index], ctx.groupId, ctx.empresaId, otherAccounting[index], ID.empresaB]);
      await tx.query(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY;
        ALTER TABLE ${table} FORCE ROW LEVEL SECURITY;
        CREATE POLICY rehearsal_accounting_read ON ${table} FOR SELECT TO "${f.role}"
        USING (group_id=NULLIF(current_setting('app.group_id',true),'')::uuid
          AND empresa_id=NULLIF(current_setting('app.empresa_id',true),'')::uuid);
        GRANT SELECT ON ${table} TO "${f.role}"`);
    }
    await tx.query(candidate);
    await tx.query(`GRANT SELECT, INSERT ON contas_receber, contas_receber_recebimentos TO "${f.role}";
      GRANT UPDATE(valor_recebido) ON contas_receber TO "${f.role}"`);
  });
  const inCompany = <T>(company: string, fn: (tx: DbQueryExecutor) => Promise<T>) => f.data.withTransaction(async tx => {
    await tx.query("SELECT set_config('app.group_id',$1,true),set_config('app.empresa_id',$2,true)", [ctx.groupId, company]);
    return fn(tx);
  });
  const db: DbClient = { ...f.data,
    withTransaction: fn => inCompany(ctx.empresaId, fn),
    query: (sql, params) => inCompany(ctx.empresaId, tx => tx.query(sql, params)),
  };
  const audit = new PostgresAuditRepository(db);
  const { rows: [role] } = await db.query('SELECT current_user AS name,rolsuper,rolbypassrls FROM pg_roles WHERE rolname=current_user');
  assert.deepEqual(role, { name: f.role, rolsuper: false, rolbypassrls: false });
  const scoped = 'pedido_id=$1 AND group_id=$2 AND empresa_id=$3';
  const bill = (fail = false, costCenter: string | null = accounting[0], account: string | null = accounting[1]) => db.withTransaction(async tx => {
    assert.equal((await tx.query('SELECT id FROM pedidos WHERE id=$1 AND group_id=$2 AND empresa_id=$3 FOR UPDATE', identity)).rowCount, 1);
    if ((await tx.query('SELECT 1 FROM contas_receber WHERE ' + scoped, identity)).rowCount) return false;
    for (const part of installments) await tx.query('INSERT INTO contas_receber VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
      [...identity, part.ordem, part.vencimento, part.valor, costCenter, account]);
    await audit.append({ ...ctx, entity: 'FaturamentoEnsaio', entityId: orderId, action: 'create' }, tx);
    if (fail) throw new Error('REHEARSAL_BILLING_ROLLBACK');
    return true;
  });
  await assert.rejects(bill(false, null), { code: '23502' });
  await assert.rejects(bill(false, accounting[0], null), { code: '23502' });
  await assert.rejects(bill(false, otherAccounting[0]), { code: '23503' });
  await assert.rejects(bill(false, accounting[0], otherAccounting[1]), { code: '23503' });
  await assert.rejects(bill(true), /REHEARSAL_BILLING_ROLLBACK/);
  assert.equal((await db.query('SELECT 1 FROM contas_receber WHERE ' + scoped, identity)).rowCount, 0);
  assert.equal((await audit.listByEntity('FaturamentoEnsaio', orderId)).length, 0);
  assert.deepEqual((await Promise.all([bill(), bill()])).sort(), [false, true]);
  assert.equal((await db.query('SELECT 1 FROM contas_receber WHERE ' + scoped, identity)).rowCount, installments.length);
  assert.equal((await audit.listByEntity('FaturamentoEnsaio', orderId)).length, 1);
  await inCompany(ID.empresaB, async tx => {
    assert.equal((await tx.query('SELECT * FROM contas_receber')).rowCount, 0);
    assert.equal((await tx.query('UPDATE contas_receber SET valor_recebido=0')).rowCount, 0);
  });
  await assert.rejects(inCompany(ID.empresaB, tx => tx.query(
    'INSERT INTO contas_receber_recebimentos VALUES ($1,$2,$3,$4,$5,$6)', [...identity, installments[0].ordem, 'cross-company', '0.01'],
  )), { code: '42501' });

  const receive = (part: number, event: string, amount: string, company = ctx.empresaId, fail = false) => db.withTransaction(async tx => {
    const key = [orderId, ctx.groupId, company, part];
    if (!(await tx.query('SELECT 1 FROM contas_receber WHERE ' + scoped + ' AND parcela=$4 FOR UPDATE', key)).rowCount)
      throw new Error('REHEARSAL_TITLE_NOT_FOUND');
    const prior = await tx.query('SELECT valor::text FROM contas_receber_recebimentos WHERE ' + scoped + ' AND parcela=$4 AND evento=$5', [...key, event]);
    if (prior.rows[0]) {
      if (prior.rows[0].valor !== amount) throw new Error('REHEARSAL_EVENT_CONFLICT');
      return false;
    }
    await tx.query('INSERT INTO contas_receber_recebimentos VALUES ($1,$2,$3,$4,$5,$6)', [...key, event, amount]);
    await tx.query('UPDATE contas_receber SET valor_recebido=valor_recebido+$5 WHERE ' + scoped + ' AND parcela=$4', [...key, amount]);
    await audit.append({ ...ctx, entity: 'RecebimentoEnsaio', entityId: orderId, action: 'create', afterData: { part, event, amount } }, tx);
    if (fail) throw new Error('REHEARSAL_RECEIPT_ROLLBACK');
    return true;
  });
  const balance = async () => (await db.query('SELECT sum(valor-valor_recebido)::text AS amount FROM contas_receber WHERE ' + scoped, identity)).rows[0].amount;
  const opening = await balance();
  const first = installments[0];
  const asCents = (value: string) => BigInt(value.replace('.', ''));
  const money = (cents: bigint) => `${cents / 100n}.${String(cents % 100n).padStart(2, '0')}`;
  assert.ok(asCents(first.valor) > 1n);
  await assert.rejects(receive(first.ordem, 'partial', '0.01', ID.empresaB), /REHEARSAL_TITLE_NOT_FOUND/);
  await assert.rejects(receive(first.ordem, 'partial', '0.01', ctx.empresaId, true), /REHEARSAL_RECEIPT_ROLLBACK/);
  assert.equal(await balance(), opening);
  assert.equal((await audit.listByEntity('RecebimentoEnsaio', orderId)).length, 0);
  assert.deepEqual((await Promise.all([receive(first.ordem, 'partial', '0.01'), receive(first.ordem, 'partial', '0.01')])).sort(), [false, true]);
  assert.equal(await balance(), money(asCents(opening) - 1n));
  await assert.rejects(receive(first.ordem, 'partial', '0.02'), /REHEARSAL_EVENT_CONFLICT/);
  for (const part of installments) {
    const amount = part === first ? money(asCents(part.valor) - 1n) : part.valor;
    assert.equal(await receive(part.ordem, 'settle', amount), true);
    assert.equal(await receive(part.ordem, 'settle', amount), false);
  }
  assert.equal(await balance(), '0.00');
  assert.equal((await audit.listByEntity('RecebimentoEnsaio', orderId)).length, installments.length + 1);
  await f.exec(`DELETE FROM contas_receber_recebimentos; DELETE FROM contas_receber;
    GRANT SELECT ON condicoes_pagamento,condicao_pagamento_parcelas,condicao_pagamento_empresas TO "${f.role}"`);
  for (const table of ['condicoes_pagamento', 'condicao_pagamento_parcelas', 'condicao_pagamento_empresas']) {
    const company = table === 'condicao_pagamento_empresas' ? " AND empresa_id=NULLIF(current_setting('app.empresa_id',true),'')::uuid" : '';
    await f.exec(`CREATE POLICY rehearsal_terms_read ON ${table} FOR SELECT TO "${f.role}"
      USING(group_id=NULLIF(current_setting('app.group_id',true),'')::uuid${company})`);
  }
  const authId = randomUUID();
  const permissions = { Comercial: { pedidos: ['faturar'] }, Financeiro: { contas_receber: ['visualizar','baixar'] } };
  await f.admin.query('UPDATE profiles SET auth_user_id=$1,permissoes=$2 WHERE id=$3', [authId, permissions, ctx.actorId]);
  const issuedTokens = new Set<string>();
  const identityServer = createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json');
    const user = { id: authId, email: 'financeiro@synthetic.invalid' };
    if (req.method === 'POST' && req.url === '/auth/v1/token?grant_type=password') {
      req.resume();
      const token = randomUUID();
      issuedTokens.add(token);
      res.end(JSON.stringify({ access_token: token, token_type: 'bearer', expires_in: 3600, user }));
    } else if (issuedTokens.has(req.headers.authorization?.replace(/^Bearer /, '') ?? '')) {
      res.end(JSON.stringify(user));
    } else {
      res.statusCode = 401;
      res.end('{}');
    }
  }).listen(0, '127.0.0.1');
  await once(identityServer, 'listening');
  const identityAddress = identityServer.address();
  assert.ok(identityAddress && typeof identityAddress !== 'string');
  const config = loadConfig({ ERP_ENV: 'hml', DATABASE_URL: 'postgresql://synthetic@localhost/erp_test',
    SUPABASE_URL: `http://127.0.0.1:${identityAddress.port}`, SUPABASE_ANON_KEY: 'synthetic' });
  const { app } = createApp({ config, db: createPoolDbClient(f.data.pool!), authDb: f.admin,
    tenantContextEnabled: true, pedidoFinanceiroEnabled: true,
  });
  const listener = app.listen(0, '127.0.0.1');
  try {
    await once(listener, 'listening');
    const address = listener.address();
    assert.ok(address && typeof address !== 'string');
    const origin = `http://127.0.0.1:${address.port}`;
    const url = `${origin}/api/v1/pedidos/${orderId}`;
    const login = async (): Promise<string> => {
      const response = await fetch(origin + '/api/v1/auth/session', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'financeiro@synthetic.invalid', password: 'synthetic-only' }),
      });
      assert.equal(response.status, 200);
      return (await response.json()).data.access_token;
    };
    let token = await login();
    const http = (path: string, body?: object, empresa = ctx.empresaId, authenticated = true) => fetch(url + path, {
      method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), signal: AbortSignal.timeout(5000),
      headers: { 'x-group-id': ctx.groupId, 'x-empresa-id': empresa, 'content-type': 'application/json',
        ...(authenticated ? { authorization: `Bearer ${token}` } : {}) },
    });
    const billing = { centro_custo_id: accounting[0], plano_contas_id: accounting[1] };
    const catalog = await http('/vinculos-contabeis');
    assert.equal(catalog.status, 200);
    assert.deepEqual((await catalog.json()).data, {
      centros: [{ id: accounting[0], descricao: 'Synthetic A' }],
      planos: [{ id: accounting[1], descricao: 'Synthetic A' }],
    });
    assert.equal((await http('/vinculos-contabeis', undefined, ID.empresaA2)).status, 404);
    assert.equal((await http('/faturar', billing, ctx.empresaId, false)).status, 401);
    assert.equal((await http('/faturar', {})).status, 422);
    assert.equal((await http('/faturar', { ...billing, plano_contas_id: otherAccounting[1] })).status, 422);
    await f.admin.query("UPDATE profiles SET permissoes='{}'::jsonb WHERE id=$1", [ctx.actorId]);
    assert.equal((await http('/vinculos-contabeis')).status, 403);
    assert.equal((await http('/faturar', billing)).status, 403);
    await f.admin.query('UPDATE profiles SET permissoes=$1 WHERE id=$2', [permissions, ctx.actorId]);
    await f.exec(`CREATE FUNCTION rehearsal_finance_audit_failure() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN IF NEW.entity IN ('FaturamentoPedido','EstornoRecebimentoPedido') THEN RAISE EXCEPTION 'REHEARSAL_AUDIT_FAILURE'; END IF; RETURN NEW; END $$;
      CREATE TRIGGER rehearsal_finance_audit_failure BEFORE INSERT ON audit_logs
      FOR EACH ROW EXECUTE FUNCTION rehearsal_finance_audit_failure()`);
    assert.equal((await http('/faturar', billing)).status, 500);
    assert.equal((await http('/titulos')).status, 404);
    await f.exec('DROP TRIGGER rehearsal_finance_audit_failure ON audit_logs');
    const replay = await Promise.all([http('/faturar', billing), http('/faturar', billing)]);
    const responses = await Promise.all(replay.map(r => r.json()));
    assert.deepEqual(replay.map(r => r.status), [200, 200], responses.map(r => r.error?.code).join(','));
    assert.deepEqual(responses.map(r => r.data.replay).sort(), [false, true]);
    for (const response of responses) {
      assert.deepEqual(response.data.titulos.map(({ pedido_id, parcela }: { pedido_id: string; parcela: number }) =>
        [pedido_id, parcela]), installments.map(part => [orderId, part.ordem]));
    }
    assert.equal((await http('/titulos', undefined, ID.empresaB)).status, 403);
    assert.equal((await http('/titulos', undefined, ID.empresaA2)).status, 404);
    assert.equal((await http('/titulos/baixa', { parcela: first.ordem, evento: 'cross', valor: '0.01' }, ID.empresaA2)).status, 404);
    const partial = await http('/titulos/baixa', { parcela: first.ordem, evento: 'partial', valor: '0.01' });
    assert.equal(partial.status, 200);
    const partialTitle = (await partial.json()).data.titulos[0];
    assert.equal(partialTitle.pedido_id, orderId);
    assert.equal(partialTitle.parcela, first.ordem);
    assert.equal(partialTitle.saldo, money(asCents(first.valor) - 1n));
    for (const part of installments) {
      const payload = { parcela: part.ordem, evento: 'settle', valor: part === first ? money(asCents(part.valor) - 1n) : part.valor };
      const paid = await http('/titulos/baixa', payload);
      assert.equal(paid.status, 200);
      const repeated = await http('/titulos/baixa', payload);
      assert.equal(repeated.status, 200);
      assert.equal((await repeated.json()).data.replay, true);
    }
    const originalToken = token;
    issuedTokens.delete(originalToken);
    const oldSession = await http('/titulos');
    assert.equal(oldSession.status, 401);
    token = await login();
    assert.notEqual(token, originalToken);
    const reopened = await http('/titulos');
    assert.equal(reopened.status, 200);
    assert.deepEqual((await reopened.json()).data.map(({ pedido_id, parcela, saldo }: { pedido_id: string; parcela: number; saldo: string }) =>
      [pedido_id, parcela, saldo]), installments.map(part => [orderId, part.ordem, '0.00']));
    const replayAfterLogin = await http('/titulos/baixa', { parcela: first.ordem, evento: 'partial', valor: '0.01' });
    assert.equal(replayAfterLogin.status, 200);
    assert.equal((await replayAfterLogin.json()).data.replay, true);
    const reverse = '/titulos/estorno';
    const payment = { parcela: first.ordem, evento: 'partial', valor: '0.01' };
    const minimum = { ...payment, motivo: 'AB😀' };
    assert.equal((await http(reverse, minimum)).status, 403);
    permissions.Financeiro.contas_receber.push('estornar');
    await f.admin.query('UPDATE profiles SET permissoes=$1 WHERE id=$2', [permissions, ctx.actorId]);
    assert.equal((await http(reverse, minimum, ctx.empresaId, false)).status, 401);
    assert.equal((await http(reverse, minimum, ID.empresaA2)).status, 404);
    const event = { ...payment, motivo: 'Lançamento duplicado'.padEnd(499, 'a') + '😀' };
    // Detect an attempted UPDATE even if a later constraint would roll it back.
    await f.exec(`CREATE FUNCTION unexpected_reversal_update() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN RAISE EXCEPTION 'UNEXPECTED_REVERSAL_UPDATE'; END $$;
      CREATE TRIGGER unexpected_reversal_update BEFORE UPDATE ON contas_receber
      FOR EACH STATEMENT EXECUTE FUNCTION unexpected_reversal_update()`);
    // Original title reads, payments and retries above run before reversal storage is installed.
    const listPath = '/titulos/baixas?parcela=' + first.ordem;
    const missing = [await http(listPath), await http(reverse, minimum)];
    assert.deepEqual(missing.map(response => response.status), [503, 503]);
    for (const response of missing) {
      assert.equal(response.headers.get('cache-control'), 'no-store');
      const payload = await response.json();
      assert.equal(payload.error.code, 'ESTORNO_INDISPONIVEL');
      assert.equal(Object.hasOwn(payload, 'data'), false);
      assert.doesNotMatch(JSON.stringify(payload), /contas_receber|42P01|schema/i);
    }
    assert.equal((await audit.listByEntity('EstornoRecebimentoPedido', orderId)).length, 0);
    assert.deepEqual((await (await http('/titulos')).json()).data, (await (await http('/titulos/baixa', payment)).json()).data.titulos);
    await f.admin.query("UPDATE profiles SET permissoes='{}'::jsonb WHERE id=$1", [ctx.actorId]);
    assert.equal((await http(listPath)).status, 403);
    assert.equal((await http(reverse, minimum)).status, 403);
    await f.admin.query('UPDATE profiles SET permissoes=$1 WHERE id=$2', [permissions, ctx.actorId]);
    await f.admin.withTransaction(async tx => {
      await tx.query(await readFile(new URL('../schema-candidates/contas_receber_estornos.sql', import.meta.url), 'utf8'));
      await tx.query(`GRANT SELECT, INSERT ON contas_receber_estornos TO "${f.role}"`);
    });
    for (const motivo of [undefined, null, '', '   ', 'ab', '...', 'a'.repeat(501), 'erro\nlinha', 'erro\u202e',
      'A😀', 'A\u0301😀', event.motivo + 'a']) {
      assert.equal((await http(reverse, { ...payment, motivo })).status, 422);
    }
    await f.exec('DROP TRIGGER unexpected_reversal_update ON contas_receber; DROP FUNCTION unexpected_reversal_update()');
    assert.equal(await balance(), '0.00');
    assert.equal((await db.query('SELECT 1 FROM contas_receber_estornos WHERE ' + scoped, identity)).rowCount, 0);
    assert.equal((await audit.listByEntity('EstornoRecebimentoPedido', orderId)).length, 0);
    assert.equal((await http(reverse, { ...event, actor_id: randomUUID() })).status, 422);
    assert.equal((await http(reverse, { ...event, evento: 'missing' })).status, 404);
    assert.equal((await http(reverse, { ...event, valor: '0.02' })).status, 409);
    await f.exec(`CREATE TRIGGER rehearsal_finance_audit_failure BEFORE INSERT ON audit_logs
      FOR EACH ROW EXECUTE FUNCTION rehearsal_finance_audit_failure()`);
    assert.equal((await http(reverse, event)).status, 500);
    assert.equal((await (await http('/titulos')).json()).data[0].saldo, '0.00');
    await f.exec('DROP TRIGGER rehearsal_finance_audit_failure ON audit_logs');
    await f.admin.query('UPDATE profiles SET permissoes=$1 WHERE id=$2',
      [{ Financeiro: { contas_receber: ['estornar'] } }, ctx.actorId]);
    assert.equal((await http('/titulos')).status, 403);
    assert.equal((await http('/titulos/baixas?parcela=1')).status, 403);
    const reversals = await Promise.all([http(reverse, event), http(reverse, event)]);
    const results = await Promise.all(reversals.map(async response => {
      assert.equal(response.status, 200);
      const { data } = await response.json();
      assert.deepEqual(data, { ...payment, replay: data.replay });
      return data.replay;
    }));
    assert.deepEqual(results.sort(), [false, true]);
    await f.admin.query('UPDATE profiles SET permissoes=$1 WHERE id=$2', [permissions, ctx.actorId]);
    issuedTokens.delete(token);
    token = await login();
    assert.equal((await (await http('/titulos/baixa', payment)).json()).data.replay, true);
    assert.equal((await (await http('/titulos')).json()).data[0].saldo, '0.01');
    assert.equal((await http(reverse, { ...event, motivo: 'Outro motivo' })).status, 409);
    const reverseReplay = await http(reverse, { ...event, motivo: '  ' + event.motivo.normalize('NFD') + ' ' });
    assert.equal((await reverseReplay.json()).data.replay, true);
    const logs = await audit.listByEntity('EstornoRecebimentoPedido', orderId);
    assert.equal(logs.length, 1);
    assert.equal(logs[0].actorId, ctx.actorId);
    assert.deepEqual(logs[0].afterData, event);
    const saved = await db.query('SELECT actor_id,motivo FROM contas_receber_estornos WHERE ' + scoped, identity);
    assert.deepEqual(saved.rows, [{ actor_id: ctx.actorId, motivo: event.motivo }]);
    assert.equal((await audit.listByEntity('FaturamentoPedido', orderId)).length, 1);
    assert.equal((await audit.listByEntity('RecebimentoPedido', orderId)).length, installments.length + 1);

    // Independent acceptance fixture for exact partial, settlement and reversal amounts.
    const parcela = 120;
    await f.admin.query(`INSERT INTO contas_receber
      (pedido_id, group_id, empresa_id, parcela, data_vencimento, valor, centro_custo_id, plano_contas_id)
      VALUES ($1,$2,$3,$4,CURRENT_DATE,1000,$5,$6)`,
      [orderId, ctx.groupId, ctx.empresaId, parcela, ...accounting]);
    const list = '/titulos/baixas?parcela=120&limite=1';
    assert.equal((await http(list, undefined, ID.empresaB)).status, 403);
    assert.equal((await http(list, undefined, ID.empresaA2)).status, 404);
    assert.deepEqual((await (await http(list)).json()).data, { baixas: [], proximo_cursor: null });
    const firstPayment = { parcela, evento: 'acceptance-partial', valor: '300.00' };
    const settlement = { parcela, evento: 'acceptance-settlement', valor: '700.00' };
    const readBalance = async () => {
      const response = await http('/titulos');
      assert.equal(response.status, 200);
      return (await response.json()).data.find((title: { parcela: number }) => title.parcela === parcela).saldo;
    };
    assert.equal((await http('/titulos/baixa', firstPayment)).status, 200);
    assert.equal(await readBalance(), '700.00');
    assert.equal((await http('/titulos/baixa', settlement)).status, 200);
    assert.equal(await readBalance(), '0.00');
    const reversal = { ...settlement, motivo: minimum.motivo };
    assert.equal((await (await http(reverse, reversal)).json()).data.replay, false);
    issuedTokens.delete(token);
    token = await login();
    assert.equal(await readBalance(), '700.00');
    assert.equal((await (await http(reverse, reversal)).json()).data.replay, true);
    assert.equal(await readBalance(), '700.00');
    assert.equal((await audit.listByEntity('EstornoRecebimentoPedido', orderId)).length, 2);
    const page = (await (await http(list)).json()).data;
    assert.deepEqual(page, { baixas: [{ pedido_id: orderId, ...firstPayment, estornado: false }],
      proximo_cursor: firstPayment.evento });
    const last = (await (await http(list + '&cursor=' + page.proximo_cursor)).json()).data;
    assert.deepEqual(last, { baixas: [{ pedido_id: orderId, ...settlement, estornado: true }], proximo_cursor: null });
  } finally {
    await Promise.all([listener, identityServer].map(server => new Promise<void>((resolve, reject) =>
      server.close(error => error ? reject(error) : resolve()))));
  }
}

test('Inicializacao financeira e opt-in somente em HML com Auth e contexto tenant', () => {
  const base = {
    NODE_ENV: 'test', ERP_ENV: 'hml',
    DATABASE_URL: 'postgresql://synthetic@localhost/erp_test',
    AUTH_DATABASE_URL: 'postgresql://synthetic@localhost/erp_auth_test',
    ERP_AUTH_MODE: 'supabase_user', ENABLE_TENANT_CONTEXT: 'true',
    SUPABASE_URL: 'https://synthetic.invalid', SUPABASE_ANON_KEY: 'synthetic-not-a-secret',
  };
  const optIn = { ...base, ENABLE_PEDIDO_FINANCEIRO_HML: 'true' };
  assert.equal(loadConfig(base).pedidoFinanceiroEnabled, false);
  assert.equal(loadConfig(optIn).pedidoFinanceiroEnabled, true);
  for (const invalid of [
    { ERP_ENV: 'dev' }, { ENABLE_TENANT_CONTEXT: 'false' }, { ERP_AUTH_MODE: 'dev_headers' },
  ]) {
    assert.throws(() => loadConfig({ ...optIn, ...invalid }), /Pedido financeiro requires HML/);
  }
});

test('Composição persistida: Cliente→Orçamento→Pedido→Expedição, rollback, replay, parcial, devolução e cancelamento', async () => {
  const f = await localCrmFixture();
  try { await journey(f); } finally { await f.close(); }
});

if (process.env.DATABASE_URL) test('Composição PostgreSQL real isolado executa o mesmo percurso canônico', async () => {
  const f = await realCrmFixture(process.env.DATABASE_URL!, { restrictedLogin: true });
  try { await journey(f, f); } finally { await f.close(); }
});

test('Leitores comerciais persistidos nao promovem ator nem tenant trocados durante validacao SQL', async () => {
  const f = await localCrmFixture();
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'false', DATABASE_URL: 'postgresql://synthetic@localhost/erp_test' });
  const ctx = { groupId: ID.groupA, empresaId: ID.empresaA, actorId: ID.runtimeActorA, requestId: 'synthetic-read-context' };
  let afterTenant: (() => void) | undefined;
  let mutations = 0;
  const db: typeof f.admin = { ...f.admin, query: async (sql, params) => {
    const result = await f.admin.query(sql, params);
    if (afterTenant && sql === 'SELECT 1 AS ok FROM empresas WHERE id = $1 AND group_id = $2 LIMIT 1') {
      const mutate = afterTenant;
      afterTenant = undefined;
      mutations++;
      mutate();
    }
    return result;
  } };
  try {
    const runtime = createApp({ config, db, useMemory: false });
    const link = await runtime.clienteService.getEmpresaLink(ctx, ID.clientePjA, ID.empresaA);
    const quote = await runtime.orcamentoService.create(ctx, { cliente_empresa_id: link.id,
      condicao_pagamento_id: ID.condicaoPagamentoA, validade_em: '2027-06-01T00:00:00.000Z',
      itens: [{ produto_id: ID.produtoA, unidade_id: ID.unidadeA, descricao: 'Synthetic immutable read',
        unidade_sigla: 'KG', quantidade: '2', preco_unitario: '999', desconto: '0' }] });
    const order = await runtime.pedidoService.convert(ctx, quote.id,
      { tipo_operacao: 'RETIRADA', data_entrega_solicitada: '2027-06-01T00:00:00.000Z' });
    const snapshot = async () => (await f.admin.query(`SELECT
      (SELECT jsonb_agg(to_jsonb(q) ORDER BY id) FROM orcamentos q) quotes,
      (SELECT jsonb_agg(to_jsonb(i) ORDER BY id) FROM orcamento_itens i) quote_items,
      (SELECT jsonb_agg(to_jsonb(p) ORDER BY id) FROM pedidos p) orders,
      (SELECT jsonb_agg(to_jsonb(i) ORDER BY id) FROM pedido_itens i) order_items,
      (SELECT jsonb_agg(to_jsonb(h) ORDER BY id) FROM pedido_historico h) history,
      (SELECT jsonb_agg(to_jsonb(a) ORDER BY id) FROM audit_logs a) audit,
      (SELECT jsonb_agg(to_jsonb(s) ORDER BY group_id,entity_name) FROM entity_code_sequences s) sequences`)).rows;
    const before = await snapshot();
    const readers = [
      async (input: typeof ctx) => [await runtime.orcamentoService.get(input, quote.id)],
      async (input: typeof ctx) => (await runtime.orcamentoService.list(input)).data,
      async (input: typeof ctx) => [await runtime.pedidoService.get(input, order.id)],
      async (input: typeof ctx) => (await runtime.pedidoService.list(input)).data,
      async (input: typeof ctx) => runtime.pedidoService.history(input, order.id),
    ];
    for (const read of readers) {
      const unauthorized = { ...ctx, actorId: randomUUID() };
      afterTenant = () => Object.assign(unauthorized, ctx);
      await assert.rejects(() => read(unauthorized), (error: unknown) =>
        typeof error === 'object' && error !== null && 'statusCode' in error && error.statusCode === 403);
      assert.equal(afterTenant, undefined);
      const initial = await read({ ...ctx });
      assert.ok(Array.isArray(initial) && initial.length > 0);
      assert.ok(initial.every(row => row.group_id === ctx.groupId && row.empresa_id === ctx.empresaId));
      assert.ok(initial.some(row => 'pedido_id' in row ? row.pedido_id === order.id : row.id === quote.id || row.id === order.id));
      const mutable = { ...ctx };
      afterTenant = () => Object.assign(mutable, { groupId: ID.groupB, empresaId: ID.empresaB, actorId: ID.runtimeActorB });
      assert.deepEqual(await read(mutable), initial);
      assert.equal(afterTenant, undefined);
    }
    assert.equal(mutations, 10);
    assert.deepEqual(await snapshot(), before);
    await assert.rejects(() => runtime.pedidoService.get({ ...ctx, empresaId: ID.empresaB }, order.id));
    await assert.rejects(() => runtime.orcamentoService.get({ ...ctx, actorId: randomUUID() }, quote.id));
    assert.deepEqual(await snapshot(), before);
  } finally { await f.close(); }
});
