import { conferirClientesLegado } from './clienteConferencia.js';
import type { DbQueryExecutor } from '../db/client.js';
import type { AuditRepository, RequestContext } from '../audit/types.js';
import { sanitizeClienteAudit } from '../audit/clienteAuditSnapshot.js';
import { restoreClienteBulkSnapshot } from './clienteBulkLifecycle.js';
import { correctInactiveLegacyName, enrichLegacyContacts } from './clienteLegacyNameCorrection.js';
import { assertClienteContatosVersion, assertContactReferences, withClienteContatosVersion } from './clienteContatos.js';
import { exportClientes } from './clienteExport.js';
import type { AppliedBulkItem } from './cadastroBulkPolicy.js';
import { AppError } from '../api/errors.js';
import { maskDocumento, normalizeDocumento } from '../db/documentoValidators.js';
import type { RbacAction, RbacGuard } from '../db/rbacGuard.js';
import type { TenantGuard } from '../db/tenantGuard.js';
import type { ClienteRepository } from '../repositories/inMemoryClienteRepository.js';
import {
  CLIENTE_FORBIDDEN_FIELDS,
  clienteOperacaoLinkSchema,
  clienteCreateSchema,
  clienteUpdateSchema,
  type Cliente,
} from '../repositories/clienteTypes.js';
import {
  ClienteEmpresaOperations,
  type ClienteEmpresaListOptions,
} from './clienteEmpresaOperations.js';

export type ClienteListOptions = {
  operacao?: boolean;
  clienteEmpresaId?: string;
  ativo?: boolean;
  search?: string;
  codigo?: string;
  documento?: string;
  orderBy?: 'codigo' | 'nome';
  orderDir?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
};

export class ClienteService {
  private readonly empresaOperations: ClienteEmpresaOperations;

  constructor(
    private readonly repo: ClienteRepository,
    private readonly audit: AuditRepository,
    private readonly tenantGuard: TenantGuard,
    private readonly rbacGuard: RbacGuard,
    tabelaPrecoRepo?: import('../repositories/inMemoryTabelaPrecoRepository.js').TabelaPrecoRepository,
    condicaoPagamentoRepo?: import('../repositories/inMemoryCondicaoPagamentoRepository.js').CondicaoPagamentoRepository,
  ) {
    this.empresaOperations = new ClienteEmpresaOperations(
      repo,
      audit,
      tenantGuard,
      rbacGuard,
      tabelaPrecoRepo,
      condicaoPagamentoRepo,
    );
  }

  conferirLegado(ctx: RequestContext, input: unknown) {
    return conferirClientesLegado(this.repo, this.rbacGuard, ctx, input);
  }

