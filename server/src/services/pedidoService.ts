import { createHash } from 'node:crypto';
import { AppError, isAppError } from '../api/errors.js';
import { sanitizeAuditSnapshot } from '../audit/sanitizeAuditSnapshot.js';
import type { AuditAction, AuditRepository, RequestContext } from '../audit/types.js';
import type { DbQueryExecutor } from '../db/client.js';
import type { RbacAction, RbacGuard } from '../db/rbacGuard.js';
import type { TenantGuard } from '../db/tenantGuard.js';
import type { UnidadeMedida } from '../repositories/cadastroTypes.js';
import type { ClienteLocalRepository } from '../repositories/inMemoryClienteLocalRepository.js';
import type { ClienteRepository } from '../repositories/inMemoryClienteRepository.js';
import type { CondicaoPagamentoRepository } from '../repositories/inMemoryCondicaoPagamentoRepository.js';
import type { ObraRepository } from '../repositories/inMemoryObraRepository.js';
import type { ProdutoRepository } from '../repositories/inMemoryProdutoRepository.js';
import type { TabelaPrecoRepository } from '../repositories/inMemoryTabelaPrecoRepository.js';
import type { OrcamentoRepository } from '../repositories/orcamentoTypes.js';
import { PEDIDO_STATUS, pedidoCreateSchema, type Pedido, type PedidoCreate, type PedidoRepository, type PedidoScope, type PedidoStatus } from '../repositories/pedidoTypes.js';
import type { TenantEntityRepository } from './tenantCrudService.js';
import {
  assertDescontoDentroDaAlcadaOuAprovar,
  descontoExcedeAlcadaLivre,
  type DescontoAlcadaDecisao,
} from './comercialDescontoAlcadaPolicy.js';
import {
  assertMargemDentroDaAlcadaOuAprovar,
  type ComercialCostPort,
} from './comercialMargemAlcadaPolicy.js';
import {
  deveLiberarDescontoSemAprovarPorAvista,
  type ComercialAlcadaConfigPort,
} from './comercialCondicaoAvistaPolicy.js';
import { z } from 'zod';
import type { PedidoListOptions, PedidoListResult, PedidoResumoEmpresa } from '../repositories/pedidoTypes.js';

export const conversionSchema = z.object({
  tipo_operacao: z.enum(['ENTREGA', 'RETIRADA']),
  revisao: z.number().int().positive().optional(),
  data_entrega_solicitada: z.string().datetime(),
  cliente_local_id: z.string().uuid().nullable().optional(),
  obra_id: z.string().uuid().nullable().optional(),
  tabela_preco_id: z.string().uuid().nullable().optional(),
  observacoes: z.string().trim().max(1000).optional(),
}).strict();

/** Porta mínima para snapshot de preço na venda direta (não usada na conversão de Orçamento). */
export type PedidoSalePricePort = {
  resolveSalePrice(
    ctx: RequestContext,
    input: { clienteEmpresaId: string; produtoId: string; unidadeMedidaId: string },
    executor?:DbQueryExecutor,
  ): Promise<{ preco: string; tabela_preco_id?: string } | null>;
};

export type { ComercialCostPort, ComercialAlcadaConfigPort };

export function pedidoAuditSnapshot(row: Pedido) {
  return sanitizeAuditSnapshot({ id: row.id, group_id: row.group_id, empresa_id: row.empresa_id, numero: row.numero, status: row.status, cliente_empresa_id: row.cliente_empresa_id, cliente_local_id: row.cliente_local_id, obra_id: row.obra_id, tabela_preco_id: row.tabela_preco_id, condicao_pagamento_id: row.condicao_pagamento_id, orcamento_id: row.orcamento_id, vendedor_id: row.vendedor_id, tipo_operacao: row.tipo_operacao, data_entrega_solicitada: row.data_entrega_solicitada, subtotal: row.subtotal, desconto: row.desconto, total: row.total, ativo: row.ativo, quantidade_itens: row.itens.length, requer_producao: row.itens.some((item) => item.requer_producao) });
}

export class PedidoService {
  constructor(
    private readonly repo: PedidoRepository,
    private readonly orcamentos: OrcamentoRepository,
    private readonly audit: AuditRepository,
    private readonly tenantGuard: TenantGuard,
    private readonly rbac: RbacGuard,
    private readonly clientes: Pick<ClienteRepository, 'getEmpresaLinkById' | 'getEmpresaLink'>,
    private readonly produtos: Pick<ProdutoRepository, 'getById'> & Partial<Pick<ProdutoRepository,'getForOperation'>>,
    private readonly unidades: Pick<TenantEntityRepository<UnidadeMedida, never, never>, 'getById'>,
    private readonly condicoes: Pick<CondicaoPagamentoRepository, 'get'>,
    private readonly locais: Pick<ClienteLocalRepository, 'get'>,
    private readonly obras: Pick<ObraRepository, 'get'>,
    private readonly tabelas: Pick<TabelaPrecoRepository, 'get'>,
    private readonly prices: PedidoSalePricePort,
    /** Opcional: sem porta de custo a alçada de margem não roda (não inventa custo). */
    private readonly costs: ComercialCostPort | null = null,
    /** Opcional: config de alçada (à vista); ausente = fail-closed (não libera). */
    private readonly alcadaConfig: ComercialAlcadaConfigPort | null = null,
  ) {}

