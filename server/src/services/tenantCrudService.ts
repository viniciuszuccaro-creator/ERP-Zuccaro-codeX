import { z } from 'zod';
import type { DbQueryExecutor } from '../db/client.js';
import type { AuditRepository, RequestContext } from '../audit/types.js';
import { sanitizeAuditSnapshot } from '../audit/sanitizeAuditSnapshot.js';
import { AppError } from '../api/errors.js';
import type { TenantGuard } from '../db/tenantGuard.js';
import type { RbacGuard, RbacAction } from '../db/rbacGuard.js';

export type ListOptions = {
  ativo?: boolean;
  search?: string;
  limit?: number;
};

export type Scope = { groupId: string; empresaId?: string | null };

export interface TenantEntityRepository<TRow, TCreate, TUpdate> {
  list(filter: Scope & ListOptions): Promise<TRow[]>;
  getById(scope: Scope, id: string, executor?: DbQueryExecutor, options?: { forUpdate?: boolean }): Promise<TRow | null>;
  create(scope: Scope, data: TCreate): Promise<TRow>;
  update(scope: Scope, id: string, data: TUpdate, executor?: DbQueryExecutor): Promise<TRow | null>;
  withUpdateTransaction?<T>(scope: Scope, fn: (executor: DbQueryExecutor) => Promise<T>): Promise<T>;
  softDelete(scope: Scope, id: string): Promise<TRow | null>;
}

type FactoryOptions<TRow, TCreate, TUpdate> = {
  entityName: string;
  notFoundCode: string;
  createSchema: z.ZodType<TCreate>;
  updateSchema: z.ZodType<TUpdate>;
  authorization?: { guard: RbacGuard; moduleName: string; section: string };
  /**
   * Opcional. Default: snapshot completo via sanitizeAuditSnapshot
   * (todos os campos do row, menos secrets).
   */
  sanitize?: (row: TRow) => unknown;
  getEmpresaId: (row: TRow) => string | null | undefined;
  resolveEmpresaIdFromCreate: (data: TCreate, scope: Scope) => string | null | undefined;
  resolveEmpresaIdFromUpdate: (data: TUpdate, current: TRow) => string | null | undefined;
};

export class TenantCrudService<TRow, TCreate, TUpdate> {
  constructor(
    private readonly repo: TenantEntityRepository<TRow, TCreate, TUpdate>,
    private readonly audit: AuditRepository,
    private readonly tenantGuard: TenantGuard,
    private readonly opts: FactoryOptions<TRow, TCreate, TUpdate>,
  ) {}

  private snapshot(row: TRow): unknown {
    if (this.opts.sanitize) {
      return this.opts.sanitize(row);
    }
    return sanitizeAuditSnapshot(row);
  }

  async list(ctx: RequestContext, options: ListOptions = {}) {
    ctx = Object.freeze({ ...ctx });
    await this.assertAccess(ctx, 'visualizar');
    return this.repo.list({
      groupId: ctx.groupId,
      empresaId: ctx.empresaId,
      ...options,
    });
  }

  async get(ctx: RequestContext, id: string) {
    ctx = Object.freeze({ ...ctx });
    await this.assertAccess(ctx, 'visualizar');
    const row = await this.repo.getById({ groupId: ctx.groupId, empresaId: ctx.empresaId }, id);
    if (!row) {
      throw new AppError(404, this.opts.notFoundCode, `${this.opts.entityName} not found in tenant scope`);
    }
    return row;
  }

  isCreatePayloadValid(payload: unknown): boolean {
    return this.opts.createSchema.safeParse(payload).success;
  }