  async list(ctx: RequestContext, options: ClienteListOptions = {}) {
    this.assertScope(ctx);
    await this.assertPermission(ctx, 'visualizar');
    if (options.clienteEmpresaId !== undefined && (!options.operacao
      || !clienteOperacaoLinkSchema.shape.id.safeParse(options.clienteEmpresaId).success
      || Boolean(options.search || options.codigo || options.documento)
      || (options.offset ?? 0) !== 0)) {
      throw new AppError(422, 'VALIDATION_ERROR', 'Invalid exact operational customer selector');
    }
    if (options.operacao) {
      if (!ctx.empresaId) throw new AppError(422, 'CLIENTE_OPERATIONAL_SCOPE_REQUIRED', 'Active company scope required');
      if (options.ativo === false || (options.limit !== undefined && (!Number.isSafeInteger(options.limit) || options.limit < 1 || options.limit > 200))
        || (options.offset !== undefined && (!Number.isSafeInteger(options.offset) || options.offset < 0))
        || (options.search !== undefined && (options.search.length > 200 || options.search !== options.search.trim()))) {
        throw new AppError(422, 'VALIDATION_ERROR', 'Invalid operational customer selector');
      }
      await this.tenantGuard.assertEmpresaInGroup(ctx.groupId, ctx.empresaId);
    }
    const limit = Math.min(Math.max(options.limit ?? 50, 1), 200);
    const offset = Math.max(options.offset ?? 0, 0);
    // Fail-safe: sem ?ativo= explícito, listar SOMENTE ativo=true.
    const ativo = typeof options.ativo === 'boolean' ? options.ativo : true;
    const page = await this.repo.listPage({
      groupId: ctx.groupId,
      empresaId: ctx.empresaId,
      operacao: options.operacao,
      clienteEmpresaId: options.clienteEmpresaId,
      ativo,
      search: options.search,
      codigo: options.codigo,
      documento: options.documento,
      orderBy: options.orderBy,
      orderDir: options.orderDir,
      limit,
      offset,
    });
    if (options.operacao) await this.assertPermission(ctx, 'visualizar');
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

  export(ctx: RequestContext, input: unknown) {
    return exportClientes({ repo: this.repo, audit: this.audit, rbac: this.rbacGuard, tenant: this.tenantGuard }, ctx, input);
  }

  correctInactiveLegacyName(ctx: RequestContext, input: unknown) {
    return correctInactiveLegacyName({ repo: this.repo, audit: this.audit, rbac: this.rbacGuard }, ctx, input);
  }

  enrichLegacyContacts(ctx: RequestContext, input: unknown) {
    return enrichLegacyContacts({ repo: this.repo, audit: this.audit, rbac: this.rbacGuard }, ctx, input);
  }

  async get(ctx: RequestContext, id: string) {
    ctx = { ...ctx };
    this.assertScope(ctx);
    await this.assertPermission(ctx, 'visualizar');
    const row = await this.repo.getById({ groupId: ctx.groupId, empresaId: ctx.empresaId }, id);
    // Soft-deleted: inexistente para operação padrão (404).
    if (!row || row.ativo === false) {
      throw new AppError(404, 'CLIENTE_NOT_FOUND', 'Cliente not found in tenant scope');
    }
    await this.assertPermission(ctx, 'visualizar');
    return withClienteContatosVersion(ctx, row);
  }

  /**
   * Sugere vínculo por documento no Grupo. Não cria, não mescla e não copia o cliente.
   * Mescla destrutiva continua fora desta leitura.
   */
  async sugerirVinculo(ctx: RequestContext, input: { documento?: unknown } = {}) {
    this.assertScope(ctx);
    await this.assertPermission(ctx, 'visualizar');
    const raw = String(input.documento ?? '').trim();
    if (raw.length > 32) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Documento invalido');
    }
    const docNorm = normalizeDocumento(raw);
    const vazio = {
      sugestao: false,
      motivo: docNorm ? 'sem_match' : 'documento_ausente',
      mescla: 'proibida' as const,
    };
    if (!docNorm) return vazio;

    const existing = await this.repo.findByDocumento(ctx.groupId, docNorm);
    if (!existing || existing.ativo === false || existing.group_id !== ctx.groupId) return vazio;

    await this.audit.append({
      groupId: ctx.groupId,
      empresaId: ctx.empresaId,
      actorId: ctx.actorId,
      actorEmail: ctx.actorEmail,
      entity: 'Cliente',
      entityId: existing.id,
      action: 'possible_duplicate',
      beforeData: null,
      afterData: {
        documento: maskDocumento(docNorm),
        cliente_id: existing.id,
        mescla: 'revisao_humana_obrigatoria',
      },
      requestId: ctx.requestId,
      ipAddress: ctx.ipAddress,
    });

    return {
      sugestao: true,
      motivo: 'documento_igual_no_grupo',
      mescla: 'revisao_humana_obrigatoria' as const,
      cliente_id: existing.id,
      codigo: existing.codigo,
      nome: existing.nome || existing.razao_social || null,
      documento_mascarado: maskDocumento(docNorm),
      group_id: ctx.groupId,
    };
  }

  async findByLegacyIdentity(ctx: RequestContext, sourceSystem: string, codigoLegado: string) {
    this.assertScope(ctx);
    if (ctx.empresaId) throw new AppError(400,'LEGACY_GROUP_SCOPE_REQUIRED','Group context required');
    if (![sourceSystem,codigoLegado].every(value => typeof value === 'string' && value.trim() === value && value.length > 0 && value.length <= 80)) {
      throw new AppError(400,'VALIDATION_ERROR','Explicit legacy identity required');
    }
    await this.assertPermission(ctx,'visualizar');
    await this.rbacGuard.assertAllowed(ctx,'Cadastros','cliente','importar',{allowGlobalWildcard:false});
    return this.repo.findByLegacyIdentity(ctx.groupId,sourceSystem,codigoLegado);
  }