  async create(ctx: RequestContext, payload: unknown) {
    ctx=Object.freeze({...ctx});
    const scope = await this.prepare(ctx, 'criar');
    const data = this.parse(payload);
    if (data.orcamento_id) throw new AppError(422, 'PEDIDO_ORIGEM_INVALIDA', 'Use quotation conversion endpoint');
    const fingerprintInput = { ...data, actor_id: ctx.actorId };
    delete fingerprintInput.idempotency_key;
    const fingerprint = data.idempotency_key
      ? createHash('sha256').update(JSON.stringify(fingerprintInput)).digest('hex') : undefined;
    return this.repo.withTransaction(async (executor) => {
      if(executor)await executor.query("SELECT set_config('app.group_id',$1,true),set_config('app.empresa_id',$2,true)",[scope.groupId,scope.empresaId]);
      await this.prepare(ctx,'criar',executor);
      if (data.idempotency_key) {
        await this.repo.lockIdempotency(scope, data.idempotency_key, executor);
        await this.prepare(ctx,'criar',executor);
        const prior = await this.repo.getByIdempotencyKey(scope, data.idempotency_key, executor);
        if (prior) {
          if (prior.fingerprint !== fingerprint) throw new AppError(409, 'PEDIDO_IDEMPOTENCY_CONFLICT', 'Key already used with different input');
          return prior.row;
        }
      }
      await this.validateReferences(scope, data, executor);
      const priced = await this.applyServerPriceSnapshots(ctx, data,executor);
      // Create: criador = actor → alçada acima da livre nunca autoaprova (à vista com regra explícita dispensa alçada).
      await this.assertDescontoAlcada(ctx, scope, priced, ctx.actorId!, executor);
      const margemDecision = await this.assertMargemAlcada(ctx, scope, priced.itens,executor);
      await this.prepare(ctx,'criar',executor);
      const created = await this.repo.create(scope, priced, ctx.actorId!, executor, fingerprint);
      await this.auditMargemOverride(ctx, created.id, margemDecision, executor);
      await this.auditRow(ctx, 'create', null, created, executor);
      return created;
    });
  }

