import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import express, { type ErrorRequestHandler, type Request } from 'express';
import type { DbClient, DbQueryExecutor } from '../src/db/client.js';
import type { RbacGuard } from '../src/db/rbacGuard.js';
import { mountPedidoFinanceiroRoutes } from '../src/api/pedidoFinanceiroRoutes.js';
import { AppError } from '../src/api/errors.js';

const groupId = '11111111-1111-4111-8111-111111111111';
const empresaId = '22222222-2222-4222-8222-222222222222';
const actorId = '33333333-3333-4333-8333-333333333333';
const pedidoId = '44444444-4444-4444-8444-444444444444';
const otherId = '55555555-5555-4555-8555-555555555555';
type Mode = 'missing-reversals' | 'missing-revoked' | 'unrelated-sql' | 'stable' | 'revoke' | 'context' | 'final-context' | 'missing-auth' | 'group' | 'cross-company' | 'cross-group' | 'bypass' | 'empty';

// Real HTTP route with synthetic verified middleware flags and a transaction double.
// This does not claim Supabase login, PostgreSQL READ ONLY enforcement or operational RBAC.
async function fixture(mode: Mode, suffix = '') {
  const queries: Array<{ sql: string; args: unknown }> = [];
  let currentRequest: Request | undefined;
  let allowed = true;
  let checks = 0;
  let transactions = 0;
  const title = { pedido_id: pedidoId, parcela: 1, data_vencimento: '2026-11-29',
    valor: '100.01', valor_recebido: '0.00', saldo: '100.01' };
  const executor = {
    query: async (sql: string, args?: unknown) => {
      queries.push({ sql, args });
      let rows: Record<string, unknown>[] = [];
      if (sql.includes('to_regclass')) {
        if (mode === 'missing-revoked') allowed = false;
        rows = [{ available: mode !== 'missing-reversals' && mode !== 'missing-revoked' }];
      }
      else if (sql.includes('current_schema()')) rows = [{ ns: 'synthetic_hml',
        path: ['synthetic_hml', 'pg_catalog'], rolsuper: false, rolbypassrls: mode === 'bypass' }];
      if (sql.includes('FROM contas_receber WHERE')) {
        assert.deepEqual(args, suffix ? [pedidoId, groupId, empresaId, 1] : [pedidoId, groupId, empresaId]);
        if (mode === 'revoke') allowed = false;
        if (mode === 'context' && currentRequest) currentRequest.actorId = otherId;
        rows = mode === 'empty' ? [] : [title];
      }
      if (sql.includes('LEFT JOIN contas_receber_estornos') && mode === 'unrelated-sql')
        throw Object.assign(new Error('missing unrelated relation'), { code: '42P01' });
      return { rows, rowCount: rows.length };
    },
  } as unknown as DbQueryExecutor;
  const db = { withTransaction: async (work: (q: DbQueryExecutor) => Promise<unknown>) => {
    transactions++; return work(executor);
  } } as unknown as DbClient;
  const rbac = { assertAllowed: async (_ctx: unknown, module: string, entity: string,
    action: string, options: { executor: unknown; allowGlobalWildcard: boolean }) => {
    checks++;
    assert.deepEqual([module, entity, action], ['Financeiro', 'contas_receber', 'visualizar']);
    assert.equal(options.executor, executor);
    assert.equal(options.allowGlobalWildcard, false);
    const scope = _ctx as { groupId: string; empresaId: string };
    assert.equal(scope.groupId, mode === 'cross-group' ? otherId : groupId);
    assert.equal(scope.empresaId, mode === 'cross-company' ? otherId : empresaId);
    if (!allowed || scope.groupId !== groupId || scope.empresaId !== empresaId)
      throw new AppError(403, 'FORBIDDEN', 'Synthetic denial');
    if (mode === 'final-context' && checks === 2 && currentRequest) currentRequest.groupId = otherId;
  } } as unknown as RbacGuard;
  const app = express();
  app.use((req, _res, next) => {
    req.authVerified = mode !== 'missing-auth'; req.actorId = actorId;
    req.groupId = mode === 'cross-group' ? otherId : groupId;
    req.empresaId = mode === 'group' ? undefined : mode === 'cross-company' ? otherId : empresaId;
    req.scopeType = mode === 'group' ? 'grupo' : 'empresa'; req.requestId = 'synthetic-finance-read';
    currentRequest = req; next();
  });
  mountPedidoFinanceiroRoutes(app, db, rbac);
  const errors: ErrorRequestHandler = (err, _req, res, _next) => {
    const error = err as AppError;
    res.status(error.statusCode || 500).json({ error: { code: error.code } });
  };
  app.use(errors);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  try {
    const response = await fetch(`http://127.0.0.1:${address.port}/api/v1/pedidos/${pedidoId}/titulos${suffix}`);
    return { status: response.status, body: await response.json(), cache: response.headers.get('cache-control'),
      queries, checks, transactions, title };
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
}

test('Pedido titulos: successful read preserves official decimal strings, scope and read-only boundaries', async () => {
  const result = await fixture('stable');
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { data: [result.title] });
  assert.equal(result.cache, 'no-store');
  assert.equal(result.checks, 2);
  assert.equal(result.transactions, 1);
  assert.equal(result.queries[0].sql, 'SET TRANSACTION READ ONLY');
  assert.equal(result.queries.filter(q => q.sql.includes('FROM contas_receber WHERE')).length, 1);
  assert.equal(result.queries.some(q => /^(?:INSERT|UPDATE|DELETE|ALTER|CREATE|DROP)\b/i.test(q.sql)), false);
});

