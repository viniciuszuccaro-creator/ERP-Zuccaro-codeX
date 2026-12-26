import { AppError } from '../api/errors.js';
import { z } from 'zod';
import type { AuditAction, AuditRepository, RequestContext } from '../audit/types.js';
import { sanitizeAuditSnapshot } from '../audit/sanitizeAuditSnapshot.js';
import type { DbQueryExecutor } from '../db/client.js';
import type { RbacAction, RbacGuard } from '../db/rbacGuard.js';
import type { TenantGuard } from '../db/tenantGuard.js';
import type { ClienteRepository } from '../repositories/inMemoryClienteRepository.js';
import type { TabelaPrecoRepository, TabelaPrecoScope } from '../repositories/inMemoryTabelaPrecoRepository.js';
import {
  businessDateSaoPaulo,
  dateOnly,
  publicTabelaPreco,
  publicTabelaPrecoItem,
  tabelaPrecoAuditSnapshot,
  tabelaPrecoCreateSchema,
  tabelaPrecoEmpresaAuditSnapshot,
  tabelaPrecoItemAuditSnapshot,
  tabelaPrecoItemCreateSchema,
  tabelaPrecoItemUpdateSchema,
  tabelaPrecoUpdateSchema,
  type TabelaPreco,
  type TabelaPrecoItem,
  type TabelaPrecoItemCreate,
  type TabelaPrecoItemUpdate,
} from '../repositories/tabelaPrecoTypes.js';

export type TabelaPrecoListOptions = {
  ativo?: boolean;
  vigente?: boolean;
  ehPadrao?: boolean;
  search?: string;
  orderBy?: 'nome' | 'codigo' | 'created_at';
  orderDir?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
};

export class TabelaPrecoService {
  constructor(
    private readonly repo: TabelaPrecoRepository,
    private readonly audit: AuditRepository,
    private readonly tenantGuard: TenantGuard,
    private readonly rbacGuard: RbacGuard,
    private readonly clientes: Pick<ClienteRepository, 'getEmpresaLinkById'>,
  ) {}

  async list(ctx: RequestContext, options: TabelaPrecoListOptions = {}) {
    await this.prepare(ctx, 'visualizar', { requireEmpresa: true });
    if (options.search && options.search.length > 200) this.validationError({ search: 'max_length_200' });
    const limit = this.pageNumber(options.limit, 50, 1, 200);
    const offset = this.pageNumber(options.offset, 0, 0, Number.MAX_SAFE_INTEGER);
    const page = await this.repo.listPage({
      groupId: ctx.groupId,
      empresaId: ctx.empresaId,
      ativo: typeof options.ativo === 'boolean' ? options.ativo : true,
      vigenteEm: options.vigente ? businessDateSaoPaulo() : undefined,
      ehPadrao: options.ehPadrao,
      search: options.search,
      orderBy: options.orderBy,
      orderDir: options.orderDir,
      limit,
      offset,
    });
    return {
      data: page.rows.map((row) => publicTabelaPreco(row, { empresaId: ctx.empresaId })),
      meta: {
        limit,
        offset,
        total: page.total,
        hasMore: offset + page.rows.length < page.total,
      },
    };
  }

  async listHistorico(ctx: RequestContext, options: { limit?: number; offset?: number } = {}) {
    const empresaId = ctx.empresaId;
    if (!ctx.groupId) throw new AppError(400, 'GROUP_ID_REQUIRED', 'groupId is required');
    if (!empresaId) throw new AppError(400, 'EMPRESA_ID_REQUIRED', 'empresaId is required');
    await this.tenantGuard.assertEmpresaInGroup(ctx.groupId, empresaId);
    await this.rbacGuard.assertAllowed(ctx, 'Cadastros', 'historico_ajustes_preco', 'visualizar', {
      allowGlobalWildcard: false,
    });

    const limit = this.pageNumber(options.limit, 50, 1, 200);
    const offset = this.pageNumber(options.offset, 0, 0, Number.MAX_SAFE_INTEGER);
    const { rows, total } = await this.repo.listHistoricoPage({
      groupId: ctx.groupId, empresaId, limit, offset,
    });
    return { data: rows, meta: { limit, offset, total, hasMore: offset + rows.length < total } };
  }

