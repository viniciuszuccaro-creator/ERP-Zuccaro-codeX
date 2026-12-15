import type { AuditRepository, RequestContext } from '../audit/types.js';
import { sanitizeAuditSnapshot } from '../audit/sanitizeAuditSnapshot.js';
import { AppError } from '../api/errors.js';
import type { DbQueryExecutor } from '../db/client.js';
import type { RbacAction, RbacGuard } from '../db/rbacGuard.js';
import type { TenantGuard } from '../db/tenantGuard.js';
import type { ClienteRepository } from '../repositories/inMemoryClienteRepository.js';
import type { TabelaPrecoRepository } from '../repositories/inMemoryTabelaPrecoRepository.js';
import type { CondicaoPagamentoRepository } from '../repositories/inMemoryCondicaoPagamentoRepository.js';
import {
  CLIENTE_EMPRESA_SITUACOES,
  clienteEmpresaBlockSchema,
  clienteEmpresaCreateSchema,
  clienteEmpresaUpdateSchema,
  type ClienteEmpresa,
} from '../repositories/clienteTypes.js';

export type ClienteEmpresaListOptions = {
  ativo?: boolean;
  bloqueado?: boolean;
  situacaoComercial?: string;
  empresaId?: string;
  search?: string;
  orderBy?: 'empresa' | 'situacao' | 'created_at';
  orderDir?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
};

export class ClienteEmpresaOperations {
  constructor(
    private readonly repo: ClienteRepository,
    private readonly audit: AuditRepository,
    private readonly tenantGuard: TenantGuard,
    private readonly rbacGuard: RbacGuard,
    private readonly tabelaPrecoRepo?: TabelaPrecoRepository,
    private readonly condicaoPagamentoRepo?: CondicaoPagamentoRepository,
  ) {}

  async list(
    ctx: RequestContext,
    clienteId: string,
    options: ClienteEmpresaListOptions = {},
  ) {
    this.assertScope(ctx);
    this.assertUuid(clienteId, 'clienteId');
    await this.assertPermission(ctx, 'visualizar');
    await this.assertClienteAtivo(ctx, clienteId);
    if (
      options.situacaoComercial
      && !(CLIENTE_EMPRESA_SITUACOES as readonly string[]).includes(options.situacaoComercial)
    ) {
      this.validationError({ situacao: 'invalid' });
    }
    if (options.search && options.search.length > 200) {
      this.validationError({ search: 'max_length_200' });
    }
    const empresaId = ctx.empresaId ?? options.empresaId;
    if (ctx.empresaId && options.empresaId && options.empresaId !== ctx.empresaId) {
      this.permissionDenied();
    }
    if (empresaId) {
      this.assertUuid(empresaId, 'empresaId');
      await this.tenantGuard.assertEmpresaInGroup(ctx.groupId, empresaId);
    }
    const limit = this.pageNumber(options.limit, 50, 1, 200);
    const offset = this.pageNumber(options.offset, 0, 0, Number.MAX_SAFE_INTEGER);
    const page = await this.repo.listEmpresaLinks({
      groupId: ctx.groupId,
      empresaId,
      clienteId,
      ativo: typeof options.ativo === 'boolean' ? options.ativo : true,
      bloqueado: options.bloqueado,
      situacaoComercial: options.situacaoComercial,
      search: options.search,
      orderBy: options.orderBy,
      orderDir: options.orderDir,
      limit,
      offset,
    });
    return {
      data: page.rows,
      meta: {
        limit,
        offset,
        total: page.total,
        hasMore: offset + page.rows.length < page.total,
      },
    };
  }

  async assertCanCreate(ctx: RequestContext) {
    await this.assertPermission(ctx, 'criar');
  }

  async auditCreatedLink(
    ctx: RequestContext,
    row: ClienteEmpresa,
    executor?: DbQueryExecutor,
  ) {
    await this.appendAudit(ctx, 'link', null, row, executor);
  }

  async get(ctx: RequestContext, clienteId: string, empresaId: string) {
    await this.prepare(ctx, clienteId, empresaId, 'visualizar');
    const row = await this.repo.getEmpresaLink(this.scope(ctx), clienteId, empresaId);
    if (!row || !row.ativo) this.notFound();
    return row;
  }

