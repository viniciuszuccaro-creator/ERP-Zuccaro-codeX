import { AppError } from '../api/errors.js';
import type { DbClient, DbQueryExecutor, ReadSnapshotOptions } from '../db/client.js';
import { calculatePedido, type Pedido, type PedidoCreate, type PedidoHistorico, type PedidoListFilters, type PedidoRepository, type PedidoScope, type PedidoStatus } from './pedidoTypes.js';

type Row = Record<string, unknown>;
const SELECT = `SELECT p.*,COALESCE((SELECT json_agg(i ORDER BY i.created_at,i.id) FROM pedido_itens i WHERE i.pedido_id=p.id AND i.group_id=p.group_id AND i.empresa_id=p.empresa_id),'[]') itens FROM pedidos p`;

/** Código público estável (produção): não vaza SQL; UI reconhece sem 42703. */
export const PEDIDO_SCHEMA_IDEMPOTENCY_MISSING = 'PEDIDO_SCHEMA_IDEMPOTENCY_MISSING';

function rethrowPedidoSchemaError(error: unknown): never {
  const code = error && typeof error === 'object' && 'code' in error
    ? String((error as { code?: string }).code || '')
    : '';
  const message = error instanceof Error ? error.message : String(error);
  const lower = message.toLowerCase();
  const missingColumn = code === '42703'
    || (lower.includes('column') && (lower.includes('does not exist') || lower.includes('undefined_column')));
  if (missingColumn && (lower.includes('idempotency_key') || lower.includes('payload_fingerprint'))) {
    throw new AppError(
      503,
      PEDIDO_SCHEMA_IDEMPOTENCY_MISSING,
      'Pedido persistence requires migration 044 (idempotency columns)',
    );
  }
  throw error;
}

const map = (row: Row): Pedido => ({
  ...publicRow(row), id: String(row.id), group_id: String(row.group_id), empresa_id: String(row.empresa_id),
  numero: String(row.numero), cliente_empresa_id: String(row.cliente_empresa_id),
  cliente_local_id: row.cliente_local_id == null ? null : String(row.cliente_local_id),
  obra_id: row.obra_id == null ? null : String(row.obra_id), tabela_preco_id: row.tabela_preco_id == null ? null : String(row.tabela_preco_id),
  condicao_pagamento_id: String(row.condicao_pagamento_id), orcamento_id: row.orcamento_id == null ? null : String(row.orcamento_id),
  vendedor_id: String(row.vendedor_id), ativo: Boolean(row.ativo), subtotal: String(row.subtotal), desconto: String(row.desconto), total: String(row.total),
  data_entrega_solicitada: new Date(String(row.data_entrega_solicitada)).toISOString(),
  created_at: new Date(String(row.created_at)).toISOString(), updated_at: new Date(String(row.updated_at)).toISOString(),
  itens: (Array.isArray(row.itens) ? row.itens : JSON.parse(String(row.itens ?? '[]'))).map((item: Row) => ({
    ...item, id: String(item.id), produto_id: String(item.produto_id), unidade_id: String(item.unidade_id),
    descricao: String(item.descricao_snapshot), unidade_sigla: String(item.unidade_snapshot),
    quantidade: String(item.quantidade), preco_unitario: String(item.preco_unitario), desconto: String(item.desconto),
    subtotal: String(item.subtotal), total: String(item.total), requer_producao: Boolean(item.requer_producao),
  })),
});

function publicRow(row: Row): Pedido {
  const safe = { ...row };
  delete safe.idempotency_key;
  delete safe.payload_fingerprint;
  return safe as unknown as Pedido;
}

export class PostgresPedidoRepository implements PedidoRepository {
  constructor(private readonly db: DbClient) {}
  withTransaction<T>(fn: (executor?: DbQueryExecutor) => Promise<T>, options?: ReadSnapshotOptions): Promise<T> { return this.db.withTransaction(fn, options); }
  private run<T>(executor: DbQueryExecutor | undefined, fn: (query: DbQueryExecutor) => Promise<T>): Promise<T> { return executor ? fn(executor) : this.db.withTransaction(fn); }

