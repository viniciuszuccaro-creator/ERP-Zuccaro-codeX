import { isDeepStrictEqual } from 'node:util';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { AppError } from '../api/errors.js';
import type { AuditRepository, RequestContext } from '../audit/types.js';
import { sanitizeAuditSnapshot } from '../audit/sanitizeAuditSnapshot.js';
import type { RbacGuard, RbacAction } from '../db/rbacGuard.js';
import type { DbQueryExecutor } from '../db/client.js';
import { maskDocumento } from '../db/documentoValidators.js';
import { PostgresFornecedorRepository } from '../repositories/postgresFornecedorRepository.js';
import { fornecedorImportSchema, fornecedorPatchSchema, fornecedorRowSchema, type Fornecedor, type FornecedorPatch } from '../repositories/fornecedorTypes.js';

const uuid = z.string().uuid();
const supplierEditFieldPermissions = {
  contato: ['email', 'telefone', 'whatsapp', 'contato_responsavel', 'bairro'],
  endereco_cobranca: ['endereco_cobranca'],
};
export const fingerprintFornecedor = (r: Fornecedor) => createHash('sha256').update(JSON.stringify(r)).digest('hex');
const snapshot = (r: Fornecedor) => ({ id: r.id, codigo: r.codigo, ativo: r.ativo, status: r.status,
  documento: maskDocumento(r.cpf_cnpj), source_system: r.source_system, codigo_legado: r.codigo_legado,
  migration_batch: r.migration_batch, revision: r.revision });

/** Group master persistence for existing Fornecedor; no UI ownership or routes changed. */
export class FornecedorService {
  constructor(private readonly repo: PostgresFornecedorRepository,
    private readonly audit: AuditRepository, private readonly rbac: RbacGuard) {}