  async get(ctx: RequestContext, tabelaId: string) {
    await this.prepare(ctx, 'visualizar', { requireEmpresa: true, tabelaId });
    const tabela = await this.repo.get(this.scope(ctx), tabelaId);
    if (!tabela || !tabela.ativo) this.notFound();
    return publicTabelaPreco(tabela, { empresaId: ctx.empresaId });
  }

  async create(ctx: RequestContext, payload: unknown) {
    await this.prepare(ctx, 'criar', { requireEmpresa: true });
    const parsed = tabelaPrecoCreateSchema.safeParse(payload);
    if (!parsed.success) this.validationError(parsed.error.flatten());
    const { itens = [], ...cabecalho } = parsed.data;
    if (itens.length) await this.assertPermission(ctx, 'gerenciar-itens');
    try {
      const tabela = await this.repo.withTransaction(async (executor) => {
        if (itens.length && !executor) this.requireAtomicStorage();
        const created = await this.repo.create(
          { groupId: ctx.groupId, empresaId: ctx.empresaId! },
          cabecalho,
          ctx.actorId,
          executor,
        );
        await this.appendTabelaAudit(ctx, 'create', null, created, executor);
        for (const item of itens) {
          await this.createAuditedItem(ctx, created.id, item, executor);
        }
        return created;
      });
      return publicTabelaPreco(tabela, { empresaId: ctx.empresaId });
    } catch (error) {
      this.rethrowKnown(error);
      throw error;
    }
  }

  async update(ctx: RequestContext, tabelaId: string, payload: unknown) {
    await this.prepare(ctx, 'editar', { requireEmpresa: true, tabelaId });
    const parsed = tabelaPrecoUpdateSchema.safeParse(payload);
    if (!parsed.success) this.validationError(parsed.error.flatten());
    const { itens, ...cabecalho } = parsed.data;
    if (itens) {
      await this.assertPermission(ctx, 'gerenciar-itens');
      const ids = [...itens.inativar, ...itens.atualizar.map(({ id }) => id)];
      if (new Set(ids).size !== ids.length) this.validationError({ itens: 'duplicate_item_id' });
    }
    try {
      const updated = await this.repo.withTransaction(async (executor) => {
        if (itens && !executor) this.requireAtomicStorage();
        await this.repo.lock(this.scope(ctx), tabelaId, executor);
        const before = await this.requireActive(ctx, tabelaId, executor);
        const inicio = cabecalho.vigencia_inicio ?? before.vigencia_inicio;
        const fim = cabecalho.vigencia_fim === undefined ? before.vigencia_fim : cabecalho.vigencia_fim;
        if (fim !== null && fim < inicio) {
          this.validationError({ vigencia_fim: 'vigencia_fim_before_inicio' });
        }
        const after = await this.repo.update(this.scope(ctx), tabelaId, cabecalho, ctx.actorId, executor);
        if (!after) this.notFound();
        await this.appendTabelaAudit(ctx, 'update', before, after, executor);
        if (itens) {
          for (const id of itens.inativar) await this.inactivateAuditedItem(ctx, tabelaId, id, executor);
          for (const { id, preco } of itens.atualizar) {
            await this.updateAuditedItem(ctx, tabelaId, id, { preco }, executor);
          }
          for (const item of itens.criar) await this.createAuditedItem(ctx, tabelaId, item, executor);
        }
        return after;
      });
      return publicTabelaPreco(updated, { empresaId: ctx.empresaId });
    } catch (error) {
      this.rethrowKnown(error);
      throw error;
    }
  }

