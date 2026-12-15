import { AppError } from '../api/errors.js';
import { assertClienteMasterExtraStorage, clienteMasterExtraWrite, projectClienteMasterExtras } from './clienteMasterExtras.js';
import type { DbClient, DbQueryExecutor } from '../db/client.js';
import { normalizeDocumento } from '../db/documentoValidators.js';
import type { ListOptions, Scope } from '../services/tenantCrudService.js';
import type {
  Cliente,
  ClienteListItem,
  ClienteCreate,
  ClienteEmpresa,
  ClienteEmpresaCreate,
  ClienteEmpresaUpdate,
  ClienteUpdate,
} from './clienteTypes.js';
import type {
  ClienteEmpresaListFilter,
  ClienteListFilter,
  ClienteRepository,
} from './inMemoryClienteRepository.js';
import { reserveEntityCodigo } from './reserveEntityCodigo.js';
import { clienteBulkSnapshotSchema } from '../services/clienteBulkLifecycle.js';
import { clienteOperacaoLinksSchema, clienteContatosReplaceSchema } from './clienteTypes.js';
import { foldSearchText, sqlFoldAccentExpr } from '../domain/searchTextNormalize.js';

function mapCliente(row: Record<string, unknown>): Cliente {
  return {
    ...projectClienteMasterExtras(row),
    // Coluna ausente ≠ []; NULL permanece NULL; storage inválido falha fechado.
    ...(Object.hasOwn(row, 'contatos')
      ? {
          contatos: row.contatos === null
            ? null
            : clienteContatosReplaceSchema.parse({
              contatos: row.contatos,
              expectedVersion: '0'.repeat(64),
            }).contatos,
        }
      : {}),
    id: String(row.id),
    group_id: String(row.group_id),
    empresa_id: row.empresa_id == null ? null : String(row.empresa_id),
    codigo: String(row.codigo),
    tipo: String(row.tipo),
    documento: row.documento == null ? null : String(row.documento),
    documento_normalizado: row.documento_normalizado == null ? null : String(row.documento_normalizado),
    nome: row.nome == null ? null : String(row.nome),
    razao_social: row.razao_social == null ? null : String(row.razao_social),
    nome_fantasia: row.nome_fantasia == null ? null : String(row.nome_fantasia),
    nome_social: row.nome_social == null ? null : String(row.nome_social),
    inscricao_estadual: row.inscricao_estadual == null ? null : String(row.inscricao_estadual),
    inscricao_municipal: row.inscricao_municipal == null ? null : String(row.inscricao_municipal),
    email: row.email == null ? null : String(row.email),
    telefone: row.telefone == null ? null : String(row.telefone),
    celular: row.celular == null ? null : String(row.celular),
    status: String(row.status ?? 'Ativo'),
    origem: String(row.origem ?? 'ERP'),
    codigo_legado: row.codigo_legado == null ? null : String(row.codigo_legado),
    legacy_id: row.legacy_id == null ? null : String(row.legacy_id),
    source_system: row.source_system == null ? null : String(row.source_system),
    migration_batch: row.migration_batch == null ? null : String(row.migration_batch),
    observacoes: row.observacoes == null ? null : String(row.observacoes),
    ativo: Boolean(row.ativo),
    created_by: row.created_by == null ? null : String(row.created_by),
    updated_by: row.updated_by == null ? null : String(row.updated_by),
    created_at: String(row.created_at),
    updated_at: String(row.contatos === undefined
      ? row.updated_at
      : row.cliente_updated_at_canonical ?? row.updated_at),
  };
}