  async convert(ctx: RequestContext, orcamentoId: string, payload: unknown, sharedExecutor?: DbQueryExecutor) {
    ctx=Object.freeze({...ctx});
    const scope = await this.prepare(ctx, 'converter-pedido', sharedExecutor);
    this.assertId(orcamentoId, 'orcamentoId');
    const parsed = conversionSchema.safeParse(payload);
    if (!parsed.success) this.validation(parsed.error.flatten());
    const convert = async (executor?: DbQueryExecutor) => {
      if(executor)await executor.query("SELECT set_config('app.group_id',$1,true),set_config('app.empresa_id',$2,true)",[scope.groupId,scope.empresaId]);
        await this.prepare(ctx, 'converter-pedido', executor);
        const quote = await this.orcamentos.get(scope, orcamentoId, executor, true);
        if (!quote) throw new AppError(404, 'ORCAMENTO_NOT_FOUND', 'Orcamento not found');
        if (await this.repo.getByOrcamento(scope, orcamentoId, executor)) this.convertedConflict();
        if (!quote.ativo || quote.status !== 'EM_ABERTO') throw new AppError(409, 'ORCAMENTO_STATE_CONFLICT', 'Orcamento is not open');
        const { revisao, ...conversion } = parsed.data;
        if (revisao !== undefined && revisao !== quote.revisao) {
          throw new AppError(409, 'ORCAMENTO_REVISAO_CONFLITO',
            'O orçamento mudou. Reabra o orçamento antes de converter.');
        }
        if (parsed.data.tabela_preco_id && parsed.data.tabela_preco_id !== quote.tabela_preco_id) {
          throw new AppError(422, 'PEDIDO_TABELA_PRECO_DIVERGENTE', 'Price table differs from quotation snapshot');
        }
        // Não-retroatividade: preserva preco_unitario já snapshotado no Orçamento.
        const draft = {
          ...conversion,
          orcamento_id: quote.id,
          cliente_empresa_id: quote.cliente_empresa_id,
          condicao_pagamento_id: quote.condicao_pagamento_id,
          tabela_preco_id: quote.tabela_preco_id ?? undefined,
          observacoes: parsed.data.observacoes ?? quote.observacoes ?? undefined,
          itens: quote.itens.map((item) => ({
            produto_id: item.produto_id,
            unidade_id: item.unidade_id,
            descricao: item.descricao,
            unidade_sigla: item.unidade_sigla,
            quantidade: item.quantidade,
            preco_unitario: item.preco_unitario,
            desconto: item.desconto ?? '0',
            requer_producao: item.requer_producao === true,
          })),
        };
        const dataParsed = pedidoCreateSchema.safeParse(draft);
        if (!dataParsed.success) this.validation(dataParsed.error.flatten());
        const data: PedidoCreate = dataParsed.data;
        await this.validateReferences(scope, data, executor);
        // Segregação: aprovador do desconto ≠ criador do Orçamento (à vista com regra explícita dispensa alçada).
        const criadorOrcamento = await this.resolveCriadorActorId('Orcamento', orcamentoId, executor);
        const alcada = await this.assertDescontoAlcada(ctx, scope, data, criadorOrcamento, executor);
        const margemDecision = await this.assertMargemAlcada(ctx, scope, data.itens, executor);
        await this.prepare(ctx,'converter-pedido',executor);
        const created = await this.repo.create(scope, data, ctx.actorId!, executor);
        await this.auditMargemOverride(ctx, created.id, margemDecision, executor);
        await this.auditRow(ctx, 'create', null, created, executor);
        if (alcada.aprovadaPorOutro) {
          await this.audit.append({
            groupId: ctx.groupId, empresaId: ctx.empresaId, actorId: ctx.actorId,
            actorEmail: ctx.actorEmail, entity: 'Pedido', entityId: created.id, action: 'approve',
            afterData: {
              ...pedidoAuditSnapshot(created),
              desconto_alcada: {
                aprovada_por_outro: true,
                desconto_bps: alcada.descontoBps,
                criador_actor_id: criadorOrcamento,
                origem: 'ORCAMENTO',
                orcamento_id: orcamentoId,
              },
            },
            requestId: ctx.requestId, ipAddress: ctx.ipAddress,
          }, executor);
        }
        return created;
      };
    try {
      return sharedExecutor ? await convert(sharedExecutor) : await this.repo.withTransaction(convert);
    } catch (error) {
      const violation=error as {code?:string;constraint?:string};
      if ((violation.code==='23505' && violation.constraint==='pedidos_empresa_id_orcamento_id_key')
        || String((error as Error).message).includes('PEDIDO_ORCAMENTO_ALREADY_CONVERTED')) this.convertedConflict();
      throw error;
    }
  }

  async get(ctx: RequestContext, id: string) { const scope = await this.prepare(ctx, 'visualizar'); this.assertId(id, 'pedidoId'); return this.requirePedido(scope, id); }
  async history(ctx: RequestContext, id: string) { const scope = await this.prepare(ctx, 'visualizar'); this.assertId(id, 'pedidoId'); await this.requirePedido(scope, id); return this.repo.history(scope, id); }

  async list(ctx: RequestContext, options: PedidoListOptions = {}, executor?: DbQueryExecutor, summaryOnly = false, resolveEmpresas?: () => Promise<readonly string[]>): Promise<PedidoListResult> {
    ctx = Object.freeze({ ...ctx });
    options = Object.freeze({ ...options });
    const groupSummary = !ctx.empresaId && options.limit === 0 && (options.incluirResumo === true || options.incluirResumo === 'true');
    const parsed = this.parseListOptions(options, summaryOnly || groupSummary);
    if (groupSummary) {
      if (options.offset !== undefined && options.offset !== 0) this.validation({ offset: 'group_summary_requires_zero' });
      return this.listGroupSummary(ctx, options, parsed, resolveEmpresas);
    }
    const scope = await this.prepare(ctx, 'visualizar', executor);
    const { periodoInicio, periodoFim, excluirCancelados, incluirResumo, limit, offset, search } = parsed;
    const resumoMeta = (value: { valor_total: string; ticket_medio: string } | undefined, quantidade: number) => {
      if (!incluirResumo) return {};
      if (!value) throw new AppError(503, 'PEDIDO_RESUMO_UNAVAILABLE', 'Complete order summary unavailable');
      return { resumo: { estado: 'confirmado', fonte: 'Pedido', escopo: 'empresa', quantidade,
        ...value, periodo: { inicio: periodoInicio, fim: periodoFim, fim_exclusivo: true },
        excluir_cancelados: excluirCancelados === true, natureza: 'valor_de_pedidos' } };
    };
    // clienteId (mestre): resolve vínculo via repositório tenant-scoped — autorizado por
    // Comercial.Pedido.visualizar. Não exige Cadastros.cliente_empresa.visualizar (Central360).
    // Leitura histórica: vínculo inativo ainda resolve o id (pedidos passados).
    // Create/update continuam exigindo vínculo ativo em validateReferences.
    let clienteEmpresaId = options.clienteEmpresaId;
    if (options.clienteId) {
      const link = await this.clientes.getEmpresaLink(scope, options.clienteId, scope.empresaId, executor);
      if (!link) {
        if (incluirResumo) await this.prepare(ctx, 'visualizar', executor);
        return { data: [], meta: { limit, offset, total: 0, hasMore: false, ...resumoMeta({ valor_total: '0.000000', ticket_medio: '0.000000' }, 0) } };
      }
      clienteEmpresaId = link.id;
    }
    const page = await this.repo.list(scope, limit, offset, executor, { search: search || undefined, status: options.status as PedidoStatus | undefined, clienteEmpresaId, tipoOperacao: options.tipoOperacao as 'ENTREGA' | 'RETIRADA' | undefined,
      periodoInicio, periodoFim, excluirCancelados, incluirResumo });
    if (incluirResumo) await this.prepare(ctx, 'visualizar', executor);
    return { data: page.rows, meta: { limit, offset, total: page.total, hasMore: offset + page.rows.length < page.total,
      ...resumoMeta(page.resumo, page.total) } };
  }