  async softDelete(ctx: RequestContext, tabelaId: string) {
    await this.prepare(ctx, 'inativar', { requireEmpresa: true, tabelaId });
    const updated = await this.repo.withTransaction(async (executor) => {
      // A concurrent Cliente–Empresa restore must finish before we count active references.
      await this.repo.lock(this.scope(ctx), tabelaId, executor);
      const before = await this.requireActive(ctx, tabelaId, executor);
      if (await this.repo.hasActivePadrao(ctx.groupId, tabelaId, executor)) {
        throw new AppError(409, 'TABELA_PRECO_IN_USE', 'Tabela is empresa default; unset padrao first');
      }
      const refs = await this.repo.countActiveClienteEmpresaRefs(ctx.groupId, tabelaId, executor);
      if (refs > 0) {
        throw new AppError(409, 'TABELA_PRECO_IN_USE', 'Tabela referenced by active ClienteEmpresa');
      }
      const after = await this.repo.softDelete(this.scope(ctx), tabelaId, ctx.actorId, executor);
      if (!after) this.notFound();
      await this.appendTabelaAudit(ctx, 'inactivate', before, after, executor);
      return after;
    });
    return publicTabelaPreco(updated, { empresaId: ctx.empresaId });
  }

  async restore(ctx: RequestContext, tabelaId: string) {
    await this.prepare(ctx, 'restaurar', { requireEmpresa: true, tabelaId });
    try {
      const updated = await this.repo.withTransaction(async (executor) => {
        const before = await this.repo.get({ groupId: ctx.groupId }, tabelaId, executor);
        if (!before || before.ativo) this.notFound();
        const after = await this.repo.restore({ groupId: ctx.groupId }, tabelaId, ctx.actorId, executor);
        if (!after) this.notFound();
        await this.appendTabelaAudit(ctx, 'restore', before, after, executor);
        return after;
      });
      return publicTabelaPreco(updated, { empresaId: ctx.empresaId });
    } catch (error) {
      this.rethrowKnown(error);
      throw error;
    }
  }

  async linkEmpresa(ctx: RequestContext, tabelaId: string, empresaId: string) {
    await this.prepare(ctx, 'vincular-empresa', { requireEmpresa: true, tabelaId });
    this.assertUuid(empresaId, 'empresaId');
    const targetEmpresaId = empresaId.toLowerCase();
    await this.tenantGuard.assertEmpresaInGroup(ctx.groupId, targetEmpresaId);
    const updated = await this.repo.withTransaction(async (executor) => {
      await this.requireActive(ctx, tabelaId, executor);
      const after = await this.repo.linkEmpresa(this.scope(ctx), tabelaId, targetEmpresaId, ctx.actorId, executor);
      const link = after.empresas.find((row) => row.ativo && row.empresa_id === targetEmpresaId);
      if (!link) this.notFound();
      await this.appendLinkAudit(ctx, 'link', tabelaId, link, executor);
      return after;
    });
    return publicTabelaPreco(updated, { empresaId: ctx.empresaId });
  }

  async unlinkEmpresa(ctx: RequestContext, tabelaId: string, empresaId: string) {
    await this.prepare(ctx, 'vincular-empresa', { requireEmpresa: true, tabelaId });
    this.assertUuid(empresaId, 'empresaId');
    try {
      const updated = await this.repo.withTransaction(async (executor) => {
        // Setting another table as default can change this link without locking this header.
        await this.repo.lock({ groupId: ctx.groupId, empresaId }, tabelaId, executor, 'unlinkEmpresa');
        const before = await this.requireActive(ctx, tabelaId, executor);
        const beforeLink = before.empresas.find((row) => row.ativo && row.empresa_id.toLowerCase() === empresaId.toLowerCase());
        if (!beforeLink) this.notFound();
        const after = await this.repo.unlinkEmpresa(this.scope(ctx), tabelaId, beforeLink.empresa_id, ctx.actorId, executor);
        if (!after) this.notFound();
        const afterLink = after.empresas.find((row) => row.empresa_id === beforeLink.empresa_id);
        await this.appendLinkAudit(
          ctx,
          'inactivate',
          tabelaId,
          afterLink ?? {
            tabela_preco_id: tabelaId,
            empresa_id: beforeLink.empresa_id,
            eh_padrao: false,
            ativo: false,
          },
          executor,
          beforeLink,
        );
        return after;
      });
      return publicTabelaPreco(updated, { empresaId: ctx.empresaId });
    } catch (error) {
      this.rethrowKnown(error);
      throw error;
    }
  }