function mapTimestamp(value: unknown): string | null {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

function rethrowPaymentConditionError(error: unknown): never {
  if (error instanceof Error && (error as { code?: string }).code === 'P0001'
      && error.message.startsWith('CONDICAO_PAGAMENTO_NOT_AUTHORIZED:')) {
    throw new AppError(409, 'CONDICAO_PAGAMENTO_NOT_AUTHORIZED', 'Payment condition unavailable in company');
  }
  throw error;
}

function mapClienteEmpresa(row: Record<string, unknown>): ClienteEmpresa {
  const ativo = Boolean(row.ativo);
  const situacao = String(row.situacao_comercial ?? 'ATIVO') as ClienteEmpresa['situacao_comercial'];
  const habilitado = Boolean(row.habilitado_operacao);
  const bloqueado = Boolean(row.bloqueado);
  return {
    id: String(row.id),
    group_id: String(row.group_id),
    cliente_id: String(row.cliente_id),
    empresa_id: String(row.empresa_id),
    ativo,
    situacao_comercial: situacao,
    habilitado_operacao: habilitado,
    bloqueado,
    motivo_bloqueio: row.motivo_bloqueio == null ? null : String(row.motivo_bloqueio),
    bloqueado_em: mapTimestamp(row.bloqueado_em),
    bloqueado_por: row.bloqueado_por == null ? null : String(row.bloqueado_por),
    observacao_comercial: row.observacao_comercial == null
      ? null
      : String(row.observacao_comercial),
    tabela_preco_id: row.tabela_preco_id == null ? null : String(row.tabela_preco_id),
    condicao_pagamento_id: row.condicao_pagamento_id == null ? null : String(row.condicao_pagamento_id),
    origem: String(row.origem ?? 'ERP') as ClienteEmpresa['origem'],
    legacy_id: row.legacy_id == null ? null : String(row.legacy_id),
    legacy_code: row.legacy_code == null ? null : String(row.legacy_code),
    source_system: row.source_system == null ? null : String(row.source_system),
    migration_batch: row.migration_batch == null ? null : String(row.migration_batch),
    imported_at: mapTimestamp(row.imported_at),
    created_by: row.created_by == null ? null : String(row.created_by),
    updated_by: row.updated_by == null ? null : String(row.updated_by),
    created_at: mapTimestamp(row.created_at) ?? '',
    updated_at: mapTimestamp(row.updated_at) ?? '',
    elegivel_operacao: ativo && situacao === 'ATIVO' && habilitado && !bloqueado,
  };
}

export class PostgresClienteRepository implements ClienteRepository {
  constructor(private readonly db: DbClient) {}

  withTransaction<T>(fn: (executor?: DbQueryExecutor) => Promise<T>): Promise<T> {
    return this.db.withTransaction(fn);
  }

  async getBulkSnapshot(scope: Scope, id: string, executor: DbQueryExecutor) {
    const result = await executor.query(`SELECT to_jsonb(c) AS snapshot FROM clientes c
      WHERE c.group_id=$1 AND c.id=$2 AND ($3::uuid IS NULL OR c.empresa_id=$3::uuid) FOR UPDATE OF c`,
    [scope.groupId, id, scope.empresaId ?? null]);
    return result.rows.length ? clienteBulkSnapshotSchema.parse(result.rows[0].snapshot) : null;
  }

  async list(filter: Scope & ListOptions): Promise<Cliente[]> {
    const page = await this.listPage({ ...filter, offset: 0 });
    return page.rows;
  }

  async prepareExport(scope: Scope, executor: DbQueryExecutor): Promise<() => Promise<void>> {
    const state = await executor.query(`SELECT current_setting('app.group_id',true) AS group_id,
      NULLIF(current_setting('app.empresa_id',true),'') AS empresa_id,
      current_setting('transaction_isolation') AS isolation, current_setting('row_security') AS row_security`);
    if (state.rows[0]?.group_id !== scope.groupId || state.rows[0]?.empresa_id !== (scope.empresaId ?? null)
      || state.rows[0]?.isolation !== 'read committed') {
      throw new AppError(403, 'CLIENTE_EXPORT_CONTEXT_REQUIRED', 'Matching tenant transaction required');
    }
    await executor.query('LOCK TABLE clientes IN SHARE MODE NOWAIT');
    const previous = state.rows[0]?.row_security;
    if (previous !== 'on' && previous !== 'off') throw new Error('CLIENTE_EXPORT_VISIBILITY_UNVERIFIED');
    // off does not bypass policies: PostgreSQL rejects a query affected by RLS instead of silently filtering.
    await executor.query("SELECT set_config('row_security','off',true)");
    return async () => { await executor.query("SELECT set_config('row_security',$1,true)", [previous]); };
  }

  async listPage(filter: ClienteListFilter, executor?: DbQueryExecutor,
    exportOptions?: { ids?: readonly string[]; exactEmpresa: true }): Promise<{ rows: ClienteListItem[]; total: number }> {
    if (exportOptions && !executor) throw new Error('CLIENTE_EXPORT_TRANSACTION_REQUIRED');
    if (filter.clienteEmpresaId && !filter.operacao) {
      throw new AppError(422, 'VALIDATION_ERROR', 'Exact relationship requires operational scope');
    }
    const query = executor ?? this.db;
    const limit = Math.min(Math.max(filter.limit ?? 50, 1), 200);
    const offset = Math.max(filter.offset ?? 0, 0);
    const params: unknown[] = [filter.groupId];
    const where = ['group_id = $1'];
    if (exportOptions?.exactEmpresa && filter.empresaId != null) {
      params.push(filter.empresaId);
      where.push(`empresa_id = $${params.length}::uuid`);
    }
    if (exportOptions?.ids) {
      params.push(exportOptions.ids);
      where.push(`id = ANY($${params.length}::uuid[])`);
    }
    const ativoFilter = typeof filter.ativo === 'boolean' ? filter.ativo : true;
    params.push(ativoFilter);
    where.push(`ativo = $${params.length}`);
    if (filter.codigo) {
      params.push(filter.codigo);
      where.push(`codigo = $${params.length}`);
    }
    if (filter.documento) {
      params.push(normalizeDocumento(filter.documento));
      where.push(`documento_normalizado = $${params.length}`);
    }
    if (filter.search) {
      const q = `%${foldSearchText(filter.search)}%`;
      const docQ = normalizeDocumento(filter.search);
      params.push(q);
      const searchIdx = params.length;
      const foldedMatch = (
        `${sqlFoldAccentExpr("coalesce(nome,'')")} LIKE $${searchIdx}`
        + ` OR ${sqlFoldAccentExpr("coalesce(razao_social,'')")} LIKE $${searchIdx}`
        + ` OR ${sqlFoldAccentExpr("coalesce(nome_fantasia,'')")} LIKE $${searchIdx}`
        + ` OR ${sqlFoldAccentExpr("coalesce(email,'')")} LIKE $${searchIdx}`
        + ` OR ${sqlFoldAccentExpr("coalesce(telefone,'')")} LIKE $${searchIdx}`
        + ` OR ${sqlFoldAccentExpr("coalesce(celular,'')")} LIKE $${searchIdx}`
        + ` OR ${sqlFoldAccentExpr('codigo')} LIKE $${searchIdx}`
      );
      if (docQ) {
        params.push(`%${docQ}%`);
        where.push(`(
          ${foldedMatch}
          OR documento_normalizado LIKE $${params.length}
        )`);
      } else {
        where.push(`(
          ${foldedMatch}
        )`);
      }
    }
    let operationalLinksSql: string | undefined;
    if (filter.operacao) {
      if (!filter.empresaId || filter.ativo === false || exportOptions) throw new AppError(422, 'CLIENTE_OPERATIONAL_SCOPE_REQUIRED', 'Active company scope required');
      params.push(filter.empresaId);
      operationalLinksSql = `ce.group_id=clientes.group_id AND ce.cliente_id=clientes.id AND ce.empresa_id=$${params.length}
        AND ce.ativo=true AND ce.situacao_comercial='ATIVO' AND ce.habilitado_operacao=true AND ce.bloqueado=false`;
      if (filter.clienteEmpresaId) {
        params.push(filter.clienteEmpresaId);
        where.push(`EXISTS (SELECT 1 FROM cliente_empresas ce WHERE ${operationalLinksSql} AND ce.id=$${params.length}::uuid)`);
      }
      where.push(`EXISTS (SELECT 1 FROM cliente_empresas ce WHERE ${operationalLinksSql})`);
    }
    const whereSql = where.join(' AND ');
    const orderBy = filter.orderBy === 'nome'
      ? `lower(coalesce(nome, razao_social, '')) ${filter.orderDir === 'desc' ? 'DESC' : 'ASC'}`
      : `(NULLIF(regexp_replace(codigo, '\\D', '', 'g'), '')::BIGINT) ${filter.orderDir === 'desc' ? 'DESC' : 'ASC'} NULLS LAST`;

    if (operationalLinksSql) {
      params.push(limit, offset);
      // One statement fixes total, identities and the page to the same snapshot.
      const result = await query.query<{ total: number; rows: Record<string, unknown>[] }>(
        `WITH filtered AS MATERIALIZED (
          SELECT clientes.*, (SELECT jsonb_agg(jsonb_build_object(
            'id',ce.id,'group_id',ce.group_id,'cliente_id',ce.cliente_id,'empresa_id',ce.empresa_id,
            'ativo',ce.ativo,'situacao_comercial',ce.situacao_comercial,'habilitado_operacao',ce.habilitado_operacao,
            'bloqueado',ce.bloqueado,'elegivel_operacao',ce.ativo AND ce.situacao_comercial='ATIVO' AND ce.habilitado_operacao AND NOT ce.bloqueado
          )) FROM cliente_empresas ce WHERE ${operationalLinksSql}) AS operational_links
          FROM clientes WHERE ${whereSql}
        ), page AS (
          SELECT *,row_number() OVER (ORDER BY ${orderBy},created_at DESC,id ASC) AS _ordinal
          FROM filtered ORDER BY ${orderBy},created_at DESC,id ASC
          LIMIT $${params.length - 1} OFFSET $${params.length}
        )
        SELECT (SELECT count(*)::int FROM filtered) AS total,
          coalesce((SELECT jsonb_agg(to_jsonb(page) ORDER BY _ordinal) FROM page),'[]'::jsonb) AS rows`,
        params,
      );
      const page = result.rows[0];
      if (!page || !Number.isSafeInteger(page.total) || page.total < 0 || !Array.isArray(page.rows)) {
        throw new AppError(503, 'CLIENTE_OPERATIONAL_PAGE_INVALID', 'Operational customer page unavailable');
      }
      return {
        total: page.total,
        rows: page.rows.map(row => {
          const parsed = clienteOperacaoLinksSchema.safeParse(row.operational_links);
          if (!parsed.success || parsed.data[0].cliente_id !== String(row.id)
            || parsed.data[0].group_id !== filter.groupId || parsed.data[0].empresa_id !== filter.empresaId) {
            throw new AppError(409, 'CLIENTE_OPERATIONAL_LINK_AMBIGUOUS', 'Ambiguous operational customer link');
          }
          return { ...mapCliente(row), empresa_operacao: parsed.data[0] };
        }),
      };
    }
    const countResult = await query.query(
      `SELECT count(*)::int AS total FROM clientes WHERE ${whereSql}`,
      params,
    );
    const total = Number(countResult.rows[0]?.total ?? 0);
    if (!filter.operacao && !exportOptions && filter.limit === 0) return { rows: [], total };
    params.push(limit, offset);
    const result = await query.query(
      `SELECT * FROM clientes WHERE ${whereSql} ORDER BY ${orderBy}, created_at DESC${exportOptions ? ', id ASC' : ''} LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );
    return {
      rows: result.rows.map((row) => mapCliente(row as Record<string, unknown>)),
      total,
    };
  }

  async getById(scope: Scope, id: string,executor?:DbQueryExecutor,options?:{forUpdate?:boolean}): Promise<Cliente | null> {
    if(options?.forUpdate&&!executor)throw new Error('CLIENTE_ROW_LOCK_REQUIRES_TRANSACTION');
    const result = await (executor??this.db).query(
      `SELECT c.*, to_char(c.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS cliente_updated_at_canonical
       FROM clientes c WHERE group_id = $1 AND id = $2${options?.forUpdate?' FOR UPDATE':''}`,
      [scope.groupId, id],
    );
    const row = result.rows[0] as Record<string, unknown> | undefined;
    return row ? mapCliente(row) : null;
  }

  async findByDocumento(groupId: string, documentoNormalizado: string,executor?:DbQueryExecutor): Promise<Cliente | null> {
    const result = await (executor??this.db).query(
      'SELECT * FROM clientes WHERE group_id = $1 AND documento_normalizado = $2 LIMIT 2',
      [groupId, documentoNormalizado],
    );
    if (result.rows.length > 1) {
      throw new AppError(409, 'LEGACY_RECONCILIATION_REQUIRED', 'Ambiguous customer document');
    }
    const row = result.rows[0] as Record<string, unknown> | undefined;
    return row ? mapCliente(row) : null;
  }

  async findByLegacyIdentity(groupId: string, sourceSystem: string, codigoLegado: string): Promise<Cliente | null> {
    const result = await this.db.query('SELECT * FROM clientes WHERE group_id=$1 AND source_system=$2 AND codigo_legado=$3 LIMIT 2',
      [groupId,sourceSystem,codigoLegado]);
    if (result.rows.length > 1) throw new AppError(409,'LEGACY_RECONCILIATION_REQUIRED','Ambiguous imported identity');
    return result.rows[0] ? mapCliente(result.rows[0] as Record<string,unknown>) : null;
  }

  async create(
    scope: Scope,
    data: ClienteCreate,
    actorId?: string | null,
    executor?: DbQueryExecutor,
  ): Promise<Cliente> {
    const raw = data.documento ?? data.cpf_cnpj ?? '';
    const docNorm = normalizeDocumento(raw) || null;
    const empresaId = data.empresa_id ?? scope.empresaId ?? null;

    const execute = async (client: DbQueryExecutor) => {
      const codigo = await reserveEntityCodigo({
        db: client,
        groupId: scope.groupId,
        entityName: 'Cliente',
        table: 'clientes',
        width: 6,
        incomingCodigo: data.codigo,
      });

      const extra = clienteMasterExtraWrite(data, 24);
      await assertClienteMasterExtraStorage(client, extra.columns);
      const insert = await client.query(
        `INSERT INTO clientes (
          group_id, empresa_id, codigo, tipo, documento, documento_normalizado,
          nome, razao_social, nome_fantasia, nome_social,
          inscricao_estadual, inscricao_municipal, email, telefone, celular,
          status, origem, codigo_legado, legacy_id, source_system, migration_batch,
          observacoes, ativo, created_by, updated_by${extra.columns.length ? ', ' + extra.columns.join(', ') : ''}
        ) VALUES (
          $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$24${extra.placeholders.length ? ', ' + extra.placeholders.join(', ') : ''}
        ) RETURNING *, to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS cliente_updated_at_canonical`,
        [
          scope.groupId,
          empresaId,
          codigo,
          data.tipo,
          raw ? String(raw).trim() : docNorm,
          docNorm,
          data.nome ?? null,
          data.razao_social ?? null,
          data.nome_fantasia ?? null,
          data.nome_social ?? null,
          data.inscricao_estadual ?? null,
          data.inscricao_municipal ?? null,
          data.email ?? null,
          data.telefone ?? null,
          data.celular ?? null,
          data.status ?? 'Ativo',
          data.origem ?? 'ERP',
          data.codigo_legado ?? null,
          data.legacy_id ?? null,
          data.source_system ?? null,
          data.migration_batch ?? null,
          data.observacoes ?? null,
          data.ativo ?? true,
          actorId ?? null,
          ...extra.values,
        ],
      );
      const created = mapCliente(insert.rows[0] as Record<string, unknown>);
      if (empresaId) {
        await client.query(
          `INSERT INTO cliente_empresas (
             group_id, cliente_id, empresa_id, ativo, created_by, updated_by
           )
           VALUES ($1,$2,$3,true,$4,$4)
           ON CONFLICT (cliente_id, empresa_id) DO NOTHING`,
          [scope.groupId, created.id, empresaId, actorId ?? null],
        );
      }
      return created;
    };
    return executor ? execute(executor) : this.db.withTransaction(execute);
  }

  async update(scope: Scope, id: string, data: ClienteUpdate,executor?:DbQueryExecutor): Promise<Cliente | null> {
    if(!executor)return this.db.withTransaction(q=>this.update(scope,id,data,q));
    const current = await this.getById(scope, id,executor,{forUpdate:true});
    if (!current) return null;
    if (data.contatos !== undefined && current.contatos === undefined) {
      throw new AppError(503, 'CLIENTE_CONTATOS_STORAGE_REQUIRED', 'Reviewed contacts schema required');
    }
    // A contact-only command must not require UPDATE on unrelated master columns.
    if (data.contatos !== undefined && Object.keys(data).every(key => key === 'contatos')) {
      const result = await executor.query(
        `UPDATE clientes SET contatos=$1::jsonb
         WHERE group_id=$2 AND id=$3
         RETURNING *, to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS cliente_updated_at_canonical`,
        [data.contatos === null ? null : JSON.stringify(data.contatos), scope.groupId, id],
      );
      const row = result.rows[0] as Record<string, unknown> | undefined;
      return row ? mapCliente(row) : null;
    }
    const rawDoc = data.documento !== undefined || data.cpf_cnpj !== undefined
      ? (data.documento ?? data.cpf_cnpj ?? '')
      : undefined;
    const docNorm = rawDoc !== undefined ? (normalizeDocumento(rawDoc) || null) : current.documento_normalizado;
    const documento = rawDoc !== undefined
      ? (rawDoc ? String(rawDoc).trim() : docNorm)
      : current.documento;

    const next = {
      empresa_id: data.empresa_id === undefined ? current.empresa_id : data.empresa_id,
      tipo: data.tipo ?? current.tipo,
      documento,
      documento_normalizado: docNorm,
      nome: data.nome === undefined ? current.nome : data.nome,
      razao_social: data.razao_social === undefined ? current.razao_social : data.razao_social,
      nome_fantasia: data.nome_fantasia === undefined ? current.nome_fantasia : data.nome_fantasia,
      nome_social: data.nome_social === undefined ? current.nome_social : data.nome_social,
      inscricao_estadual: data.inscricao_estadual === undefined ? current.inscricao_estadual : data.inscricao_estadual,
      inscricao_municipal: data.inscricao_municipal === undefined ? current.inscricao_municipal : data.inscricao_municipal,
      email: data.email === undefined ? current.email : data.email,
      telefone: data.telefone === undefined ? current.telefone : data.telefone,
      celular: data.celular === undefined ? current.celular : data.celular,
      status: data.status ?? current.status,
      origem: data.origem ?? current.origem,
      codigo_legado: data.codigo_legado === undefined ? current.codigo_legado : data.codigo_legado,
      legacy_id: data.legacy_id === undefined ? current.legacy_id : data.legacy_id,
      source_system: data.source_system === undefined ? current.source_system : data.source_system,
      migration_batch: data.migration_batch === undefined ? current.migration_batch : data.migration_batch,
      observacoes: data.observacoes === undefined ? current.observacoes : data.observacoes,
      ativo: data.ativo === undefined ? current.ativo : data.ativo,
    };

    // Omissão de contatos não regrava a coluna; NULL ≠ []; [] = limpeza explícita.
    const extra = clienteMasterExtraWrite(data, data.contatos === undefined ? 23 : 24);
    await assertClienteMasterExtraStorage(executor, extra.columns);
    const result = await executor.query(
      `UPDATE clientes SET
        empresa_id=$1, tipo=$2, documento=$3, documento_normalizado=$4,
        nome=$5, razao_social=$6, nome_fantasia=$7, nome_social=$8,
        inscricao_estadual=$9, inscricao_municipal=$10, email=$11, telefone=$12, celular=$13,
        status=$14, origem=$15, codigo_legado=$16, legacy_id=$17, source_system=$18,
        migration_batch=$19, observacoes=$20, ativo=$21${data.contatos === undefined ? '' : ', contatos=$24::jsonb'}${extra.assignments.length ? ', ' + extra.assignments.join(', ') : ''}
       WHERE group_id=$22 AND id=$23
       RETURNING *, to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS cliente_updated_at_canonical`,
      [
        next.empresa_id, next.tipo, next.documento, next.documento_normalizado,
        next.nome, next.razao_social, next.nome_fantasia, next.nome_social,
        next.inscricao_estadual, next.inscricao_municipal, next.email, next.telefone, next.celular,
        next.status, next.origem, next.codigo_legado, next.legacy_id, next.source_system,
        next.migration_batch, next.observacoes, next.ativo,
        scope.groupId, id,
        ...(data.contatos === undefined ? [] : [data.contatos === null ? null : JSON.stringify(data.contatos)]),
        ...extra.values,
      ],
    );
    const row = result.rows[0] as Record<string, unknown> | undefined;
    return row ? mapCliente(row) : null;
  }

  private async setActive(scope: Scope, id: string, active: boolean, executor?: DbQueryExecutor): Promise<Cliente | null> {
    if (!executor) return this.db.withTransaction(query => this.setActive(scope, id, active, query));
    const current = await this.getById(scope, id, executor, { forUpdate: true });
    if (!current) return null;
    const result = await executor.query(
      `UPDATE clientes SET ativo=$1, status=$2
       WHERE group_id=$3 AND id=$4
       RETURNING *, to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS cliente_updated_at_canonical`,
      [active, active ? 'Ativo' : 'Inativo', scope.groupId, id],
    );
    const row = result.rows[0] as Record<string, unknown> | undefined;
    return row ? mapCliente(row) : null;
  }

  softDelete(scope: Scope, id: string,executor?:DbQueryExecutor) {
    return this.setActive(scope, id, false, executor);
  }

  restore(scope: Scope, id: string,executor?:DbQueryExecutor) {
    return this.setActive(scope, id, true, executor);
  }

  async listEmpresaLinks(
    filter: ClienteEmpresaListFilter,
  ): Promise<{ rows: ClienteEmpresa[]; total: number }> {
    const limit = Math.min(Math.max(filter.limit ?? 50, 1), 200);
    const offset = Math.max(filter.offset ?? 0, 0);
    const params: unknown[] = [filter.groupId, filter.clienteId];
    const where = ['ce.group_id = $1', 'ce.cliente_id = $2'];
    params.push(typeof filter.ativo === 'boolean' ? filter.ativo : true);
    where.push(`ce.ativo = $${params.length}`);
    if (filter.empresaId) {
      params.push(filter.empresaId);
      where.push(`ce.empresa_id = $${params.length}`);
    }
    if (filter.situacaoComercial) {
      params.push(filter.situacaoComercial);
      where.push(`ce.situacao_comercial = $${params.length}`);
    }
    if (typeof filter.bloqueado === 'boolean') {
      params.push(filter.bloqueado);
      where.push(`ce.bloqueado = $${params.length}`);
    }
    if (filter.search) {
      params.push(`%${filter.search.toLowerCase()}%`);
      where.push(`(
        lower(ce.empresa_id::text) LIKE $${params.length}
        OR lower(ce.situacao_comercial) LIKE $${params.length}
        OR lower(coalesce(ce.observacao_comercial, '')) LIKE $${params.length}
        OR lower(coalesce(ce.legacy_id, '')) LIKE $${params.length}
        OR lower(coalesce(ce.legacy_code, '')) LIKE $${params.length}
        OR lower(coalesce(ce.source_system, '')) LIKE $${params.length}
      )`);
    }
    const whereSql = where.join(' AND ');
    const orderColumn = filter.orderBy === 'empresa'
      ? 'ce.empresa_id'
      : filter.orderBy === 'situacao'
        ? 'ce.situacao_comercial'
        : 'ce.created_at';
    const orderDirection = filter.orderDir === 'desc' ? 'DESC' : 'ASC';
    const count = await this.db.query(
      `SELECT count(*)::int AS total FROM cliente_empresas ce WHERE ${whereSql}`,
      params,
    );
    params.push(limit, offset);
    const result = await this.db.query(
      `SELECT ce.* FROM cliente_empresas ce
       WHERE ${whereSql}
       ORDER BY ${orderColumn} ${orderDirection}, ce.id ASC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );
    return {
      rows: result.rows.map((row) => mapClienteEmpresa(row as Record<string, unknown>)),
      total: Number(count.rows[0]?.total ?? 0),
    };
  }

  async getEmpresaLinkById(scope: Scope, linkId: string, executor?: DbQueryExecutor): Promise<ClienteEmpresa | null> {
    const result = await (executor ?? this.db).query(
      'SELECT * FROM cliente_empresas WHERE id=$1 AND group_id=$2 AND empresa_id=$3 AND ativo=true',
      [linkId, scope.groupId, scope.empresaId],
    );
    const row = result.rows[0] as Record<string, unknown> | undefined;
    return row ? mapClienteEmpresa(row) : null;
  }

  async getEmpresaLink(
    scope: Scope,
    clienteId: string,
    empresaId: string,
    executor?: DbQueryExecutor,
  ): Promise<ClienteEmpresa | null> {
    const result = await (executor ?? this.db).query(
      `SELECT * FROM cliente_empresas
       WHERE group_id = $1 AND cliente_id = $2 AND empresa_id = $3
       ${executor ? 'FOR UPDATE' : ''}`,
      [scope.groupId, clienteId, empresaId],
    );
    const row = result.rows[0] as Record<string, unknown> | undefined;
    return row ? mapClienteEmpresa(row) : null;
  }

  async createEmpresaLink(
    scope: Scope,
    clienteId: string,
    empresaId: string,
    data: ClienteEmpresaCreate,
    actorId?: string | null,
    executor?: DbQueryExecutor,
  ): Promise<{ row: ClienteEmpresa; created: boolean }> {
    const execute = async (client: DbQueryExecutor) => {
      const inserted = await client.query(
        `INSERT INTO cliente_empresas (
          group_id, cliente_id, empresa_id, ativo, situacao_comercial,
          habilitado_operacao, bloqueado, observacao_comercial, condicao_pagamento_id, origem,
          legacy_id, legacy_code, source_system, migration_batch, imported_at,
          created_by, updated_by, tabela_preco_id
        ) VALUES (
          $1,$2,$3,true,$4,$5,false,$6,$7,$8,$9,$10,$11,$12,$13,$14,$14,$15
        )
        ON CONFLICT (cliente_id, empresa_id) DO NOTHING
        RETURNING *`,
        [
          scope.groupId,
          clienteId,
          empresaId,
          data.situacao_comercial ?? 'ATIVO',
          data.habilitado_operacao ?? true,
          data.observacao_comercial ?? null,
          data.condicao_pagamento_id ?? null,
          data.origem ?? 'ERP',
          data.legacy_id ?? null,
          data.legacy_code ?? null,
          data.source_system ?? null,
          data.migration_batch ?? null,
          data.imported_at ?? null,
          actorId ?? null,
          data.tabela_preco_id ?? null,
        ],
      );
      const insertedRow = inserted.rows[0] as Record<string, unknown> | undefined;
      if (insertedRow) return { row: mapClienteEmpresa(insertedRow), created: true };

      const existing = await client.query(
        `SELECT * FROM cliente_empresas
         WHERE group_id = $1 AND cliente_id = $2 AND empresa_id = $3`,
        [scope.groupId, clienteId, empresaId],
      );
      const row = existing.rows[0] as Record<string, unknown> | undefined;
      if (!row) throw new Error('cliente_empresa conflict without visible row');
      return { row: mapClienteEmpresa(row), created: false };
    };
    return executor ? execute(executor) : this.db.withTransaction(execute);
  }

  async updateEmpresaLink(
    scope: Scope,
    clienteId: string,
    empresaId: string,
    data: ClienteEmpresaUpdate,
    actorId?: string | null,
    executor?: DbQueryExecutor,
  ): Promise<ClienteEmpresa | null> {
    const client = executor ?? this.db;
    const current = await this.getEmpresaLink(scope, clienteId, empresaId, executor);
    if (!current) return null;
    // PostgreSQL fires UPDATE OF even when SET assigns the previous value.
    // Revalidate both locked preferences only on operational changes (triggers 013 and 014).
    const operational = data.situacao_comercial !== undefined || data.habilitado_operacao !== undefined
      || data.tabela_preco_id !== undefined || data.condicao_pagamento_id !== undefined;
    const preferenceSql = operational ? ', tabela_preco_id=$14, condicao_pagamento_id=$15' : '';
    const result = await client.query(
      `UPDATE cliente_empresas SET
        situacao_comercial=COALESCE($1,situacao_comercial), habilitado_operacao=COALESCE($2,habilitado_operacao), observacao_comercial=$3,
        origem=$4, legacy_id=$5, legacy_code=$6, source_system=$7,
        migration_batch=$8, imported_at=$9, updated_by=$10${preferenceSql}
       WHERE group_id=$11 AND cliente_id=$12 AND empresa_id=$13
       RETURNING *`,
      [
        data.situacao_comercial ?? null,
        data.habilitado_operacao ?? null,
        data.observacao_comercial === undefined
          ? current.observacao_comercial
          : data.observacao_comercial,
        data.origem ?? current.origem,
        data.legacy_id === undefined ? current.legacy_id : data.legacy_id,
        data.legacy_code === undefined ? current.legacy_code : data.legacy_code,
        data.source_system === undefined ? current.source_system : data.source_system,
        data.migration_batch === undefined ? current.migration_batch : data.migration_batch,
        data.imported_at === undefined ? current.imported_at : data.imported_at,
        actorId ?? null,
        scope.groupId,
        clienteId,
        empresaId,
        ...(operational ? [
          data.tabela_preco_id === undefined ? current.tabela_preco_id : data.tabela_preco_id,
          data.condicao_pagamento_id === undefined ? current.condicao_pagamento_id : data.condicao_pagamento_id,
        ] : []),
      ],
    ).catch((error: unknown) => {
      if (error instanceof Error && (error as { code?: string }).code === 'P0001'
          && error.message.startsWith('TABELA_PRECO_NOT_AUTHORIZED:')) {
        throw new AppError(409, 'TABELA_PRECO_NOT_AUTHORIZED', 'Price table unavailable in company');
      }
      return rethrowPaymentConditionError(error);
    });
    const row = result.rows[0] as Record<string, unknown> | undefined;
    return row ? mapClienteEmpresa(row) : null;
  }

  async setEmpresaLinkBlocked(
    scope: Scope,
    clienteId: string,
    empresaId: string,
    blocked: boolean,
    actorId?: string | null,
    motivo?: string | null,
    executor?: DbQueryExecutor,
  ): Promise<ClienteEmpresa | null> {
    // Only unblock must fire migration 014's UPDATE OF trigger. Blocking must remain possible.
    const conditionSql = blocked ? '' : ', condicao_pagamento_id=condicao_pagamento_id';
    const result = await (executor ?? this.db).query(
      `UPDATE cliente_empresas SET
        bloqueado=$1,
        motivo_bloqueio=CASE WHEN $1 THEN $2 ELSE NULL END,
        bloqueado_em=CASE WHEN $1 THEN timezone('utc', now()) ELSE NULL END,
        bloqueado_por=CASE WHEN $1 THEN $3::uuid ELSE NULL END,
        updated_by=$3${conditionSql}
       WHERE group_id=$4 AND cliente_id=$5 AND empresa_id=$6 AND ativo=true
       RETURNING *`,
      [blocked, motivo ?? null, actorId ?? null, scope.groupId, clienteId, empresaId],
    ).catch(rethrowPaymentConditionError);
    const row = result.rows[0] as Record<string, unknown> | undefined;
    return row ? mapClienteEmpresa(row) : null;
  }

  async softDeleteEmpresaLink(
    scope: Scope,
    clienteId: string,
    empresaId: string,
    actorId?: string | null,
    executor?: DbQueryExecutor,
  ): Promise<ClienteEmpresa | null> {
    const result = await (executor ?? this.db).query(
      `UPDATE cliente_empresas SET
        ativo=false, situacao_comercial='INATIVO', habilitado_operacao=false,
        updated_by=$1
       WHERE group_id=$2 AND cliente_id=$3 AND empresa_id=$4 AND ativo=true
       RETURNING *`,
      [actorId ?? null, scope.groupId, clienteId, empresaId],
    );
    const row = result.rows[0] as Record<string, unknown> | undefined;
    return row ? mapClienteEmpresa(row) : null;
  }

  async restoreEmpresaLink(
    scope: Scope,
    clienteId: string,
    empresaId: string,
    actorId?: string | null,
    executor?: DbQueryExecutor,
  ): Promise<ClienteEmpresa | null> {
    // Include the stored condition so migration 014's UPDATE OF trigger revalidates it.
    const result = await (executor ?? this.db).query(
      `UPDATE cliente_empresas SET
        ativo=true, situacao_comercial='ATIVO', habilitado_operacao=true,
        condicao_pagamento_id=condicao_pagamento_id, updated_by=$1
       WHERE group_id=$2 AND cliente_id=$3 AND empresa_id=$4 AND ativo=false
       RETURNING *`,
      [actorId ?? null, scope.groupId, clienteId, empresaId],
    ).catch(rethrowPaymentConditionError);
    const row = result.rows[0] as Record<string, unknown> | undefined;
    return row ? mapClienteEmpresa(row) : null;
  }
}