  async create(ctx: RequestContext, payload: unknown) {
    this.assertScope(ctx);
    await this.assertPermission(ctx, 'criar');
    this.rejectForbiddenFields(payload);
    const parsed = clienteCreateSchema.safeParse(payload);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid Cliente payload', parsed.error.flatten());
    }
    if (parsed.data.contatos !== undefined) {
      assertContactReferences(parsed.data.contatos);
    }
    const empresaId = parsed.data.empresa_id ?? ctx.empresaId ?? null;
    if (parsed.data.source_system && parsed.data.codigo_legado) {
      await this.rbacGuard.assertAllowed(ctx,'Cadastros','cliente','importar',{allowGlobalWildcard:false});
      if (empresaId) throw new AppError(400,'LEGACY_GROUP_SCOPE_REQUIRED','Imported master must belong to Group');
      if (await this.repo.findByLegacyIdentity(ctx.groupId,parsed.data.source_system,parsed.data.codigo_legado)) {
        throw new AppError(409,'LEGACY_RECONCILIATION_REQUIRED','Imported identity already exists');
      }
    }
    await this.tenantGuard.assertEmpresaInGroup(ctx.groupId, empresaId);
    if (empresaId) await this.empresaOperations.assertCanCreate(ctx);

    const docNorm = normalizeDocumento(parsed.data.documento ?? parsed.data.cpf_cnpj ?? '');
    if (docNorm) {
      const existing = await this.repo.findByDocumento(ctx.groupId, docNorm);
      if (existing) {
        await this.audit.append({
          groupId: ctx.groupId,
          empresaId: existing.empresa_id ?? ctx.empresaId,
          actorId: ctx.actorId,
          actorEmail: ctx.actorEmail,
          entity: 'Cliente',
          entityId: existing.id,
          action: 'duplicate_block',
          beforeData: sanitizeClienteAudit(existing),
          afterData: {
            attempted_documento: maskDocumento(docNorm),
            attempted_tipo: parsed.data.tipo,
            reason: 'DUPLICATE_DOCUMENT',
          },
          requestId: ctx.requestId,
          ipAddress: ctx.ipAddress,
        });
        throw new AppError(409, 'DUPLICATE_DOCUMENT', 'Cliente with same CPF/CNPJ already exists in group');
      }
    }