  async restoreEmpresa(ctx: RequestContext, tabelaId: string, empresaId: string) {
    await this.prepare(ctx, 'vincular-empresa', { requireEmpresa: true, tabelaId });
    this.assertUuid(empresaId, 'empresaId');
    await this.tenantGuard.assertEmpresaInGroup(ctx.groupId, empresaId);
    const updated = await this.repo.withTransaction(async (executor) => {
      // The same lock as unlink covers the target link even when it is inactive.
      await this.repo.lock({ groupId: ctx.groupId, empresaId }, tabelaId, executor, 'unlinkEmpresa');
      const before = await this.requireActive(ctx, tabelaId, executor);
      const beforeLink = before.empresas.find((row) => !row.ativo && row.empresa_id.toLowerCase() === empresaId.toLowerCase());
      if (!beforeLink) this.notFound();
      const after = await this.repo.restoreEmpresa(this.scope(ctx), tabelaId, beforeLink.empresa_id, ctx.actorId, executor);
      if (!after) this.notFound();
      const link = after.empresas.find((row) => row.id === beforeLink.id && row.ativo);
      if (!link) this.notFound();
      await this.appendLinkAudit(ctx, 'restore', tabelaId, link, executor, beforeLink);
      return after;
    });
    return publicTabelaPreco(updated, { empresaId: ctx.empresaId });
  }

  async setPadrao(ctx: RequestContext, tabelaId: string) {
    await this.prepare(ctx, 'definir-padrao', { requireEmpresa: true, tabelaId });
    try {
      return await this.repo.withTransaction(async (executor) => {
        const scope = { groupId: ctx.groupId, empresaId: ctx.empresaId! };
        const activeLink = (tabela: TabelaPreco) => {
          const link = tabela.empresas.find((row) =>
            row.ativo && row.group_id === tabela.group_id && row.tabela_preco_id === tabela.id
            && row.empresa_id.toLowerCase() === scope.empresaId.toLowerCase(),
          );
          if (!link) this.notFound();
          return link;
        };
        await this.repo.lock(scope, tabelaId, executor, 'setDefault');
        const beforeLink = activeLink(await this.requireActive(ctx, tabelaId, executor));
        const after = await this.repo.setPadrao(scope, tabelaId, ctx.actorId, executor);
        const afterLink = activeLink(after);
        await this.appendLinkAudit(ctx, 'update', tabelaId, afterLink, executor, beforeLink);
        return publicTabelaPreco(after, { empresaId: afterLink.empresa_id });
      });
    } catch (error) {
      this.rethrowKnown(error);
      throw error;
    }
  }

  async listItens(ctx: RequestContext, tabelaId: string, options: { ativo?: boolean; limit?: number; offset?: number } = {}) {
    await this.prepare(ctx, 'visualizar', { requireEmpresa: true, tabelaId });
    await this.requireActive(ctx, tabelaId);
    const limit = this.pageNumber(options.limit, 50, 1, 500);
    const offset = this.pageNumber(options.offset, 0, 0, Number.MAX_SAFE_INTEGER);
    const page = await this.repo.listItens({
      groupId: ctx.groupId,
      empresaId: ctx.empresaId!,
      tabelaPrecoId: tabelaId,
      ativo: typeof options.ativo === 'boolean' ? options.ativo : true,
      limit,
      offset,
    });
    return {
      data: page.rows.map(publicTabelaPrecoItem),
      meta: {
        limit,
        offset,
        total: page.total,
        hasMore: offset + page.rows.length < page.total,
      },
    };
  }

  async createItem(ctx: RequestContext, tabelaId: string, payload: unknown) {
    await this.prepare(ctx, 'gerenciar-itens', { requireEmpresa: true, tabelaId });
    const parsed = tabelaPrecoItemCreateSchema.safeParse(payload);
    if (!parsed.success) this.validationError(parsed.error.flatten());
    try {
      const item = await this.repo.withTransaction(async (executor) => {
        await this.requireActive(ctx, tabelaId, executor);
        return this.createAuditedItem(ctx, tabelaId, parsed.data, executor);
      });
      return publicTabelaPrecoItem(item);
    } catch (error) {
      this.rethrowKnown(error);
      throw error;
    }
  }