  private async authorize(ctx: RequestContext, action: RbacAction, q?: DbQueryExecutor) {
    if (!uuid.safeParse(ctx.groupId).success || !uuid.safeParse(ctx.actorId).success ||
        (ctx.empresaId != null && (action !== 'visualizar' || !uuid.safeParse(ctx.empresaId).success))) {
      throw new AppError(403, 'FORNECEDOR_GROUP_SCOPE_REQUIRED', 'Group master context required');
    }
    await this.rbac.assertAllowed(ctx, 'Cadastros', 'fornecedor', action, { allowGlobalWildcard: false, executor: q });
  }
  async importar(ctx: RequestContext, payload: unknown) {
    ctx = Object.freeze({ ...ctx });
    await this.authorize(ctx, 'importar');
    await this.authorize(ctx, 'criar');
    const parsed = fornecedorImportSchema.safeParse(payload);
    if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid supplier master payload');
    const data = parsed.data;
    return this.repo.db.withTransaction(async q => {
      await this.authorize(ctx, 'importar', q); await this.authorize(ctx, 'criar', q);
      // The authorized profile and the insert both reference groups by FK.
      // No extra Auth-bootstrap or company-table privileges are needed here.
      // Same deterministic ordering for legacy identity, code and document races.
      const keys = [`legacy:${data.source_system}:${data.codigo_legado}`, `code:${data.codigo}`, `document:${data.cpf_cnpj}`].sort();
      for (const key of keys) await q.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [`fornecedor:${ctx.groupId}:${key}`]);
      const known = await this.repo.byIdentity(ctx.groupId, data.source_system, data.codigo_legado, q);
      if (known) {
        if (known.revision !== 1 || known.ativo !== (data.status === 'Ativo')
          || Object.entries(data).some(([k, v]) => !isDeepStrictEqual(Reflect.get(known, k), v))) {
          throw new AppError(409, 'LEGACY_RECONCILIATION_REQUIRED', 'Supplier identity differs');
        }
        await this.audit.append({ groupId: ctx.groupId, empresaId: null, actorId: ctx.actorId,
          entity: 'Fornecedor', entityId: known.id, action: 'possible_duplicate',
          afterData: { ...snapshot(known), identicalReplay: true }, requestId: ctx.requestId }, q);
        await this.authorize(ctx, 'importar', q); await this.authorize(ctx, 'criar', q);
        return { registro: known, reutilizado: true };
      }
      if (await this.repo.conflict(ctx.groupId, data, q)) {
        throw new AppError(409, 'DUPLICATE_DOCUMENT_OR_CODE', 'Supplier identity conflict');
      }
      const created = await this.repo.create(ctx.groupId, uuid.parse(ctx.actorId), data, q);
      await this.audit.append({ groupId: ctx.groupId, empresaId: null, actorId: ctx.actorId,
        entity: 'Fornecedor', entityId: created.id, action: 'create',
        afterData: { ...snapshot(created), import_postimage_sha256: fingerprintFornecedor(created) },
        requestId: ctx.requestId }, q);
      await this.authorize(ctx, 'importar', q); await this.authorize(ctx, 'criar', q);
      return { registro: created, reutilizado: false };
    });
  }
  async list(ctx: RequestContext, filters: { search: string; limit: number; offset: number }) {
    ctx = Object.freeze({ ...ctx });
    return this.repo.db.withTransaction(async q => {
      await this.authorize(ctx, 'visualizar', q);
      return this.repo.list(ctx.groupId, filters.search, filters.limit, filters.offset, q);
    });
  }

  async count(ctx: RequestContext) {
    ctx = Object.freeze({ ...ctx });
    return this.repo.db.withTransaction(async q => {
      await this.authorize(ctx, 'visualizar', q);
      const counts = await this.repo.count(ctx.groupId, q);
      await this.authorize(ctx, 'visualizar', q);
      return counts;
    });
  }

  async get(ctx: RequestContext, id: string) {
    ctx = Object.freeze({ ...ctx });
    await this.authorize(ctx, 'visualizar'); uuid.parse(id);
    return this.repo.db.withTransaction(async q => {
      await this.authorize(ctx, 'visualizar', q);
      const r = await this.repo.byId(ctx.groupId, id, q, false);
      if (!r) throw new AppError(404, 'NOT_FOUND', 'Supplier not found');
      await this.authorize(ctx, 'visualizar', q); return r;
    });
  }
  async update(ctx: RequestContext, id: string, payload: unknown) {
    ctx = Object.freeze({ ...ctx });
    await this.authorize(ctx, 'editar');
    const parsed = fornecedorPatchSchema.safeParse(payload);
    if (!uuid.safeParse(id).success || !parsed.success) {
      throw new AppError(422, 'VALIDATION_ERROR', 'Invalid supplier patch');
    }
    const { expectedRevision, changes } = parsed.data;
    const protectedSections = Object.entries(supplierEditFieldPermissions)
      .filter(([, fields]) => fields.some(field => Object.hasOwn(changes, field)))
      .map(([section]) => ['Pessoas', 'Fornecedor', section]);
    const authorizePatch = async (q: DbQueryExecutor) => {
      await this.authorize(ctx, 'editar', q);
      for (const section of protectedSections) {
        await this.rbac.assertAllowed(ctx, 'Cadastros', section, 'editar', { allowGlobalWildcard: false, executor: q });
      }
    };
    return this.repo.db.withTransaction(async q => {
      await authorizePatch(q);
      const before = await this.repo.byId(ctx.groupId, id, q);
      if (!before) throw new AppError(404, 'NOT_FOUND', 'Supplier not found');
      if (before.revision !== expectedRevision) {
        throw new AppError(409, 'FORNECEDOR_REVISION_CONFLICT', 'Supplier revision changed');
      }
      const billing = changes.endereco_cobranca;
      const merged = fornecedorRowSchema.safeParse({
        ...before, ...changes,
        endereco_cobranca: billing === undefined ? before.endereco_cobranca
          : billing === null ? null : { ...before.endereco_cobranca, ...billing },
      });
      if (!merged.success) throw new AppError(422, 'VALIDATION_ERROR', 'Invalid supplier master');
      const fields = (Object.keys(changes) as (keyof FornecedorPatch)[]).filter(field =>
        !isDeepStrictEqual(before[field], merged.data[field]));
      if (fields.length === 0) return before;
      const after = await this.repo.update(ctx.groupId, uuid.parse(ctx.actorId), id, expectedRevision, merged.data, fields, q);
      if (!after) throw new AppError(409, 'FORNECEDOR_REVISION_CONFLICT', 'Supplier revision changed');
      const changedSnapshot = (row: Fornecedor) => sanitizeAuditSnapshot({
        revision: row.revision,
        origem: row.origem,
        ...Object.fromEntries(fields.map(field => [field, row[field]])),
      });
      await this.audit.append({ groupId: ctx.groupId, empresaId: null, actorId: ctx.actorId,
        entity: 'Fornecedor', entityId: id, action: 'update', beforeData: changedSnapshot(before),
        afterData: changedSnapshot(after), requestId: ctx.requestId }, q);
      await authorizePatch(q);
      return after;
    });
  }
  async softDelete(ctx: RequestContext, id: string, expectedRevision: number, source: string, batch: string, expectedFingerprint: string) {
    ctx = Object.freeze({ ...ctx });
    await this.authorize(ctx, 'inativar'); uuid.parse(id); uuid.parse(batch);
    z.number().int().positive().parse(expectedRevision);
    z.string().regex(/^[a-f0-9]{64}$/).parse(expectedFingerprint);
    return this.repo.db.withTransaction(async q => {
      await this.authorize(ctx, 'inativar', q);
      const before = await this.repo.byId(ctx.groupId, id, q);
      if (!before || before.source_system !== source || before.migration_batch !== batch
        || before.revision !== expectedRevision || !before.ativo || fingerprintFornecedor(before) !== expectedFingerprint) {
        throw new AppError(409, 'FORNECEDOR_REVISION_CONFLICT', 'Supplier reversal requires matching batch and revision');
      }
      const checkpoint = await this.repo.importCheckpoint(ctx.groupId, id, q);
      if (checkpoint?.import_postimage_sha256 !== expectedFingerprint || checkpoint.revision !== expectedRevision
        || checkpoint.source_system !== source || checkpoint.migration_batch !== batch) {
        throw new AppError(409, 'FORNECEDOR_REVISION_CONFLICT', 'Original supplier import checkpoint required');
      }
      const after = await this.repo.deactivate(ctx.groupId, uuid.parse(ctx.actorId), id, expectedRevision, q);
      await this.audit.append({ groupId: ctx.groupId, empresaId: null, actorId: ctx.actorId,
        entity: 'Fornecedor', entityId: id, action: 'soft_delete', beforeData: snapshot(before),
        afterData: snapshot(after), requestId: ctx.requestId }, q);
      await this.authorize(ctx, 'inativar', q); return after;
    });
  }
}