  async create(ctx: RequestContext, payload: unknown) {
    ctx = Object.freeze({ ...ctx });
    await this.assertAccess(ctx, 'criar');
    const parsed = this.opts.createSchema.safeParse(payload);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', `Invalid ${this.opts.entityName} payload`, parsed.error.flatten());
    }
    const scope = { groupId: ctx.groupId, empresaId: ctx.empresaId };
    const empresaId = this.opts.resolveEmpresaIdFromCreate(parsed.data, scope);
    await this.tenantGuard.assertEmpresaInGroup(ctx.groupId, empresaId);
    let created: TRow;
    try {
      created = await this.repo.create(scope, parsed.data);
    } catch (error) {
      this.rethrowConflict(error);
      throw error;
    }
    await this.audit.append({
      groupId: ctx.groupId,
      empresaId: this.opts.getEmpresaId(created) ?? ctx.empresaId,
      actorId: ctx.actorId,
      actorEmail: ctx.actorEmail,
      entity: this.opts.entityName,
      entityId: String((created as { id: string }).id),
      action: 'create',
      afterData: this.snapshot(created),
      requestId: ctx.requestId,
      ipAddress: ctx.ipAddress,
    });
    return created;
  }

  async update(ctx: RequestContext, id: string, payload: unknown) {
    ctx = Object.freeze({ ...ctx });
    await this.assertAccess(ctx, 'editar');
    const parsed = this.opts.updateSchema.safeParse(payload);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', `Invalid ${this.opts.entityName} payload`, parsed.error.flatten());
    }
    if (!this.repo.withUpdateTransaction) return this.persistUpdate(ctx, id, parsed.data);
    return this.repo.withUpdateTransaction({ groupId: ctx.groupId, empresaId: ctx.empresaId },
      executor => this.persistUpdate(ctx, id, parsed.data, executor));
  }

  private async persistUpdate(ctx: RequestContext, id: string, data: TUpdate, executor?: DbQueryExecutor) {
    const scope = { groupId: ctx.groupId, empresaId: ctx.empresaId };
    const before = await this.repo.getById(scope, id, executor, executor ? { forUpdate: true } : undefined);
    if (!before) {
      throw new AppError(404, this.opts.notFoundCode, `${this.opts.entityName} not found in tenant scope`);
    }
    const empresaId = this.opts.resolveEmpresaIdFromUpdate(data, before);
    await this.tenantGuard.assertEmpresaInGroup(ctx.groupId, empresaId, executor);
    let updated: TRow | null;
    try {
      updated = await this.repo.update(scope, id, data, executor);
    } catch (error) {
      this.rethrowConflict(error);
      throw error;
    }
    if (!updated) {
      throw new AppError(404, this.opts.notFoundCode, `${this.opts.entityName} not found in tenant scope`);
    }
    await this.audit.append({
      groupId: ctx.groupId,
      empresaId: this.opts.getEmpresaId(updated) ?? ctx.empresaId,
      actorId: ctx.actorId,
      actorEmail: ctx.actorEmail,
      entity: this.opts.entityName,
      entityId: id,
      action: 'update',
      beforeData: this.snapshot(before),
      afterData: this.snapshot(updated),
      requestId: ctx.requestId,
      ipAddress: ctx.ipAddress,
    }, executor);
    return updated;
  }

  async softDelete(ctx: RequestContext, id: string) {
    ctx = Object.freeze({ ...ctx });
    await this.assertAccess(ctx, 'inativar');
    const scope = { groupId: ctx.groupId, empresaId: ctx.empresaId };
    const before = await this.repo.getById(scope, id);
    if (!before) {
      throw new AppError(404, this.opts.notFoundCode, `${this.opts.entityName} not found in tenant scope`);
    }
    const updated = await this.repo.softDelete(scope, id);
    if (!updated) {
      throw new AppError(404, this.opts.notFoundCode, `${this.opts.entityName} not found in tenant scope`);
    }
    await this.audit.append({
      groupId: ctx.groupId,
      empresaId: this.opts.getEmpresaId(updated) ?? ctx.empresaId,
      actorId: ctx.actorId,
      actorEmail: ctx.actorEmail,
      entity: this.opts.entityName,
      entityId: id,
      action: 'soft_delete',
      beforeData: this.snapshot(before),
      afterData: this.snapshot(updated),
      requestId: ctx.requestId,
      ipAddress: ctx.ipAddress,
    });
    return updated;
  }

  private async assertAccess(ctx: RequestContext, action: RbacAction) {
    if (!ctx.groupId) {
      throw new AppError(400, 'GROUP_ID_REQUIRED', 'groupId is required');
    }
    const policy = this.opts.authorization;
    if (policy) await policy.guard.assertAllowed(ctx, policy.moduleName, policy.section, action,
      { allowGlobalWildcard: false });
  }

  private rethrowConflict(error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    if (/unique|duplicate/i.test(message)) {
      throw new AppError(409, 'CONFLICT', `${this.opts.entityName} conflicts with an existing record`);
    }
  }
}

export { z };