  async updateItem(ctx: RequestContext, tabelaId: string, itemId: string, payload: unknown) {
    await this.prepare(ctx, 'gerenciar-itens', { requireEmpresa: true, tabelaId });
    const parsed = tabelaPrecoItemUpdateSchema.safeParse(payload);
    if (!parsed.success) this.validationError(parsed.error.flatten());
    const item = await this.repo.withTransaction(async (executor) => {
      await this.repo.lock(this.scope(ctx), tabelaId, executor);
      await this.requireActive(ctx, tabelaId, executor);
      return this.updateAuditedItem(ctx, tabelaId, itemId, parsed.data, executor);
    });
    return publicTabelaPrecoItem(item);
  }

  async softDeleteItem(ctx: RequestContext, tabelaId: string, itemId: string) {
    await this.prepare(ctx, 'gerenciar-itens', { requireEmpresa: true, tabelaId });
    const item = await this.repo.withTransaction(async (executor) => {
      await this.repo.lock(this.scope(ctx), tabelaId, executor);
      await this.requireActive(ctx, tabelaId, executor);
      return this.inactivateAuditedItem(ctx, tabelaId, itemId, executor);
    });
    return publicTabelaPrecoItem(item);
  }

  async restoreItem(ctx: RequestContext, tabelaId: string, itemId: string) {
    await this.prepare(ctx, 'gerenciar-itens', { requireEmpresa: true, tabelaId });
    const item = await this.repo.withTransaction(async (executor) => {
      await this.requireActive(ctx, tabelaId, executor);
      const before = await this.repo.getItem(this.scope(ctx), tabelaId, itemId, executor);
      if (!before || before.ativo) this.notFound();
      await this.assertProdutoUnidade(ctx, before.produto_id, before.unidade_medida_id, executor);
      const after = await this.repo.restoreItem(
        this.scope(ctx), tabelaId, itemId, ctx.actorId, executor,
      );
      if (!after) this.notFound();
      await this.appendItemAudit(ctx, 'restore', before, after, executor);
      return after;
    });
    return publicTabelaPrecoItem(item);
  }

  async assertAuthorizedTabela(ctx: RequestContext, tabelaId: string) {
    if (!ctx.empresaId) {
      throw new AppError(400, 'EMPRESA_ID_REQUIRED', 'empresaId is required');
    }
    this.assertUuid(tabelaId, 'tabela_preco_id');
    const ok = await this.repo.isAuthorizedForEmpresa(ctx.groupId, tabelaId, ctx.empresaId);
    if (!ok) {
      throw new AppError(404, 'TABELA_PRECO_NOT_FOUND', 'TabelaPreco not found');
    }
  }

  /**
   * Preço efetivo para captura em Orçamento/Pedido.
   * RBAC Comercial já foi assertado pelo caller; não exige Cadastros.tabela_preco.visualizar.
   * Tabela vem do vínculo ClienteEmpresa (fallback padrão Empresa) — nunca do payload do cliente.
   */
  async resolveSalePrice(
    ctx: RequestContext,
    input: {
      clienteEmpresaId: string;
      produtoId: string;
      unidadeMedidaId: string;
      businessDate?: string;
    },
    executor?:DbQueryExecutor,
  ) {
    if (!ctx.groupId) throw new AppError(400, 'GROUP_ID_REQUIRED', 'groupId is required');
    if (!ctx.empresaId) throw new AppError(400, 'EMPRESA_ID_REQUIRED', 'empresaId is required');
    await this.tenantGuard.assertEmpresaInGroup(ctx.groupId, ctx.empresaId,executor);
    const parsed = z.object({
      clienteEmpresaId: z.string().uuid(),
      produtoId: z.string().uuid(),
      unidadeMedidaId: z.string().uuid(),
      businessDate: dateOnly.optional(),
    }).strict().safeParse(input);
    if (!parsed.success) this.validationError(parsed.error.flatten());
    return this.resolvePriceForClienteEmpresaLink(ctx, parsed.data,executor);
  }