  private parseListOptions(options: PedidoListOptions, summaryOnly: boolean) {
    const bool = z.union([z.boolean(), z.enum(['true', 'false'])]).transform(value => value === true || value === 'true').optional();
    const report = z.object({
      periodoInicio: z.string().datetime({ offset: true }).optional(),
      periodoFim: z.string().datetime({ offset: true }).optional(),
      excluirCancelados: bool, incluirResumo: bool,
    }).safeParse({ periodoInicio: options.periodoInicio, periodoFim: options.periodoFim,
      excluirCancelados: options.excluirCancelados, incluirResumo: options.incluirResumo });
    if (!report.success) this.validation(report.error.flatten());
    const { periodoInicio, periodoFim, excluirCancelados, incluirResumo } = report.data;
    if (Boolean(periodoInicio) !== Boolean(periodoFim) || (incluirResumo && !periodoInicio)
      || (periodoInicio && periodoFim && Date.parse(periodoInicio) >= Date.parse(periodoFim))) {
      this.validation({ periodo: 'inicio_inclusive_e_fim_exclusivo_obrigatorios_em_ordem' });
    }
    const limit = summaryOnly ? 0 : Math.min(200, Math.max(1, Number.isFinite(options.limit) ? Math.trunc(options.limit!) : 50));
    const offset = Math.max(0, Number.isFinite(options.offset) ? Math.trunc(options.offset!) : 0);
    const search = options.search?.trim();
    if (search && search.length > 80) this.validation({ search: 'max_length_80' });
    if (options.status && !PEDIDO_STATUS.includes(options.status as PedidoStatus)) this.validation({ status: 'invalid' });
    if (options.clienteEmpresaId) this.assertId(options.clienteEmpresaId, 'clienteEmpresaId');
    if (options.clienteId) this.assertId(options.clienteId, 'clienteId');
    if (options.clienteEmpresaId && options.clienteId) this.validation({ clienteId: 'conflito_clienteEmpresaId' });
    if (options.tipoOperacao && !['ENTREGA', 'RETIRADA'].includes(options.tipoOperacao)) this.validation({ tipoOperacao: 'invalid' });
    return { periodoInicio, periodoFim, excluirCancelados, incluirResumo, limit, offset, search };
  }