  async create(
    ctx: RequestContext,
    clienteId: string,
    empresaId: string,
    payload: unknown,
  ) {
    await this.prepare(ctx, clienteId, empresaId, 'criar');
    const parsed = clienteEmpresaCreateSchema.safeParse(payload);
    if (!parsed.success) this.validationError(parsed.error.flatten());
    this.assertConsistency(parsed.data.situacao_comercial, parsed.data.habilitado_operacao);
    await this.assertTabelaPreco(ctx, empresaId, parsed.data.tabela_preco_id);
    if (parsed.data.condicao_pagamento_id) {
      await this.assertPermission(ctx, 'visualizar', 'condicao_pagamento');
      const condition = await this.condicaoPagamentoRepo?.get(
        { groupId: ctx.groupId, empresaId }, parsed.data.condicao_pagamento_id,
      );
      if (!condition || !condition.ativo) {
        throw new AppError(404, 'CONDICAO_PAGAMENTO_NOT_FOUND', 'CondicaoPagamento not found');
      }
    }
    return this.repo.withTransaction(async (executor) => {
      if (executor && (parsed.data.tabela_preco_id || parsed.data.condicao_pagamento_id)) {
        // Same lock order as PATCH and restore: existing link, price table, payment condition.
        await this.repo.getEmpresaLink(this.scope(ctx), clienteId, empresaId, executor);
        await this.assertTabelaPreco(ctx, empresaId, parsed.data.tabela_preco_id, executor);
        await this.lockCondicaoPagamento(ctx, empresaId, parsed.data.condicao_pagamento_id, executor);
      }
      const result = await this.repo.createEmpresaLink(
        this.scope(ctx), clienteId, empresaId, parsed.data, ctx.actorId, executor,
      );
      if (!result.created) {
        if (!result.row.ativo) {
          throw new AppError(409, 'CLIENTE_EMPRESA_INACTIVE', 'Inactive relationship requires restore');
        }
        return result;
      }
      await this.appendAudit(ctx, 'link', null, result.row, executor);
      return result;
    });
  }

  async update(
    ctx: RequestContext,
    clienteId: string,
    empresaId: string,
    payload: unknown,
  ) {
    await this.prepare(ctx, clienteId, empresaId, 'editar');
    const parsed = clienteEmpresaUpdateSchema.safeParse(payload);
    if (!parsed.success) this.validationError(parsed.error.flatten());
    await this.assertTabelaPreco(ctx, empresaId, parsed.data.tabela_preco_id);
    if (parsed.data.condicao_pagamento_id) {
      await this.assertPermission(ctx, 'visualizar', 'condicao_pagamento');
      const condition = await this.condicaoPagamentoRepo?.get(
        { groupId: ctx.groupId, empresaId }, parsed.data.condicao_pagamento_id,
      );
      if (!condition || !condition.ativo) {
        throw new AppError(404, 'CONDICAO_PAGAMENTO_NOT_FOUND', 'CondicaoPagamento not found');
      }
    }
    return this.repo.withTransaction(async (executor) => {
      const before = await this.requireActive(ctx, clienteId, empresaId, executor);
      this.assertConsistency(
        parsed.data.situacao_comercial ?? before.situacao_comercial,
        parsed.data.habilitado_operacao ?? before.habilitado_operacao,
      );
      if (executor) {
        await this.assertTabelaPreco(ctx, empresaId, parsed.data.tabela_preco_id, executor);
        await this.lockCondicaoPagamento(ctx, empresaId, parsed.data.condicao_pagamento_id, executor);
      }
      const updated = await this.repo.updateEmpresaLink(
        this.scope(ctx), clienteId, empresaId, parsed.data, ctx.actorId, executor,
      );
      if (!updated) this.notFound();
      await this.appendAudit(ctx, 'update', before, updated, executor);
      return updated;
    });
  }