  async resolveClientPrice(ctx: RequestContext, input: unknown) {
    await this.prepare(ctx, 'visualizar', { requireEmpresa: true });
    await this.rbacGuard.assertAllowed(ctx, 'Cadastros', 'cliente_empresa', 'visualizar');
    const parsed = z.object({
      clienteEmpresaId: z.string().uuid(),
      produtoId: z.string().uuid(),
      unidadeMedidaId: z.string().uuid(),
      businessDate: dateOnly.optional(),
    }).strict().safeParse(input);
    if (!parsed.success) this.validationError(parsed.error.flatten());
    return this.resolvePriceForClienteEmpresaLink(ctx, parsed.data);
  }

  private async resolvePriceForClienteEmpresaLink(
    ctx: RequestContext,
    data: {
      clienteEmpresaId: string;
      produtoId: string;
      unidadeMedidaId: string;
      businessDate?: string;
    },
    executor?:DbQueryExecutor,
  ) {
    const link = await this.clientes.getEmpresaLinkById(
      { groupId: ctx.groupId, empresaId: ctx.empresaId }, data.clienteEmpresaId,executor,
    );
    if (!link || !link.ativo) {
      throw new AppError(404, 'CLIENTE_EMPRESA_NOT_FOUND', 'ClienteEmpresa not found');
    }
    if (link.bloqueado || !link.habilitado_operacao) {
      throw new AppError(422, 'CLIENTE_EMPRESA_INDISPONIVEL', 'ClienteEmpresa unavailable');
    }
    return this.repo.resolvePrice({
      groupId: ctx.groupId,
      empresaId: ctx.empresaId!,
      clienteEmpresaTabelaId: link.tabela_preco_id,
      produtoId: data.produtoId,
      unidadeMedidaId: data.unidadeMedidaId,
      businessDate: data.businessDate ?? businessDateSaoPaulo(),
    },executor);
  }

  async resolvePrice(
    ctx: RequestContext,
    input: unknown,
  ) {
    await this.prepare(ctx, 'visualizar', { requireEmpresa: true });
    const parsed = z.object({
      clienteEmpresaTabelaId: z.string().uuid().nullable().optional(),
      produtoId: z.string().uuid(),
      unidadeMedidaId: z.string().uuid(),
      businessDate: dateOnly.optional(),
    }).strict().safeParse(input);
    if (!parsed.success) this.validationError(parsed.error.flatten());
    return this.repo.resolvePrice({
      groupId: ctx.groupId,
      empresaId: ctx.empresaId!,
      clienteEmpresaTabelaId: parsed.data.clienteEmpresaTabelaId,
      produtoId: parsed.data.produtoId,
      unidadeMedidaId: parsed.data.unidadeMedidaId,
      businessDate: parsed.data.businessDate ?? businessDateSaoPaulo(),
    });
  }

  private async assertProdutoUnidade(ctx: RequestContext, produtoId: string, unidadeId: string, executor?: DbQueryExecutor) {
    const ctxInfo = await this.repo.getProdutoUnidadeContext(ctx.groupId, ctx.empresaId!, produtoId, unidadeId, executor);
    if (!ctxInfo || !ctxInfo.produtoAtivo || !ctxInfo.unidadeAtivo) {
      throw new AppError(404, 'PRODUTO_UNIDADE_NOT_FOUND', 'Produto/unidade not found in group');
    }
    const principalOk = ctxInfo.unidadePrincipalId === unidadeId;
    const secondaryOk = ctxInfo.unidadesSecundarias
      .map((s) => s.toLowerCase())
      .includes(ctxInfo.unidadeSigla.toLowerCase());
    if (!principalOk && !secondaryOk) {
      throw new AppError(422, 'UNIDADE_NOT_ALLOWED', 'Unidade not allowed for produto');
    }
  }