  private async listGroupSummary(ctx: RequestContext, options: PedidoListOptions,
    parsed: ReturnType<PedidoService['parseListOptions']>, resolveEmpresas?: () => Promise<readonly string[]>): Promise<PedidoListResult> {
    if (!ctx.groupId) throw new AppError(400, 'GROUP_ID_REQUIRED', 'groupId is required');
    this.assertId(ctx.groupId, 'groupId');
    if (!ctx.actorId) throw new AppError(403, 'ACTOR_REQUIRED', 'actorId is required');
    const authorize = () => this.rbac.assertAllowed(ctx, 'Comercial', 'pedido', 'visualizar', { allowGlobalWildcard: false });
    await authorize(); // Active group-scoped profile, not an administrative role assumption.
    const loadCompanies = async () => {
      if (!resolveEmpresas) throw new AppError(503, 'PEDIDO_RESUMO_UNAVAILABLE', 'Verified Auth company scope unavailable');
      const ids = [...await resolveEmpresas()];
      if (ids.length > 100 || new Set(ids).size !== ids.length || ids.some(id => !z.string().uuid().safeParse(id).success)) {
        throw new AppError(503, 'PEDIDO_RESUMO_UNAVAILABLE', 'Authorized company set unavailable');
      }
      return ids.sort();
    };
    const ids = await loadCompanies();
    const snapshot = await this.repo.withTransaction(async q => {
      if (!q) throw new AppError(503, 'PEDIDO_RESUMO_UNAVAILABLE', 'Read snapshot unavailable');
      await this.rbac.assertAllowed(ctx, 'Comercial', 'pedido', 'visualizar', { allowGlobalWildcard: false, executor: q });
      const empresas: PedidoResumoEmpresa[] = [];
      let total = 0; let micro = 0n;
      for (const empresaId of ids) {
        // Same read-only snapshot, actual RLS company scope. Never bypass or read orders unscoped.
        await q.query("SELECT set_config('app.group_id',$1,true),set_config('app.empresa_id',$2,true)", [ctx.groupId, empresaId]);
        const page = await this.list(Object.freeze({ ...ctx, empresaId, scopeType: 'empresa' }), options, q, true);
        const value = page.meta.resumo;
        if (!value || page.data.length !== 0 || !/^\d+\.\d{6}$/.test(value.valor_total)) {
          throw new AppError(503, 'PEDIDO_RESUMO_UNAVAILABLE', 'Complete company summary unavailable');
        }
        total += value.quantidade;
        if (!Number.isSafeInteger(total)) throw new AppError(503, 'PEDIDO_RESUMO_UNAVAILABLE', 'Count exceeds supported range');
        micro += BigInt(value.valor_total.replace('.', ''));
        empresas.push({ empresa_id: empresaId, quantidade: value.quantidade,
          valor_total: value.valor_total, ticket_medio: value.ticket_medio });
      }
      await q.query("SELECT set_config('app.empresa_id','',true)");
      return { ids, empresas, total, micro };
    }, { readOnlySnapshot: true });
    // Fresh checks outside REPEATABLE READ observe revocation/company changes during the read.
    await authorize();
    const current = await loadCompanies();
    if (JSON.stringify(current) !== JSON.stringify(snapshot.ids)) {
      throw new AppError(409, 'PEDIDO_SCOPE_CHANGED', 'Authorized company set changed; retry in current context');
    }
    await authorize();
    const decimal = (value: bigint) => (value / 1000000n).toString() + '.' + (value % 1000000n).toString().padStart(6, '0');
    const count = BigInt(snapshot.total);
    return { data: [], meta: { limit: 0, offset: 0, total: snapshot.total, hasMore: false, modo: 'somente_resumo',
      resumo: { estado: 'confirmado', fonte: 'Pedido', escopo: 'grupo', quantidade: snapshot.total,
        valor_total: decimal(snapshot.micro), ticket_medio: decimal(count === 0n ? 0n : (snapshot.micro + count / 2n) / count),
        periodo: { inicio: parsed.periodoInicio, fim: parsed.periodoFim, fim_exclusivo: true },
        excluir_cancelados: parsed.excluirCancelados === true, natureza: 'valor_de_pedidos',
        empresas: snapshot.empresas, consistencia: 'snapshot_unico', detalhe_por_empresa: true } } };
  }

  async update(ctx: RequestContext, id: string, payload: unknown) {
    ctx=Object.freeze({...ctx});
    const scope = await this.prepare(ctx, 'editar'); this.assertId(id, 'pedidoId'); const data = this.parse(payload);
    if (data.idempotency_key) this.validation({ idempotency_key: 'immutable' });
    return this.repo.withTransaction(async (executor) => {
      if(executor)await executor.query("SELECT set_config('app.group_id',$1,true),set_config('app.empresa_id',$2,true)",[scope.groupId,scope.empresaId]);
      await this.prepare(ctx,'editar',executor);
      const before = await this.requirePedido(scope, id, executor);
      if (before.status !== 'EM_ABERTO') this.stateConflict();
      if ((data.orcamento_id ?? null) !== before.orcamento_id) this.validation({ orcamento_id: 'immutable' });
      if (before.orcamento_id) {
        if (data.cliente_empresa_id !== before.cliente_empresa_id) {
          throw new AppError(422, 'PEDIDO_CLIENTE_IMUTAVEL', 'Quotation customer is immutable');
        }
        if (data.tabela_preco_id && data.tabela_preco_id !== before.tabela_preco_id) {
          throw new AppError(422, 'PEDIDO_TABELA_PRECO_DIVERGENTE', 'Price table differs from quotation snapshot');
        }
        if (data.itens.length !== before.itens.length || data.itens.some((item, index) => {
          const snapshot = before.itens[index];
          return item.produto_id !== snapshot.produto_id
            || item.unidade_id !== snapshot.unidade_id
            || item.descricao !== snapshot.descricao
            || item.unidade_sigla !== snapshot.unidade_sigla
            || this.normalizeMoney(item.preco_unitario) !== snapshot.preco_unitario;
        })) throw new AppError(422, 'PEDIDO_SNAPSHOT_IMUTAVEL', 'Quotation item snapshot is immutable');
      }
      await this.validateReferences(scope, data, executor);
      // Pedido originado de Orçamento: não reconsultar tabela (não-retroatividade).
      const priced = before.orcamento_id
        ? {
          ...data,
          tabela_preco_id: before.tabela_preco_id,
          itens: data.itens.map((item, index) => ({
            ...item,
            requer_producao: before.itens[index].requer_producao,
          })),
        }
        : await this.applyServerPriceSnapshots(ctx, data,executor);
      const criador = await this.resolveCriadorActorId('Pedido', id,executor);
      const alcada = await this.assertDescontoAlcada(ctx, scope, priced, criador, executor);
      const margemDecision = await this.assertMargemAlcada(ctx, scope, priced.itens,executor);
      await this.prepare(ctx,'editar',executor);
      const after = await this.repo.update(scope, id, priced, ctx.actorId!, executor);
      if (!after) this.stateConflict();
      await this.auditMargemOverride(ctx, after.id, margemDecision, executor);
      await this.auditRow(ctx, 'update', before, after, executor);
      if (alcada.aprovadaPorOutro) {
        await this.audit.append({
          groupId: ctx.groupId, empresaId: ctx.empresaId, actorId: ctx.actorId,
          actorEmail: ctx.actorEmail, entity: 'Pedido', entityId: after.id, action: 'approve',
          beforeData: pedidoAuditSnapshot(before),
          afterData: {
            ...pedidoAuditSnapshot(after),
            desconto_alcada: {
              aprovada_por_outro: true,
              desconto_bps: alcada.descontoBps,
              criador_actor_id: criador,
            },
          },
          requestId: ctx.requestId, ipAddress: ctx.ipAddress,
        }, executor);
      }
      return after;
    });
  }