  async block(
    ctx: RequestContext,
    clienteId: string,
    empresaId: string,
    payload: unknown,
  ) {
    await this.prepare(ctx, clienteId, empresaId, 'bloquear');
    const parsed = clienteEmpresaBlockSchema.safeParse(payload);
    if (!parsed.success) this.validationError(parsed.error.flatten());
    return this.repo.withTransaction(async (executor) => {
      const before = await this.requireActive(ctx, clienteId, empresaId, executor);
      if (before.bloqueado) return before;
      const updated = await this.repo.setEmpresaLinkBlocked(
        this.scope(ctx), clienteId, empresaId, true, ctx.actorId,
        parsed.data.motivo, executor,
      );
      if (!updated) this.notFound();
      await this.appendAudit(ctx, 'block', before, updated, executor);
      return updated;
    });
  }

  async unblock(ctx: RequestContext, clienteId: string, empresaId: string) {
    await this.prepare(ctx, clienteId, empresaId, 'bloquear');
    return this.repo.withTransaction(async (executor) => {
      const before = await this.requireActive(ctx, clienteId, empresaId, executor);
      if (!before.bloqueado) return before;
      const updated = await this.repo.setEmpresaLinkBlocked(
        this.scope(ctx), clienteId, empresaId, false, ctx.actorId, null, executor,
      );
      if (!updated) this.notFound();
      await this.appendAudit(ctx, 'unblock', before, updated, executor);
      return updated;
    });
  }

  async softDelete(ctx: RequestContext, clienteId: string, empresaId: string) {
    await this.prepare(ctx, clienteId, empresaId, 'inativar');
    return this.repo.withTransaction(async (executor) => {
      const before = await this.requireActive(ctx, clienteId, empresaId, executor);
      const updated = await this.repo.softDeleteEmpresaLink(
        this.scope(ctx), clienteId, empresaId, ctx.actorId, executor,
      );
      if (!updated) this.notFound();
      await this.appendAudit(ctx, 'inactivate', before, updated, executor);
      return updated;
    });
  }

  async restore(ctx: RequestContext, clienteId: string, empresaId: string) {
    await this.prepare(ctx, clienteId, empresaId, 'restaurar');
    return this.repo.withTransaction(async (executor) => {
      const before = await this.repo.getEmpresaLink(
        this.scope(ctx), clienteId, empresaId, executor,
      );
      if (!before || before.ativo) this.notFound();
      if (before.tabela_preco_id !== null) {
        // Serialize with TabelaPrecoService.softDelete before checking the stored preference.
        await this.tabelaPrecoRepo?.lock({ groupId: ctx.groupId, empresaId }, before.tabela_preco_id, executor);
        const authorized = await this.isTabelaPrecoAuthorized(
          ctx, empresaId, before.tabela_preco_id, executor,
        );
        if (!authorized) {
          throw new AppError(409, 'TABELA_PRECO_NOT_AUTHORIZED', 'Price table unavailable in company');
        }
      }
      if (executor) await this.lockCondicaoPagamento(ctx, empresaId, before.condicao_pagamento_id, executor);
      const updated = await this.repo.restoreEmpresaLink(
        this.scope(ctx), clienteId, empresaId, ctx.actorId, executor,
      );
      if (!updated) this.notFound();
      await this.appendAudit(ctx, 'restore', before, updated, executor);
      return updated;
    });
  }

  private async prepare(
    ctx: RequestContext,
    clienteId: string,
    empresaId: string,
    action: RbacAction,
  ) {
    this.assertScope(ctx);
    this.assertUuid(clienteId, 'clienteId');
    this.assertUuid(empresaId, 'empresaId');
    await this.assertPermission(ctx, action);
    if (ctx.empresaId && ctx.empresaId !== empresaId) this.permissionDenied();
    await this.tenantGuard.assertEmpresaInGroup(ctx.groupId, empresaId);
    await this.assertClienteAtivo(ctx, clienteId);
  }

  private async lockCondicaoPagamento(
    ctx: RequestContext,
    empresaId: string,
    id: string | null | undefined,
    executor: DbQueryExecutor,
  ) {
    if (!id) return;
    if (!this.condicaoPagamentoRepo) {
      throw new AppError(500, 'CONDICAO_PAGAMENTO_UNAVAILABLE', 'CondicaoPagamento repository unavailable');
    }
    if (!(await this.condicaoPagamentoRepo.lockActive({ groupId: ctx.groupId, empresaId }, id, executor, 'link'))) {
      throw new AppError(409, 'CONDICAO_PAGAMENTO_NOT_AUTHORIZED', 'Payment condition unavailable in company');
    }
  }