  private requireAtomicStorage(): never {
    throw new AppError(503, 'TRANSACTION_REQUIRED', 'Price table and item changes require transactional storage');
  }

  private async updateAuditedItem(
    ctx: RequestContext,
    tabelaId: string,
    itemId: string,
    data: TabelaPrecoItemUpdate,
    executor: DbQueryExecutor | undefined,
  ) {
    const before = await this.repo.getItem(this.scope(ctx), tabelaId, itemId, executor);
    if (!before || !before.ativo) this.notFound();
    await this.assertProdutoUnidade(ctx, before.produto_id, before.unidade_medida_id, executor);
    const after = await this.repo.updateItem(
      this.scope(ctx), tabelaId, itemId, data, ctx.actorId, executor,
    );
    if (!after) this.notFound();
    await this.appendItemAudit(ctx, 'update', before, after, executor);
    return after;
  }

  private async inactivateAuditedItem(
    ctx: RequestContext,
    tabelaId: string,
    itemId: string,
    executor: DbQueryExecutor | undefined,
  ) {
    const before = await this.repo.getItem(this.scope(ctx), tabelaId, itemId, executor);
    if (!before || !before.ativo) this.notFound();
    const after = await this.repo.softDeleteItem(
      this.scope(ctx), tabelaId, itemId, ctx.actorId, executor,
    );
    if (!after) this.notFound();
    await this.appendItemAudit(ctx, 'inactivate', before, after, executor);
    return after;
  }

  private async createAuditedItem(
    ctx: RequestContext,
    tabelaId: string,
    item: TabelaPrecoItemCreate,
    executor: DbQueryExecutor | undefined,
  ) {
    await this.assertProdutoUnidade(ctx, item.produto_id, item.unidade_medida_id, executor);
    const created = await this.repo.createItem(this.scope(ctx), tabelaId, item, ctx.actorId, executor);
    await this.appendItemAudit(ctx, 'create', null, created, executor);
    return created;
  }

  private async prepare(
    ctx: RequestContext,
    action: RbacAction,
    options: { requireEmpresa?: boolean; tabelaId?: string } = {},
  ) {
    if (!ctx.groupId) throw new AppError(400, 'GROUP_ID_REQUIRED', 'groupId is required');
    if (options.requireEmpresa && !ctx.empresaId) {
      throw new AppError(400, 'EMPRESA_ID_REQUIRED', 'empresaId is required');
    }
    if (ctx.empresaId) {
      await this.tenantGuard.assertEmpresaInGroup(ctx.groupId, ctx.empresaId);
    }
    await this.assertPermission(ctx, action);
    if (options.tabelaId) {
      this.assertUuid(options.tabelaId, 'tabelaId');
      const row = await this.repo.get(this.scope(ctx), options.tabelaId);
      if (!row) this.notFound();
    }
  }

  private async requireActive(ctx: RequestContext, tabelaId: string, executor?: DbQueryExecutor) {
    const row = await this.repo.get(this.scope(ctx), tabelaId, executor);
    if (!row || !row.ativo) this.notFound();
    return row;
  }

  private scope(ctx: RequestContext): TabelaPrecoScope {
    return { groupId: ctx.groupId, empresaId: ctx.empresaId };
  }

  private async assertPermission(ctx: RequestContext, action: RbacAction) {
    await this.rbacGuard.assertAllowed(ctx, 'Cadastros', 'tabela_preco', action);
  }

  private async appendTabelaAudit(
    ctx: RequestContext,
    action: AuditAction,
    before: TabelaPreco | null,
    after: TabelaPreco,
    executor?: DbQueryExecutor,
  ) {
    await this.audit.append({
      groupId: ctx.groupId,
      empresaId: ctx.empresaId,
      actorId: ctx.actorId,
      actorEmail: ctx.actorEmail,
      entity: 'TabelaPreco',
      entityId: after.id,
      action,
      beforeData: before ? sanitizeAuditSnapshot(tabelaPrecoAuditSnapshot(before)) : undefined,
      afterData: sanitizeAuditSnapshot(tabelaPrecoAuditSnapshot(after)),
      requestId: ctx.requestId,
      ipAddress: ctx.ipAddress,
    }, executor);
  }