  async transition(ctx: RequestContext, id: string, target: unknown, motivo?: unknown) {
    ctx=Object.freeze({...ctx});
    const scope = await this.prepare(ctx, 'alterar-status'); this.assertId(id, 'pedidoId');
    if (typeof target !== 'string' || !PEDIDO_STATUS.includes(target as PedidoStatus) || target === 'CANCELADO') this.validation({ status: 'invalid' });
    if (motivo !== undefined && (typeof motivo !== 'string' || motivo.length > 500)) this.validation({ motivo: 'invalid' });
    return this.repo.withTransaction(async (executor) => {
      if(executor)await executor.query("SELECT set_config('app.group_id',$1,true),set_config('app.empresa_id',$2,true)",[scope.groupId,scope.empresaId]);
      await this.prepare(ctx,'alterar-status',executor);
      const before = await this.requirePedido(scope, id, executor);
      if (!this.allowedTransition(before, target as PedidoStatus)) this.stateConflict();
      await this.prepare(ctx,'alterar-status',executor);
      const after = await this.repo.changeStatus(scope, id, target as PedidoStatus, ctx.actorId!, motivo as string | undefined, executor);
      if (!after) this.stateConflict();
      await this.auditRow(ctx, 'change_status', before, after, executor);
      return after;
    });
  }

  async cancel(ctx: RequestContext, id: string, motivo?: unknown) {
    ctx=Object.freeze({...ctx});
    const scope = await this.prepare(ctx, 'cancelar'); this.assertId(id, 'pedidoId');
    if (typeof motivo !== 'string' || motivo.trim().length < 3 || motivo.length > 500) this.validation({ motivo: 'invalid' });
    return this.repo.withTransaction(async (executor) => {
      if(executor)await executor.query("SELECT set_config('app.group_id',$1,true),set_config('app.empresa_id',$2,true)",[scope.groupId,scope.empresaId]);
      await this.prepare(ctx,'cancelar',executor);
      const before = await this.requirePedido(scope, id, executor);
      if (before.status !== 'EM_ABERTO') this.stateConflict();
      await this.prepare(ctx,'cancelar',executor);
      const after = await this.repo.changeStatus(scope, id, 'CANCELADO', ctx.actorId!, motivo as string | undefined, executor);
      if (!after) this.stateConflict();
      await this.auditRow(ctx, 'change_status', before, after, executor);
      return after;
    });
  }

  private allowedTransition(row: Pedido, target: PedidoStatus) {
    const ready = row.tipo_operacao === 'ENTREGA' ? 'PRONTO_ENTREGA' : 'PRONTO_RETIRADA';
    if (row.status === 'EM_ABERTO') return row.itens.some((item) => item.requer_producao) ? target === 'EM_PRODUCAO' : target === ready;
    if (row.status === 'EM_PRODUCAO') return target === ready;
    if (row.status === ready) return target === 'FINALIZADO';
    return false;
  }

  private parse(payload: unknown) { const parsed = pedidoCreateSchema.safeParse(payload); if (!parsed.success) this.validation(parsed.error.flatten()); return parsed.data; }