  async lockIdempotency(scope: PedidoScope, key: string, executor?: DbQueryExecutor): Promise<void> {
    if (!executor) throw new Error('PEDIDO_SHARED_TRANSACTION_REQUIRED');
    await executor.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [JSON.stringify([scope.groupId, scope.empresaId, key])]);
  }

  async getByIdempotencyKey(scope: PedidoScope, key: string, executor?: DbQueryExecutor) {
    try {
      const query = executor ?? this.db;
      const result = await query.query<Row>(`${SELECT} WHERE p.group_id=$1 AND p.empresa_id=$2 AND p.idempotency_key=$3`, [scope.groupId, scope.empresaId, key]);
      return result.rows[0] ? { row: map(result.rows[0]), fingerprint: String(result.rows[0].payload_fingerprint) } : null;
    } catch (error) {
      rethrowPedidoSchemaError(error);
    }
  }

  private async insertItems(query: DbQueryExecutor, scope: PedidoScope, pedidoId: string, data: PedidoCreate, actorId: string) {
    const totals = calculatePedido(data.itens);
    for (const item of totals.itens) await query.query(
      'INSERT INTO pedido_itens(group_id,empresa_id,pedido_id,produto_id,unidade_id,descricao_snapshot,unidade_snapshot,quantidade,preco_unitario,desconto,subtotal,total,requer_producao,created_by,updated_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$14)',
      [scope.groupId, scope.empresaId, pedidoId, item.produto_id, item.unidade_id, item.descricao, item.unidade_sigla, item.quantidade, item.preco_unitario, item.desconto ?? '0', item.subtotal, item.total, item.requer_producao, actorId],
    );
    return totals;
  }

  async get(scope: PedidoScope, id: string, executor: DbQueryExecutor = this.db, lock=false): Promise<Pedido | null> {
    const result = await executor.query<Row>(`${SELECT} WHERE p.id=$1 AND p.group_id=$2 AND p.empresa_id=$3${lock?' FOR UPDATE OF p':''}`, [id, scope.groupId, scope.empresaId]);
    return result.rows[0] ? map(result.rows[0]) : null;
  }

  async getForExpedicao(scope: PedidoScope, id: string, executor?: DbQueryExecutor): Promise<Pedido | null> {
    return this.get(scope, id, executor, true);
  }

  async getByOrcamento(scope: PedidoScope, orcamentoId: string, executor: DbQueryExecutor = this.db): Promise<Pedido | null> {
    const result = await executor.query<Row>(`${SELECT} WHERE p.orcamento_id=$1 AND p.group_id=$2 AND p.empresa_id=$3`, [orcamentoId, scope.groupId, scope.empresaId]);
    return result.rows[0] ? map(result.rows[0]) : null;
  }

  async create(scope: PedidoScope, data: PedidoCreate, actorId: string, executor?: DbQueryExecutor, fingerprint?: string): Promise<Pedido> {
    try {
      return await this.run(executor, async (query) => {
        await query.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`pedido:${scope.empresaId}`]);
        const sequence = await query.query<{ next: string }>('SELECT COALESCE(MAX(numero::int),0)+1 next FROM pedidos WHERE empresa_id=$1', [scope.empresaId]);
        const numero = String(sequence.rows[0]?.next ?? '').padStart(8, '0');
        if (!/^\d{8}$/.test(numero)) throw new Error('PEDIDO_NUMERO_RESERVATION_FAILED');
        const totals = calculatePedido(data.itens);
        const inserted = await query.query<{ id: string }>(
          'INSERT INTO pedidos(group_id,empresa_id,numero,cliente_empresa_id,cliente_local_id,obra_id,tabela_preco_id,condicao_pagamento_id,orcamento_id,vendedor_id,tipo_operacao,data_entrega_solicitada,observacoes,subtotal,desconto,total,idempotency_key,payload_fingerprint,created_by,updated_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$10,$10) RETURNING id',
          [scope.groupId, scope.empresaId, numero, data.cliente_empresa_id, data.cliente_local_id ?? null, data.obra_id ?? null, data.tabela_preco_id ?? null, data.condicao_pagamento_id, data.orcamento_id ?? null, actorId, data.tipo_operacao, data.data_entrega_solicitada, data.observacoes ?? null, totals.subtotal, totals.desconto, totals.total, data.idempotency_key ?? null, fingerprint ?? null],
        );
        const id = String(inserted.rows[0]?.id);
        await this.insertItems(query, scope, id, data, actorId);
        await query.query('INSERT INTO pedido_historico(group_id,empresa_id,pedido_id,status_anterior,status_novo,actor_id) VALUES($1,$2,$3,NULL,$4,$5)', [scope.groupId, scope.empresaId, id, 'EM_ABERTO', actorId]);
        return (await this.get(scope, id, query))!;
      });
    } catch (error) {
      rethrowPedidoSchemaError(error);
    }
  }

  async list(scope: PedidoScope, limit = 50, offset = 0, executor?: DbQueryExecutor, filters: PedidoListFilters = {}) {
    const query = executor ?? this.db;
    // One predicate for the aggregate, filtered count and paged rows.
    const where = `p.group_id=$1 AND p.empresa_id=$2 AND ($3::text IS NULL OR p.numero ILIKE '%'||$3||'%') AND ($4::text IS NULL OR p.status=$4) AND ($5::uuid IS NULL OR p.cliente_empresa_id=$5) AND ($6::text IS NULL OR p.tipo_operacao=$6)
      AND ($7::timestamptz IS NULL OR p.created_at >= $7::timestamptz)
      AND ($8::timestamptz IS NULL OR p.created_at < $8::timestamptz)
      AND (NOT $9::boolean OR p.status <> 'CANCELADO')`;
    const filterParams = [scope.groupId, scope.empresaId, filters.search || null, filters.status || null, filters.clienteEmpresaId || null, filters.tipoOperacao || null,
      filters.periodoInicio ?? null, filters.periodoFim ?? null, filters.excluirCancelados === true];
    const params = [...filterParams, Math.min(200, Math.max(filters.incluirResumo && limit === 0 ? 0 : 1, Math.trunc(limit))), Math.max(0, Math.trunc(offset))];
    if (filters.incluirResumo) {
      // A single statement gives count, exact NUMERIC totals and page the same snapshot.
      // The totals carrier preserves confirmed zero and totals beyond the final page.
      const pageSelect = SELECT.replace('FROM pedidos p', 'FROM filtered p');
      const result = await query.query<{ total: number; valor_total: string; ticket_medio: string; rows: Row[] }>(`WITH filtered AS MATERIALIZED (
          SELECT p.* FROM pedidos p WHERE ${where}
        ), totals AS (
          SELECT count(*)::int AS total,
            round(COALESCE(sum(total),0),6)::text AS valor_total,
            round(COALESCE(avg(total),0),6)::text AS ticket_medio FROM filtered
        ), paged AS (${pageSelect} ORDER BY p.numero DESC,p.id DESC LIMIT $10 OFFSET $11)
        SELECT totals.*,COALESCE((SELECT json_agg(paged) FROM paged),'[]'::json) AS rows FROM totals`, params);
      const row = result.rows[0];
      if (!row || !Array.isArray(row.rows) || !Number.isSafeInteger(row.total) || row.total < 0
        || !/^\d+\.\d{6}$/.test(row.valor_total) || !/^\d+\.\d{6}$/.test(row.ticket_medio)) {
        throw new AppError(503, 'PEDIDO_RESUMO_UNAVAILABLE', 'Complete order summary unavailable');
      }
      return { rows: row.rows.map(map), total: row.total,
        resumo: { valor_total: row.valor_total, ticket_medio: row.ticket_medio } };
    }
    const [count, rows] = await Promise.all([
      query.query<{ total: number }>(`SELECT count(*)::int total FROM pedidos p WHERE ${where}`, filterParams),
      query.query<Row>(`${SELECT} WHERE ${where} ORDER BY p.numero DESC,p.id DESC LIMIT $10 OFFSET $11`, params),
    ]);
    return { rows: rows.rows.map(map), total: Number(count.rows[0]?.total ?? 0) };
  }

  async update(scope: PedidoScope, id: string, data: PedidoCreate, actorId: string, executor?: DbQueryExecutor): Promise<Pedido | null> {
    return this.run(executor, async (query) => {
      const current = await this.get(scope, id, query);
      if (!current || current.status !== 'EM_ABERTO') return null;
      const totals = calculatePedido(data.itens);
      await query.query('UPDATE pedidos SET cliente_empresa_id=$4,cliente_local_id=$5,obra_id=$6,tabela_preco_id=$7,condicao_pagamento_id=$8,tipo_operacao=$9,data_entrega_solicitada=$10,observacoes=$11,subtotal=$12,desconto=$13,total=$14,updated_by=$15 WHERE id=$1 AND group_id=$2 AND empresa_id=$3', [id, scope.groupId, scope.empresaId, data.cliente_empresa_id, data.cliente_local_id ?? null, data.obra_id ?? null, data.tabela_preco_id ?? null, data.condicao_pagamento_id, data.tipo_operacao, data.data_entrega_solicitada, data.observacoes ?? null, totals.subtotal, totals.desconto, totals.total, actorId]);
      await query.query('DELETE FROM pedido_itens WHERE pedido_id=$1 AND group_id=$2 AND empresa_id=$3', [id, scope.groupId, scope.empresaId]);
      await this.insertItems(query, scope, id, data, actorId);
      return this.get(scope, id, query);
    });
  }

  async changeStatus(scope: PedidoScope, id: string, status: PedidoStatus, actorId: string, motivo?: string, executor?: DbQueryExecutor): Promise<Pedido | null> {
    return this.run(executor, async (query) => {
      const current = await this.get(scope, id, query);
      if (!current) return null;
      await query.query('UPDATE pedidos SET status=$4,ativo=$5,updated_by=$6 WHERE id=$1 AND group_id=$2 AND empresa_id=$3', [id, scope.groupId, scope.empresaId, status, status !== 'CANCELADO', actorId]);
      await query.query('INSERT INTO pedido_historico(group_id,empresa_id,pedido_id,status_anterior,status_novo,actor_id,motivo) VALUES($1,$2,$3,$4,$5,$6,$7)', [scope.groupId, scope.empresaId, id, current.status, status, actorId, motivo ?? null]);
      return this.get(scope, id, query);
    });
  }

  async history(scope: PedidoScope, id: string, executor?: DbQueryExecutor): Promise<PedidoHistorico[]> {
    const result = await (executor ?? this.db).query<Row>('SELECT * FROM pedido_historico WHERE pedido_id=$1 AND group_id=$2 AND empresa_id=$3 ORDER BY ordem', [id, scope.groupId, scope.empresaId]);
    return result.rows.map((row) => ({ id: String(row.id), group_id: String(row.group_id), empresa_id: String(row.empresa_id), pedido_id: String(row.pedido_id), status_anterior: row.status_anterior == null ? null : row.status_anterior as PedidoStatus, status_novo: row.status_novo as PedidoStatus, actor_id: String(row.actor_id), motivo: row.motivo == null ? null : String(row.motivo), created_at: new Date(String(row.created_at)).toISOString() }));
  }
}