  private async appendLinkAudit(
    ctx: RequestContext,
    action: AuditAction,
    tabelaId: string,
    link: { tabela_preco_id: string; empresa_id: string; eh_padrao: boolean; ativo: boolean },
    executor?: DbQueryExecutor,
    before?: { tabela_preco_id: string; empresa_id: string; eh_padrao: boolean; ativo: boolean },
  ) {
    await this.audit.append({
      groupId: ctx.groupId,
      empresaId: ctx.empresaId,
      actorId: ctx.actorId,
      actorEmail: ctx.actorEmail,
      entity: 'TabelaPrecoEmpresa',
      entityId: tabelaId,
      action,
      beforeData: before ? sanitizeAuditSnapshot(tabelaPrecoEmpresaAuditSnapshot(before)) : undefined,
      afterData: sanitizeAuditSnapshot(tabelaPrecoEmpresaAuditSnapshot(link)),
      requestId: ctx.requestId,
      ipAddress: ctx.ipAddress,
    }, executor);
  }

  private async appendItemAudit(
    ctx: RequestContext,
    action: AuditAction,
    before: TabelaPrecoItem | null,
    after: TabelaPrecoItem,
    executor?: DbQueryExecutor,
  ) {
    await this.audit.append({
      groupId: ctx.groupId,
      empresaId: ctx.empresaId,
      actorId: ctx.actorId,
      actorEmail: ctx.actorEmail,
      entity: 'TabelaPrecoItem',
      entityId: after.id,
      action,
      beforeData: before ? sanitizeAuditSnapshot(tabelaPrecoItemAuditSnapshot(before)) : undefined,
      afterData: sanitizeAuditSnapshot(tabelaPrecoItemAuditSnapshot(after)),
      requestId: ctx.requestId,
      ipAddress: ctx.ipAddress,
    }, executor);
  }

  private rethrowKnown(error: unknown) {
    if (error instanceof AppError) throw error;
    const message = error instanceof Error ? error.message : String(error);
    const code = error instanceof Error ? (error as Error & { code?: string }).code : undefined;
    if (code === 'TABELA_PRECO_OWNER_REQUIRED' || message.includes('TABELA_PRECO_OWNER_REQUIRED')) {
      throw new AppError(409, 'TABELA_PRECO_OWNER_REQUIRED', 'Owner empresa authorization cannot be removed');
    }
    if (code === 'TABELA_PRECO_NOT_AUTHORIZED' || message.includes('TABELA_PRECO_NOT_AUTHORIZED')) {
      throw new AppError(404, 'TABELA_PRECO_NOT_FOUND', 'TabelaPreco not found');
    }
    if (
      message.includes('uq_tabelas_preco_origem_nome_ativo')
      || message.includes('uq_tabela_preco_empresas_padrao_ativo')
      || message.includes('tabela_preco_itens_tabela_preco_id_produto_id_unidade_medida_id_key')
      || message.includes('duplicate key')
    ) {
      throw new AppError(409, 'CONFLICT', 'Conflict on unique constraint');
    }
    if (message.includes('TENANT_FK_MISMATCH')) {
      throw new AppError(404, 'TABELA_PRECO_NOT_FOUND', 'TabelaPreco not found');
    }
  }

  private pageNumber(value: number | undefined, fallback: number, min: number, max: number) {
    if (value == null || Number.isNaN(value)) return fallback;
    return Math.min(max, Math.max(min, Math.trunc(value)));
  }

  private assertUuid(value: string, field: string) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) {
      throw new AppError(400, 'VALIDATION_ERROR', `Invalid ${field}`);
    }
  }

  private validationError(details: unknown): never {
    throw new AppError(422, 'VALIDATION_ERROR', 'Validation failed', details);
  }

  private notFound(): never {
    throw new AppError(404, 'TABELA_PRECO_NOT_FOUND', 'TabelaPreco not found');
  }
}