  private async applyServerPriceSnapshots(ctx: RequestContext, data: PedidoCreate,executor?:DbQueryExecutor): Promise<PedidoCreate> {
    const itens = [];
    let tabelaId: string | null | undefined;
    for (const item of data.itens) {
      const resolved = await this.prices.resolveSalePrice(ctx, {
        clienteEmpresaId: data.cliente_empresa_id,
        produtoId: item.produto_id,
        unidadeMedidaId: item.unidade_id,
      },executor);
      if (!resolved?.preco) {
        throw new AppError(422, 'PEDIDO_PRECO_INDISPONIVEL', 'Price unavailable for product/unit in authorized table', {
          produto_id: item.produto_id,
          unidade_id: item.unidade_id,
        });
      }
      if (resolved.tabela_preco_id) {
        if ((data.tabela_preco_id && data.tabela_preco_id !== resolved.tabela_preco_id)
          || (tabelaId && tabelaId !== resolved.tabela_preco_id)) {
          throw new AppError(422, 'PEDIDO_TABELA_PRECO_DIVERGENTE', 'Resolved price table differs from sale table');
        }
        tabelaId = resolved.tabela_preco_id;
      }
      itens.push({ ...item, preco_unitario: this.normalizeMoney(resolved.preco) });
    }
    return { ...data, tabela_preco_id: tabelaId ?? data.tabela_preco_id ?? null, itens };
  }

  private normalizeMoney(value: string): string {
    const [i, f = ''] = String(value).split('.');
    return `${i}.${(f + '000000').slice(0, 6)}`;
  }

  private async validateReferences(scope: PedidoScope, data: PedidoCreate, executor?: DbQueryExecutor) {
    const link = await this.clientes.getEmpresaLinkById(scope, data.cliente_empresa_id, executor);
    if (!link || !link.ativo || link.bloqueado || !link.habilitado_operacao) throw new AppError(422, 'PEDIDO_CLIENTE_INVALIDO', 'ClienteEmpresa unavailable in tenant scope');
    if (data.orcamento_id && data.tipo_operacao === 'ENTREGA' && !data.cliente_local_id) {
      throw new AppError(422, 'PEDIDO_LOCAL_INVALIDO', 'Complete operational delivery address required in tenant scope');
    }
    if (data.cliente_local_id) {
      const local = await this.locais.get({ groupId: scope.groupId, clienteId: link.cliente_id }, data.cliente_local_id, executor);
      if (!local?.ativo || local.endereco_incompleto !== false
        || (data.tipo_operacao === 'ENTREGA' && !local.finalidades.some(p => p.ativo && p.finalidade === 'ENTREGA'))) {
        throw new AppError(422, 'PEDIDO_LOCAL_INVALIDO', 'Complete operational delivery address required in tenant scope');
      }
    }
    if (data.obra_id && !(await this.obras.get({ groupId: scope.groupId, clienteId: link.cliente_id, empresaId: scope.empresaId }, data.obra_id, executor))?.ativo) throw new AppError(422, 'PEDIDO_OBRA_INVALIDA', 'Obra unavailable in tenant scope');
    if (data.tabela_preco_id && !(await this.tabelas.get({ groupId: scope.groupId, empresaId: scope.empresaId }, data.tabela_preco_id, executor))?.ativo) throw new AppError(422, 'PEDIDO_TABELA_INVALIDA', 'TabelaPreco unavailable in tenant scope');
    if (!(await this.condicoes.get(scope, data.condicao_pagamento_id, executor))?.ativo) throw new AppError(422, 'PEDIDO_CONDICAO_INVALIDA', 'CondicaoPagamento unavailable in tenant scope');
    for (const item of data.itens) {
      const product = this.produtos.getForOperation?await this.produtos.getForOperation(scope,item.produto_id,executor):await this.produtos.getById(scope,item.produto_id,executor);
      if (!product?.ativo) throw new AppError(422, 'PEDIDO_PRODUTO_INVALIDO', 'Produto unavailable in tenant scope');
      if (product.unidade_medida_id !== item.unidade_id || !(await this.unidades.getById({ groupId: scope.groupId }, item.unidade_id,executor))?.ativo) throw new AppError(422, 'PEDIDO_UNIDADE_INVALIDA', 'Unidade unavailable for product');
    }
  }

  private async prepare(ctx: RequestContext, action: RbacAction, executor?: DbQueryExecutor): Promise<PedidoScope> {
    ctx = Object.freeze({ ...ctx });
    if (!ctx.groupId) throw new AppError(400, 'GROUP_ID_REQUIRED', 'groupId is required');
    if (!ctx.empresaId) throw new AppError(400, 'EMPRESA_ID_REQUIRED', 'empresaId is required');
    if (!ctx.actorId) throw new AppError(403, 'ACTOR_REQUIRED', 'actorId is required');
    await this.tenantGuard.assertEmpresaInGroup(ctx.groupId, ctx.empresaId, executor);
    await this.rbac.assertAllowed(ctx, 'Comercial', 'pedido', action, { allowGlobalWildcard: false, executor });
    return { groupId: ctx.groupId, empresaId: ctx.empresaId };
  }

  private async resolveCriadorActorId(entity: string, entityId: string, executor?: DbQueryExecutor): Promise<string | null> {
    const entries = await this.audit.listByEntity(entity, entityId, executor);
    const created = entries.find((entry) => entry.action === 'create' && entry.actorId);
    return created?.actorId ?? null;
  }