  private async assertTabelaPreco(
    ctx: RequestContext,
    empresaId: string,
    tabelaPrecoId?: string | null,
    executor?: DbQueryExecutor,
  ) {
    if (!tabelaPrecoId) return;
    if (executor) {
      await this.tabelaPrecoRepo?.lock({ groupId: ctx.groupId, empresaId }, tabelaPrecoId, executor);
    } else {
      await this.assertPermission(ctx, 'visualizar', 'tabela_preco');
    }
    const authorized = await this.isTabelaPrecoAuthorized(ctx, empresaId, tabelaPrecoId, executor);
    if (!authorized) {
      throw new AppError(404, 'TABELA_PRECO_NOT_FOUND', 'TabelaPreco not found');
    }
  }

  private isTabelaPrecoAuthorized(
    ctx: RequestContext,
    empresaId: string,
    tabelaPrecoId: string,
    executor?: DbQueryExecutor,
  ) {
    if (!this.tabelaPrecoRepo) {
      throw new AppError(500, 'TABELA_PRECO_UNAVAILABLE', 'TabelaPreco repository unavailable');
    }
    return this.tabelaPrecoRepo.isAuthorizedForEmpresa(
      ctx.groupId, tabelaPrecoId, empresaId, executor,
    );
  }

  private async assertClienteAtivo(ctx: RequestContext, clienteId: string) {
    const cliente = await this.repo.getById(this.scope(ctx), clienteId);
    if (!cliente || !cliente.ativo) {
      throw new AppError(404, 'CLIENTE_NOT_FOUND', 'Cliente not found in tenant scope');
    }
  }

  private async requireActive(
    ctx: RequestContext,
    clienteId: string,
    empresaId: string,
    executor?: DbQueryExecutor,
  ) {
    const row = await this.repo.getEmpresaLink(
      this.scope(ctx), clienteId, empresaId, executor,
    );
    if (!row || !row.ativo) this.notFound();
    return row;
  }

  private appendAudit(
    ctx: RequestContext,
    action: 'link' | 'update' | 'block' | 'unblock' | 'inactivate' | 'restore',
    before: ClienteEmpresa | null,
    after: ClienteEmpresa,
    executor?: DbQueryExecutor,
  ) {
    return this.audit.append({
      groupId: ctx.groupId,
      empresaId: after.empresa_id,
      actorId: ctx.actorId,
      actorEmail: ctx.actorEmail,
      entity: 'ClienteEmpresa',
      entityId: after.id,
      action,
      beforeData: before ? sanitizeAuditSnapshot(before) : undefined,
      afterData: sanitizeAuditSnapshot(after),
      requestId: ctx.requestId,
      ipAddress: ctx.ipAddress,
    }, executor);
  }

  private assertConsistency(situacao: string, habilitado: boolean) {
    if (habilitado && situacao !== 'ATIVO') {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Only ATIVO relationship can be enabled for operation',
      );
    }
  }

  private assertPermission(ctx: RequestContext, action: RbacAction, section = 'cliente_empresa') {
    return this.rbacGuard.assertAllowed(ctx, 'Cadastros', section, action);
  }

  private scope(ctx: RequestContext) {
    return { groupId: ctx.groupId, empresaId: ctx.empresaId };
  }

  private assertScope(ctx: RequestContext) {
    if (!ctx.groupId) throw new AppError(400, 'GROUP_ID_REQUIRED', 'groupId is required');
  }

  private assertUuid(value: string, field: string) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) {
      throw new AppError(400, 'VALIDATION_ERROR', `Invalid ${field}`);
    }
  }

  private pageNumber(value: number | undefined, fallback: number, min: number, max: number) {
    if (value !== undefined && !Number.isFinite(value)) {
      this.validationError({ pagination: 'invalid_number' });
    }
    return Math.min(Math.max(Math.trunc(value ?? fallback), min), max);
  }

  private permissionDenied(): never {
    throw new AppError(403, 'PERMISSION_DENIED', 'Permission denied');
  }

  private validationError(details: unknown): never {
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid ClienteEmpresa payload', details);
  }

  private notFound(): never {
    throw new AppError(404, 'CLIENTE_EMPRESA_NOT_FOUND', 'Relationship not found in tenant scope');
  }
}