    try {
      return await this.repo.withTransaction(async (executor) => {
        let created = await this.repo.create(
          { groupId: ctx.groupId, empresaId: ctx.empresaId },
          { ...parsed.data, empresa_id: empresaId },
          ctx.actorId,
          executor,
        );
        if (parsed.data.contatos !== undefined) {
          const complete = await this.repo.update(
            { groupId: ctx.groupId, empresaId: ctx.empresaId }, created.id,
            { contatos: parsed.data.contatos }, executor,
          );
          if (!complete) throw new AppError(409, 'CLIENTE_CREATE_INCOMPLETE', 'Initial contacts were not persisted');
          created = complete;
        }
        await this.audit.append({
          groupId: ctx.groupId,
          empresaId: created.empresa_id ?? ctx.empresaId,
          actorId: ctx.actorId,
          actorEmail: ctx.actorEmail,
          entity: 'Cliente',
          entityId: created.id,
          action: 'create',
          afterData: sanitizeClienteAudit(created),
          requestId: ctx.requestId,
          ipAddress: ctx.ipAddress,
        }, executor);
        if (empresaId) {
          const link = await this.repo.getEmpresaLink(
            { groupId: ctx.groupId, empresaId: ctx.empresaId },
            created.id,
            empresaId,
            executor,
          );
          if (!link) {
            throw new AppError(
              500,
              'CLIENTE_EMPRESA_LINK_FAILED',
              'Cliente relationship was not created',
            );
          }
          await this.empresaOperations.auditCreatedLink(ctx, link, executor);
        }
        return withClienteContatosVersion(ctx, created);
      });
    } catch (error) {
      await this.handleCreateConflict(ctx, error, docNorm, parsed.data.tipo);
      throw error;
    }
  }

  async update(ctx: RequestContext, id: string, payload: unknown) {
    ctx = { ...ctx };
    const parsed = clienteUpdateSchema.safeParse(payload);
    this.assertScope(ctx);
    await this.assertPermission(ctx, 'editar');
    this.rejectForbiddenFields(payload);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid Cliente payload', parsed.error.flatten());
    }
    const scope = { groupId: ctx.groupId, empresaId: ctx.empresaId };
    // Preserve the committed negative audit outside the mutation transaction.
    const preflight = await this.repo.getById(scope,id);
    if(!preflight || preflight.ativo===false)throw new AppError(404,'CLIENTE_NOT_FOUND','Cliente not found in tenant scope');
    this.validateUpdatedIdentity(preflight,parsed.data);
    if (parsed.data.documento !== undefined || parsed.data.cpf_cnpj !== undefined) {
      const docNorm = normalizeDocumento(parsed.data.documento ?? parsed.data.cpf_cnpj ?? '');
      if (docNorm) {
        const existing = await this.repo.findByDocumento(ctx.groupId, docNorm);
        if (existing && existing.id !== id) {
          await this.audit.append({
            groupId: ctx.groupId,
            empresaId: existing.empresa_id ?? ctx.empresaId,
            actorId: ctx.actorId,
            actorEmail: ctx.actorEmail,
            entity: 'Cliente',
            entityId: existing.id,
            action: 'duplicate_block',
            beforeData: sanitizeClienteAudit(existing),
            afterData: {
              attempted_documento: maskDocumento(docNorm),
              attempted_cliente_id: id,
              reason: 'DUPLICATE_DOCUMENT',
            },
            requestId: ctx.requestId,
            ipAddress: ctx.ipAddress,
          });
          throw new AppError(409, 'DUPLICATE_DOCUMENT', 'Cliente with same CPF/CNPJ already exists in group');
        }
      }
    }

    return this.repo.withTransaction(async(executor)=>{
      await this.assertPermission(ctx,'editar',executor);
      const before = await this.repo.getById(scope, id,executor,{forUpdate:true});
      if (!before || before.ativo === false) {
        throw new AppError(404, 'CLIENTE_NOT_FOUND', 'Cliente not found in tenant scope');
      }
      if (parsed.data.contatos !== undefined) {
        assertClienteContatosVersion(ctx, before, parsed.data.expectedVersion);
        assertContactReferences(parsed.data.contatos);
        await this.tenantGuard.assertEmpresaInGroup(ctx.groupId, ctx.empresaId, executor);
      }
      if (before.source_system && before.codigo_legado && (['origem','source_system','codigo_legado','legacy_id','migration_batch'] as const)
        .some(field => parsed.data[field] !== undefined && parsed.data[field] !== before[field])) {
        throw new AppError(409,'LEGACY_RECONCILIATION_REQUIRED','Imported provenance is immutable');
      }
      if (!(before.source_system && before.codigo_legado) && (parsed.data.source_system || parsed.data.codigo_legado)) {
        await this.rbacGuard.assertAllowed(ctx,'Cadastros','cliente','importar',{allowGlobalWildcard:false,executor});
      }
      if(parsed.data.ativo===false)await this.assertPermission(ctx,'inativar',executor);
      if (parsed.data.ativo === true && before.ativo === false) {
        await this.assertPermission(ctx, 'restaurar', executor);
      }
      this.validateUpdatedIdentity(before, parsed.data);
      const empresaId = parsed.data.empresa_id === undefined ? before.empresa_id : parsed.data.empresa_id;
      if ((parsed.data.source_system ?? before.source_system)
        && (parsed.data.codigo_legado ?? before.codigo_legado) && empresaId) {
        throw new AppError(400,'LEGACY_GROUP_SCOPE_REQUIRED','Imported master must belong to Group');
      }
      await this.tenantGuard.assertEmpresaInGroup(ctx.groupId, empresaId,executor);


      let updated: Cliente | null;
      try {
        const { expectedVersion: _version, ...fields } = parsed.data;
        updated = await this.repo.update(scope, id, fields,executor);
      } catch (error) {
        this.rethrowConflict(error);
        throw error;
      }
      if (!updated) throw new AppError(404, 'CLIENTE_NOT_FOUND', 'Cliente not found in tenant scope');
      await this.audit.append({
        groupId: ctx.groupId,
        empresaId: updated.empresa_id ?? ctx.empresaId,
        actorId: ctx.actorId,
        actorEmail: ctx.actorEmail,
        entity: 'Cliente',
        entityId: id,
        action: 'update',
        beforeData: sanitizeClienteAudit(before),
        afterData: sanitizeClienteAudit(updated),
        requestId: ctx.requestId,
        ipAddress: ctx.ipAddress,
      },executor);
      await this.assertPermission(ctx, 'editar', executor);
      return withClienteContatosVersion(ctx, updated);
    });
  }

  async softDelete(ctx: RequestContext, id: string) {
    this.assertScope(ctx);
    await this.assertPermission(ctx, 'inativar');
    const scope = { groupId: ctx.groupId, empresaId: ctx.empresaId };
    return this.repo.withTransaction(async(executor)=>{
      await this.assertPermission(ctx,'inativar',executor);
      const before = await this.repo.getById(scope, id,executor,{forUpdate:true});
      if (!before || before.ativo === false) {
        throw new AppError(404, 'CLIENTE_NOT_FOUND', 'Cliente not found in tenant scope');
      }
      const updated = await this.repo.softDelete(scope, id,executor);
      if (!updated) throw new AppError(404, 'CLIENTE_NOT_FOUND', 'Cliente not found in tenant scope');
      await this.audit.append({
        groupId: ctx.groupId,
        empresaId: updated.empresa_id ?? ctx.empresaId,
        actorId: ctx.actorId,
        actorEmail: ctx.actorEmail,
        entity: 'Cliente',
        entityId: id,
        action: 'soft_delete',
        beforeData: sanitizeClienteAudit(before),
        afterData: sanitizeClienteAudit(updated),
        requestId: ctx.requestId,
        ipAddress: ctx.ipAddress,
      },executor);
      return updated;
    });
  }

  restoreBulkSnapshot(ctx: RequestContext, item: AppliedBulkItem) {
    this.assertScope(ctx);
    return restoreClienteBulkSnapshot({ repo: this.repo, audit: this.audit, rbac: this.rbacGuard, tenant: this.tenantGuard }, ctx, item);
  }

  async restore(ctx: RequestContext, id: string) {
    this.assertScope(ctx);
    await this.assertPermission(ctx, 'restaurar');
    const scope = { groupId: ctx.groupId, empresaId: ctx.empresaId };
    return this.repo.withTransaction(async(executor)=>{
      await this.assertPermission(ctx,'restaurar',executor);
      const before = await this.repo.getById(scope, id,executor,{forUpdate:true});
      // Restore só de inativo existente no tenant; ativo → 404 idempotente.
      if (!before || before.ativo === true) {
        throw new AppError(404, 'CLIENTE_NOT_FOUND', 'Cliente not found for restore in tenant scope');
      }
      const updated = await this.repo.restore(scope, id,executor);
      if (!updated) throw new AppError(404, 'CLIENTE_NOT_FOUND', 'Cliente not found for restore in tenant scope');
      await this.audit.append({
        groupId: ctx.groupId,
        empresaId: updated.empresa_id ?? ctx.empresaId,
        actorId: ctx.actorId,
        actorEmail: ctx.actorEmail,
        entity: 'Cliente',
        entityId: id,
        action: 'restore',
        beforeData: sanitizeClienteAudit(before),
        afterData: sanitizeClienteAudit(updated),
        requestId: ctx.requestId,
        ipAddress: ctx.ipAddress,
      },executor);
      return updated;
    });
  }

  async listEmpresaLinks(
    ctx: RequestContext,
    clienteId: string,
    options: ClienteEmpresaListOptions = {},
  ) {
    return this.empresaOperations.list(ctx, clienteId, options);
  }

  async getEmpresaLink(ctx: RequestContext, clienteId: string, empresaId: string) {
    return this.empresaOperations.get(ctx, clienteId, empresaId);
  }

  async createEmpresaLink(
    ctx: RequestContext,
    clienteId: string,
    empresaId: string,
    payload: unknown,
  ) {
    return this.empresaOperations.create(ctx, clienteId, empresaId, payload);
  }

  async updateEmpresaLink(
    ctx: RequestContext,
    clienteId: string,
    empresaId: string,
    payload: unknown,
  ) {
    return this.empresaOperations.update(ctx, clienteId, empresaId, payload);
  }

  async blockEmpresaLink(
    ctx: RequestContext,
    clienteId: string,
    empresaId: string,
    payload: unknown,
  ) {
    return this.empresaOperations.block(ctx, clienteId, empresaId, payload);
  }

  async unblockEmpresaLink(ctx: RequestContext, clienteId: string, empresaId: string) {
    return this.empresaOperations.unblock(ctx, clienteId, empresaId);
  }

  async softDeleteEmpresaLink(ctx: RequestContext, clienteId: string, empresaId: string) {
    return this.empresaOperations.softDelete(ctx, clienteId, empresaId);
  }

  async restoreEmpresaLink(ctx: RequestContext, clienteId: string, empresaId: string) {
    return this.empresaOperations.restore(ctx, clienteId, empresaId);
  }

  private async handleCreateConflict(
    ctx: RequestContext,
    error: unknown,
    docNorm: string,
    tipo: string,
  ) {
    const message = error instanceof Error ? error.message : String(error);
    if (/unique|duplicate/i.test(message) && /legacy_identity/i.test(message)) {
      throw new AppError(409,'LEGACY_RECONCILIATION_REQUIRED','Imported identity conflicts');
    }
    if (/unique|duplicate/i.test(message) && /documento/i.test(message)) {
      const existing = docNorm ? await this.repo.findByDocumento(ctx.groupId, docNorm) : null;
      await this.audit.append({
        groupId: ctx.groupId,
        empresaId: existing?.empresa_id ?? ctx.empresaId,
        actorId: ctx.actorId,
        actorEmail: ctx.actorEmail,
        entity: 'Cliente',
        entityId: existing?.id ?? null,
        action: 'duplicate_block',
        beforeData: sanitizeClienteAudit(existing),
        afterData: {
          attempted_documento: maskDocumento(docNorm),
          attempted_tipo: tipo,
          reason: 'DUPLICATE_DOCUMENT',
        },
        requestId: ctx.requestId,
        ipAddress: ctx.ipAddress,
      });
      throw new AppError(409, 'DUPLICATE_DOCUMENT', 'Cliente with same CPF/CNPJ already exists in group');
    }
    this.rethrowConflict(error);
  }

  private rejectForbiddenFields(payload: unknown) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return;
    const keys = Object.keys(payload as Record<string, unknown>);
    const forbidden = keys.filter((k) => (
      (CLIENTE_FORBIDDEN_FIELDS as readonly string[]).includes(k)
      || /^(limite_|credito_|tabela_preco|vendedor_|saldo_)/i.test(k)
    ));
    if (forbidden.length > 0) {
      throw new AppError(
        400,
        'OPERATIONAL_FIELD_FORBIDDEN',
        'Cliente master-data API rejects commercial/credit operational fields',
        { fields: forbidden },
      );
    }
  }

  private validateUpdatedIdentity(
    before: Cliente,
    data: ReturnType<typeof clienteUpdateSchema.parse>,
  ) {
    const candidate = clienteCreateSchema.safeParse({
      empresa_id: data.empresa_id === undefined ? before.empresa_id : data.empresa_id,
      ativo: data.ativo === undefined ? before.ativo : data.ativo,
      tipo: data.tipo ?? before.tipo,
      documento: data.documento === undefined && data.cpf_cnpj === undefined
        ? before.documento
        : (data.documento ?? data.cpf_cnpj),
      nome: data.nome === undefined ? before.nome : data.nome,
      razao_social: data.razao_social === undefined ? before.razao_social : data.razao_social,
      nome_fantasia: data.nome_fantasia === undefined ? before.nome_fantasia : data.nome_fantasia,
      nome_social: data.nome_social === undefined ? before.nome_social : data.nome_social,
      inscricao_estadual: data.inscricao_estadual === undefined
        ? before.inscricao_estadual
        : data.inscricao_estadual,
      inscricao_municipal: data.inscricao_municipal === undefined
        ? before.inscricao_municipal
        : data.inscricao_municipal,
      email: data.email === undefined ? before.email : data.email,
      telefone: data.telefone === undefined ? before.telefone : data.telefone,
      celular: data.celular === undefined ? before.celular : data.celular,
      status: data.status ?? before.status,
      origem: data.origem ?? before.origem,
      codigo_legado: data.codigo_legado === undefined ? before.codigo_legado : data.codigo_legado,
      legacy_id: data.legacy_id === undefined ? before.legacy_id : data.legacy_id,
      source_system: data.source_system === undefined ? before.source_system : data.source_system,
      migration_batch: data.migration_batch === undefined
        ? before.migration_batch
        : data.migration_batch,
      observacoes: data.observacoes === undefined ? before.observacoes : data.observacoes,
    });
    if (!candidate.success) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Invalid Cliente payload',
        candidate.error.flatten(),
      );
    }
  }

  private assertPermission(ctx: RequestContext, action: RbacAction,executor?:DbQueryExecutor) {
    return this.rbacGuard.assertAllowed(ctx, 'Cadastros', 'cliente', action,{executor});
  }

  private assertScope(ctx: RequestContext) {
    if (!ctx.groupId) {
      throw new AppError(400, 'GROUP_ID_REQUIRED', 'groupId is required');
    }
  }

  private rethrowConflict(error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    if (/legacy_identity/i.test(message)) throw new AppError(409,'LEGACY_RECONCILIATION_REQUIRED','Imported identity conflicts');
    if (/unique|duplicate/i.test(message)) {
      throw new AppError(409, 'CONFLICT', 'Cliente conflicts with an existing record');
    }
    if (/TENANT_FK_MISMATCH/i.test(message)) {
      throw new AppError(409, 'TENANT_FK_MISMATCH', message);
    }
  }
}