  private async canAprovarComercial(ctx: RequestContext, executor?: DbQueryExecutor): Promise<boolean> {
    try {
      await this.rbac.assertAllowed(ctx, 'Comercial', 'pedido', 'aprovar', { allowGlobalWildcard: false, executor });
      return true;
    } catch (error) {
      if (isAppError(error) && error.code === 'PERMISSION_DENIED') {
        return false;
      }
      throw error;
    }
  }

  private async assertDescontoAlcada(
    ctx: RequestContext,
    scope: PedidoScope,
    data: PedidoCreate,
    criadorActorId: string | null,
    executor?: DbQueryExecutor,
  ): Promise<DescontoAlcadaDecisao> {
    const liberadoPorAvista = await this.resolveLiberacaoAvista(scope, data.condicao_pagamento_id, executor);
    if (!liberadoPorAvista && !descontoExcedeAlcadaLivre(data.itens)) {
      return { aprovacaoExigida: false, aprovadaPorOutro: false, descontoBps: 0 };
    }

    return assertDescontoDentroDaAlcadaOuAprovar({
      items: data.itens,
      canAprovar: liberadoPorAvista ? false : await this.canAprovarComercial(ctx, executor),
      actorId: ctx.actorId!,
      criadorActorId,
      entityLabel: 'Pedido',
      liberadoPorAvista,
    });
  }

  private async resolveLiberacaoAvista(
    scope: PedidoScope,
    condicaoId: string,
    executor?: DbQueryExecutor,
  ): Promise<boolean> {
    if (!this.alcadaConfig) return false;
    const cfg = await this.alcadaConfig.getConfig({
      groupId: scope.groupId,
      empresaId: scope.empresaId,
    });
    if (cfg?.avistaLiberaDescontoSemAprovar !== true) return false;
    const condicao = await this.condicoes.get(scope, condicaoId, executor);
    return deveLiberarDescontoSemAprovarPorAvista({
      parcelas: condicao?.parcelas,
      regraPermite: true,
    });
  }

  private async assertMargemAlcada(
    ctx: RequestContext,
    scope: PedidoScope,
    itens: PedidoCreate['itens'],
    executor?: DbQueryExecutor,
  ) {
    // Sem porta: skip sem consultar RBAC `aprovar` (não inventa custo / não mascara timeout).
    if (!this.costs) return null;
    return assertMargemDentroDaAlcadaOuAprovar({
      groupId: scope.groupId,
      empresaId: scope.empresaId,
      items: itens,
      costs: this.costs,
      canAprovar: await this.canAprovarComercial(ctx, executor),
      entityLabel: 'Pedido',
    });
  }

  private async auditMargemOverride(
    ctx: RequestContext,
    entityId: string,
    decision: Awaited<ReturnType<typeof assertMargemDentroDaAlcadaOuAprovar>>,
    executor?: DbQueryExecutor,
  ) {
    if (!decision?.overridden) return;
    await this.audit.append({
      groupId: ctx.groupId,
      empresaId: ctx.empresaId,
      actorId: ctx.actorId,
      actorEmail: ctx.actorEmail,
      entity: 'Pedido',
      entityId,
      action: 'approve',
      afterData: {
        margem_alcada_override: true,
        margem_avaliacao: decision.evaluated,
      },
      requestId: ctx.requestId,
      ipAddress: ctx.ipAddress,
    }, executor);
  }

  private async requirePedido(scope: PedidoScope, id: string, executor?: DbQueryExecutor) { const row = await this.repo.get(scope, id, executor); if (!row) throw new AppError(404, 'PEDIDO_NOT_FOUND', 'Pedido not found'); return row; }
  private async auditRow(ctx: RequestContext, action: AuditAction, before: Pedido | null, after: Pedido, executor?: DbQueryExecutor) { await this.audit.append({ groupId: ctx.groupId, empresaId: ctx.empresaId, actorId: ctx.actorId, actorEmail: ctx.actorEmail, entity: 'Pedido', entityId: after.id, action, beforeData: before ? pedidoAuditSnapshot(before) : undefined, afterData: pedidoAuditSnapshot(after), requestId: ctx.requestId, ipAddress: ctx.ipAddress }, executor); }
  private assertId(id: string, field: string) { if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) throw new AppError(400, 'VALIDATION_ERROR', `Invalid ${field}`); }
  private validation(details: unknown): never { throw new AppError(422, 'VALIDATION_ERROR', 'Invalid Pedido payload', details); }
  private stateConflict(): never { throw new AppError(409, 'PEDIDO_STATE_CONFLICT', 'Pedido state does not allow this operation'); }
  private convertedConflict(): never { throw new AppError(409, 'ORCAMENTO_ALREADY_CONVERTED', 'Orcamento already converted to Pedido'); }
}