for (const mode of ['revoke', 'context', 'final-context'] as const) {
  test(`Pedido titulos: ${mode} during read never discloses returned rows`, async () => {
    const result = await fixture(mode);
    assert.equal(result.status, mode === 'revoke' ? 403 : 409);
    assert.equal(Object.hasOwn(result.body, 'data'), false);
    assert.equal(result.body.error.code, mode === 'revoke' ? 'FORBIDDEN' : 'FINANCEIRO_CONTEXT_CHANGED');
  });
}

for (const [mode, status, code] of [
  ['missing-auth', 401, 'AUTH_REQUIRED'], ['group', 403, 'EMPRESA_REQUIRED'],
  ['cross-company', 403, 'FORBIDDEN'], ['cross-group', 403, 'FORBIDDEN'], ['bypass', 503, 'FINANCEIRO_SCHEMA_INVALIDO'],
  ['empty', 404, 'TITULO_NAO_ENCONTRADO'],
] as const) {
  test(`Pedido titulos: ${mode} remains fail-closed without a manufactured zero`, async () => {
    const result = await fixture(mode);
    assert.equal(result.status, status);
    assert.deepEqual(result.body, { error: { code } });
    if (mode === 'missing-auth' || mode === 'group') assert.equal(result.transactions, 0);
    if (mode !== 'empty') assert.equal(result.queries.some(q => q.sql.includes('FROM contas_receber WHERE')), false);
  });
}

for (const mode of ['stable', 'revoke', 'context', 'final-context'] as const) {
  test(`Pedido baixas: ${mode} revalida a leitura antes da resposta`, async () => {
    const result = await fixture(mode, '/baixas?parcela=1');
    assert.equal(result.queries[0].sql, 'SET TRANSACTION READ ONLY');
    assert.equal(result.status, mode === 'stable' ? 200 : mode === 'revoke' ? 403 : 409);
    if (mode === 'stable') {
      assert.equal(result.checks, 2);
      assert.equal(result.cache, 'no-store');
      assert.deepEqual(result.queries.at(-1)?.args, [pedidoId, groupId, empresaId, 1, '', 26]);
    } else assert.equal(Object.hasOwn(result.body, 'data'), false);
  });
}

test('Pedido baixas: rejeita filtros inválidos antes da consulta de título', async () => {
  for (const query of ['', 'parcela=0', 'parcela=121', 'parcela=1&limite=51', 'parcela=1&limite=0',
    'parcela=1&cursor=%20', 'parcela=1&parcela=2', 'parcela=1&empresa_id=outra']) {
    const result = await fixture('stable', '/baixas?' + query);
    assert.equal(result.status, 422);
    assert.equal(result.queries.some(q => q.sql.includes('FROM contas_receber')), false);
  }
});

test('Pedido baixas: só informa ausência de estornos após revalidar acesso e sem mascarar outro erro SQL', async () => {
  for (const mode of ['missing-reversals', 'missing-revoked'] as const) {
    const result = await fixture(mode, '/baixas?parcela=1');
    assert.equal(result.checks, 2);
    assert.equal(result.status, mode === 'missing-revoked' ? 403 : 503);
    assert.equal(result.body.error.code, mode === 'missing-revoked' ? 'FORBIDDEN' : 'ESTORNO_INDISPONIVEL');
    assert.equal(result.queries.some(q => q.sql.includes('LEFT JOIN contas_receber_estornos')), false);
  }
  const unrelated = await fixture('unrelated-sql', '/baixas?parcela=1');
  assert.equal(unrelated.status, 500);
  assert.notEqual(unrelated.body.error.code, 'ESTORNO_INDISPONIVEL');
});
