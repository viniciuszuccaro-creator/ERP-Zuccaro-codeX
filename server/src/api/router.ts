import { Router, type Request } from 'express';
import { z } from 'zod';
import { AppError } from './errors.js';
import type { AppConfig } from '../config/env.js';
import { publicConfigView } from '../config/env.js';
import type { DbClient } from '../db/client.js';
import { getAuthFoundation } from '../auth/foundation.js';
import { requireTenantScope } from '../middleware/requestContext.js';
import type { ClienteService } from '../services/clienteService.js';
import type { ClienteCentral360Service } from '../services/clienteCentral360Service.js';
import type { ClienteLocalService } from '../services/clienteLocalService.js';
import type { ObraService } from '../services/obraService.js';
import type { TabelaPrecoService } from '../services/tabelaPrecoService.js';
import type { CondicaoPagamentoService } from '../services/condicaoPagamentoService.js';
import type { ComercialSimulacaoVendaService } from '../services/comercialSimulacaoVendaService.js';
import type { OrcamentoService } from '../services/orcamentoService.js';
import type { PedidoService } from '../services/pedidoService.js';
import type { ExpedicaoService } from '../services/expedicaoService.js';
import type { MarcaService } from '../services/marcaService.js';
import type { ProdutoService } from '../services/produtoService.js';
import type { TenantCrudService } from '../services/tenantCrudService.js';
import { createPasswordAuthSession, resolveBearerAuthSession, resolveSessionEntityGuard } from '../services/authSessionService.js';

type CrudLike = {
  list: (ctx: ReturnType<typeof ctxFromReq>, options?: { ativo?: boolean; search?: string; limit?: number }) => Promise<unknown>;
  get: (ctx: ReturnType<typeof ctxFromReq>, id: string) => Promise<unknown>;
  create: (ctx: ReturnType<typeof ctxFromReq>, payload: unknown) => Promise<unknown>;
  update: (ctx: ReturnType<typeof ctxFromReq>, id: string, payload: unknown) => Promise<unknown>;
  softDelete: (ctx: ReturnType<typeof ctxFromReq>, id: string) => Promise<unknown>;
};

export type ApiDeps = {
  config: AppConfig;
  db: DbClient;
  marcaService: MarcaService;
  unidadeService: TenantCrudService<any, any, any>;
  grupoProdutoService: TenantCrudService<any, any, any>;
  setorService: TenantCrudService<any, any, any>;
  produtoService: ProdutoService;
  clienteService: ClienteService;
  clienteCentral360Service: ClienteCentral360Service;
  clienteLocalService: ClienteLocalService;
  obraService: ObraService;
  tabelaPrecoService: TabelaPrecoService;
  condicaoPagamentoService: CondicaoPagamentoService;
  comercialSimulacaoVendaService: ComercialSimulacaoVendaService;
  orcamentoService: OrcamentoService;
  pedidoService: PedidoService;
  expedicaoService: ExpedicaoService;
  /** reserved = default fail-closed; ledger = expedicao_estoque_saldos fonte oficial (037). */
  expedicaoPedidoEstoqueSideEffects?: 'reserved' | 'ledger';
};

function ctxFromReq(req: Request) {
  return {
    requestId: req.requestId,
    groupId: req.groupId as string,
    empresaId: req.empresaId,
    actorId: req.actorId,
    actorEmail: req.actorEmail,
    scopeType: req.scopeType,
    ipAddress: req.ip,
  };
}

function mountCrud(router: Router, basePath: string, service: CrudLike) {
  router.get(basePath, requireTenantScope, async (req, res, next) => {
    try {
      const ativoParam = req.query.ativo;
      const ativo = ativoParam == null
        ? undefined
        : ['1', 'true', 'yes'].includes(String(ativoParam).toLowerCase());
      const search = req.query.search ? String(req.query.search) : undefined;
      const limit = req.query.limit ? Number(req.query.limit) : undefined;
      const rows = await service.list(ctxFromReq(req), { ativo, search, limit });
      res.json({ data: rows });
    } catch (error) {
      next(error);
    }
  });

  router.get(`${basePath}/:id`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.get(ctxFromReq(req), req.params.id);
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.post(basePath, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.create(ctxFromReq(req), req.body);
      res.status(201).json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.patch(`${basePath}/:id`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.update(ctxFromReq(req), req.params.id, req.body);
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.delete(`${basePath}/:id`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.softDelete(ctxFromReq(req), req.params.id);
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });
}

function mountProdutoRoutes(router: Router, service: ProdutoService) {
  router.get('/api/v1/produtos/outbox', requireTenantScope, async (req, res, next) => {
    try {
      const data = await service.listPublicationEvents(ctxFromReq(req), {
        status: req.query.status != null ? String(req.query.status) : undefined,
        produtoId: req.query.produtoId != null ? String(req.query.produtoId) : undefined,
        limit: req.query.limit != null ? Number(req.query.limit) : undefined,
        offset: req.query.offset != null ? Number(req.query.offset) : undefined,
      });
      res.setHeader('Cache-Control', 'no-store');
      res.json({ data });
    } catch (error) { next(error); }
  });

  router.get('/api/v1/produtos/outbox/metrics', requireTenantScope, async (req, res, next) => {
    try {
      const data = await service.getOutboxMetrics(ctxFromReq(req), {
        produtoId: req.query.produtoId != null ? String(req.query.produtoId) : undefined,
      });
      res.setHeader('Cache-Control', 'no-store');
      res.json({ data });
    } catch (error) { next(error); }
  });

  router.post('/api/v1/produtos/outbox/claim', requireTenantScope, async (req, res, next) => {
    try {
      const data = await service.claimPublicationEvents(ctxFromReq(req), {
        limit: req.body?.limit != null ? Number(req.body.limit) : undefined,
        leaseMs: req.body?.leaseMs != null ? Number(req.body.leaseMs) : undefined,
      });
      res.json({ data });
    } catch (error) { next(error); }
  });

  router.post('/api/v1/produtos/outbox/process', requireTenantScope, async (req, res, next) => {
    try {
      const data = await service.processOutboxBatch(ctxFromReq(req), {
        limit: req.body?.limit != null ? Number(req.body.limit) : undefined,
        leaseMs: req.body?.leaseMs != null ? Number(req.body.leaseMs) : undefined,
      });
      res.json({ data });
    } catch (error) { next(error); }
  });

  router.post('/api/v1/produtos/outbox/:eventId/confirm', requireTenantScope, async (req, res, next) => {
    try {
      const data = await service.confirmPublicationEvent(
        ctxFromReq(req), req.params.eventId, String(req.body?.leaseToken || ''),
      );
      res.json({ data });
    } catch (error) { next(error); }
  });

  router.post('/api/v1/produtos/outbox/:eventId/fail', requireTenantScope, async (req, res, next) => {
    try {
      const data = await service.failPublicationEvent(
        ctxFromReq(req), req.params.eventId, String(req.body?.leaseToken || ''),
        String(req.body?.errorMessage || 'delivery_failed'),
      );
      res.json({ data });
    } catch (error) { next(error); }
  });

  router.post('/api/v1/produtos/outbox/:eventId/reprocess', requireTenantScope, async (req, res, next) => {
    try {
      const data = await service.reprocessPublicationEvent(
        ctxFromReq(req),
        req.params.eventId,
        req.body?.reason != null ? String(req.body.reason) : undefined,
      );
      res.json({ data });
    } catch (error) { next(error); }
  });

  router.post('/api/v1/produtos/outbox/:eventId/discard', requireTenantScope, async (req, res, next) => {
    try {
      const data = await service.discardPublicationEvent(
        ctxFromReq(req),
        req.params.eventId,
        req.body?.reason != null ? String(req.body.reason) : undefined,
      );
      res.json({ data });
    } catch (error) { next(error); }
  });

  router.get('/api/v1/produtos', requireTenantScope, async (req, res, next) => {
    try {
      const ativoParam = req.query.ativo;
      const ativo = ativoParam == null
        ? undefined
        : ['1', 'true', 'yes'].includes(String(ativoParam).toLowerCase());
      const page = await service.list(ctxFromReq(req), {
        ativo,
        search: req.query.search ? String(req.query.search) : undefined,
        codigo: req.query.codigo ? String(req.query.codigo) : undefined,
        codigoBarras: req.query.codigo_barras ? String(req.query.codigo_barras) : undefined,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
        offset: req.query.offset ? Number(req.query.offset) : undefined,
      });
      res.json(page);
    } catch (error) {
      next(error);
    }
  });

  router.get('/api/v1/produtos/:id/variantes', requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.listVariants(ctxFromReq(req), req.params.id) }); }
    catch (error) { next(error); }
  });

  router.post('/api/v1/produtos/:id/variantes', requireTenantScope, async (req, res, next) => {
    try { res.status(201).json({ data: await service.createVariant(ctxFromReq(req), req.params.id, req.body) }); }
    catch (error) { next(error); }
  });

  router.patch('/api/v1/produtos/:id/variantes/:variantId', requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.updateVariant(ctxFromReq(req), req.params.id, req.params.variantId, req.body) }); }
    catch (error) { next(error); }
  });

  router.delete('/api/v1/produtos/:id/variantes/:variantId', requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.deactivateVariant(ctxFromReq(req), req.params.id, req.params.variantId) }); }
    catch (error) { next(error); }
  });

  router.get('/api/v1/produtos/:id/equivalentes', requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.listEquivalents(ctxFromReq(req), req.params.id) }); }
    catch (error) { next(error); }
  });

  router.post('/api/v1/produtos/:id/equivalentes', requireTenantScope, async (req, res, next) => {
    try { res.status(201).json({ data: await service.createEquivalent(ctxFromReq(req), req.params.id, req.body) }); }
    catch (error) { next(error); }
  });

  router.patch('/api/v1/produtos/:id/equivalentes/:equivalentId', requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.updateEquivalent(ctxFromReq(req), req.params.id, req.params.equivalentId, req.body) }); }
    catch (error) { next(error); }
  });

  router.delete('/api/v1/produtos/:id/equivalentes/:equivalentId', requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.deactivateEquivalent(ctxFromReq(req), req.params.id, req.params.equivalentId) }); }
    catch (error) { next(error); }
  });

  router.get('/api/v1/produtos/:id/canais', requireTenantScope, async (req, res, next) => {
    try {
      res.setHeader('Cache-Control', 'no-store');
      res.json({ data: await service.listCanais(ctxFromReq(req), req.params.id) });
    } catch (error) { next(error); }
  });

  router.post('/api/v1/produtos/:id/canais', requireTenantScope, async (req, res, next) => {
    try { res.status(201).json({ data: await service.createCanal(ctxFromReq(req), req.params.id, req.body) }); }
    catch (error) { next(error); }
  });

  router.patch('/api/v1/produtos/:id/canais/:canalId', requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.updateCanal(ctxFromReq(req), req.params.id, req.params.canalId, req.body) }); }
    catch (error) { next(error); }
  });

  router.delete('/api/v1/produtos/:id/canais/:canalId', requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.deactivateCanal(ctxFromReq(req), req.params.id, req.params.canalId) }); }
    catch (error) { next(error); }
  });

  router.get('/api/v1/produtos/:id/midias', requireTenantScope, async (req, res, next) => {
    try {
      const page = z.object({ limit: z.coerce.number().int().min(1).max(200), offset: z.coerce.number().int().min(0).max(1000000) })
        .safeParse({ limit: req.query.limit ?? 50, offset: req.query.offset ?? 0 });
      if (!page.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid media pagination');
      const rows = await service.listMidias(ctxFromReq(req), req.params.id, page.data);
      res.setHeader('Cache-Control', 'no-store');
      res.json({ data: rows.map((row) => ({
        id: row.id,
        categoria: row.categoria,
        nome_arquivo: row.nome_arquivo,
        mime_type: row.mime_type,
        tamanho_bytes: row.tamanho_bytes,
        versao: row.versao,
        status: row.status,
        principal: row.principal,
        scan_verdict: row.scan_sha256 === row.sha256 && ['CLEAN', 'INFECTED'].includes(row.scan_verdict ?? '') ? row.scan_verdict : null,
      })), meta: page.data });
    } catch (error) { next(error); }
  });

  router.post('/api/v1/produtos/:id/midias/reservas', requireTenantScope, async (req, res, next) => {
    try {
      const result = await service.reserveMidia(ctxFromReq(req), req.params.id, req.body);
      res.setHeader('Cache-Control', 'no-store');
      res.status(201).json({ data: result });
    } catch (error) { next(error); }
  });

  router.post('/api/v1/produtos/:id/midias/:mediaId/confirmar', requireTenantScope, async (req, res, next) => {
    try {
      const parsed = z.object({ attemptId: z.string().uuid() }).strict().safeParse(req.body);
      if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid media confirmation payload');
      const result = await service.confirmMidia(
        ctxFromReq(req), req.params.id, req.params.mediaId, parsed.data.attemptId,
      );
      res.setHeader('Cache-Control', 'no-store');
      res.json({ data: { id: result.id, status: result.status, categoria: result.categoria, versao: result.versao } });
    } catch (error) { next(error); }
  });
  router.post('/api/v1/produtos/:id/midias/reservas/:mediaId/rejeitar', requireTenantScope, async (req, res, next) => {
    try {
      if (!z.object({}).strict().safeParse(req.body ?? {}).success) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Invalid media rejection payload');
      }
      const result = await service.rejectExpiredMidia(ctxFromReq(req), req.params.id, req.params.mediaId);
      res.setHeader('Cache-Control', 'no-store');
      res.json({ data: { id: result.mediaId, status: result.status } });
    } catch (error) { next(error); }
  });


  router.post('/api/v1/produtos/:id/midias/:mediaId/verificar', requireTenantScope, async (req, res, next) => {
    try {
      if (!z.object({}).strict().safeParse(req.body ?? {}).success) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Invalid media scan payload');
      }
      const result = await service.scanMidia(ctxFromReq(req), req.params.id, req.params.mediaId);
      res.setHeader('Cache-Control', 'no-store');
      res.json({ data: result });
    } catch (error) { next(error); }
  });

  router.get('/api/v1/produtos/:id', requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.get(ctxFromReq(req), req.params.id);
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.post('/api/v1/produtos', requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.create(ctxFromReq(req), req.body);
      res.status(201).json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/api/v1/produtos/:id', requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.update(ctxFromReq(req), req.params.id, req.body);
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/api/v1/produtos/:id/workflow', requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.changeWorkflowStatus(ctxFromReq(req), req.params.id, req.body?.status);
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/api/v1/produtos/:id', requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.softDelete(ctxFromReq(req), req.params.id);
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });
}

function parseAtivoQuery(ativoParam: unknown): boolean | undefined {
  if (ativoParam == null) return undefined;
  return ['1', 'true', 'yes'].includes(String(ativoParam).toLowerCase());
}

function mountClienteRoutes(
  router: Router,
  service: ClienteService,
  central360: ClienteCentral360Service,
) {
  const relationshipPath = '/api/v1/clientes/:clienteId/empresas';

  router.get('/api/v1/clientes/:id/central-360', requireTenantScope, async (req, res, next) => {
    try {
      const parsePage = (value: unknown) => (value == null ? undefined : Number(value));
      const data = await central360.get(ctxFromReq(req), req.params.id, {
        orcamentosLimit: parsePage(req.query.orcamentos_limit),
        orcamentosOffset: parsePage(req.query.orcamentos_offset),
        pedidosLimit: parsePage(req.query.pedidos_limit),
        pedidosOffset: parsePage(req.query.pedidos_offset),
        empresasLimit: parsePage(req.query.empresas_limit),
        empresasOffset: parsePage(req.query.empresas_offset),
        locaisLimit: parsePage(req.query.locais_limit),
        locaisOffset: parsePage(req.query.locais_offset),
        obrasLimit: parsePage(req.query.obras_limit),
        obrasOffset: parsePage(req.query.obras_offset),
      });
      res.setHeader('Cache-Control', 'no-store');
      res.json({ data });
    } catch (error) {
      next(error);
    }
  });

  router.get(relationshipPath, requireTenantScope, async (req, res, next) => {
    try {
      const orderByRaw = req.query.order_by ? String(req.query.order_by) : undefined;
      const orderBy = ['empresa', 'situacao', 'created_at'].includes(orderByRaw ?? '')
        ? orderByRaw as 'empresa' | 'situacao' | 'created_at'
        : undefined;
      const orderDirRaw = req.query.order_dir ? String(req.query.order_dir).toLowerCase() : undefined;
      const orderDir = orderDirRaw === 'asc' || orderDirRaw === 'desc' ? orderDirRaw : undefined;
      const page = await service.listEmpresaLinks(ctxFromReq(req), req.params.clienteId, {
        ativo: parseAtivoQuery(req.query.ativo),
        bloqueado: req.query.bloqueado == null
          ? undefined
          : parseAtivoQuery(req.query.bloqueado),
        situacaoComercial: req.query.situacao ? String(req.query.situacao) : undefined,
        empresaId: req.query.empresa_id ? String(req.query.empresa_id) : undefined,
        search: req.query.search ? String(req.query.search) : undefined,
        orderBy,
        orderDir,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
        offset: req.query.offset ? Number(req.query.offset) : undefined,
      });
      res.json(page);
    } catch (error) {
      next(error);
    }
  });

  router.get(`${relationshipPath}/:empresaId`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.getEmpresaLink(
        ctxFromReq(req), req.params.clienteId, req.params.empresaId,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.post(`${relationshipPath}/:empresaId`, requireTenantScope, async (req, res, next) => {
    try {
      const result = await service.createEmpresaLink(
        ctxFromReq(req), req.params.clienteId, req.params.empresaId, req.body,
      );
      res.status(result.created ? 201 : 200).json({ data: result.row });
    } catch (error) {
      next(error);
    }
  });

  router.patch(`${relationshipPath}/:empresaId`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.updateEmpresaLink(
        ctxFromReq(req), req.params.clienteId, req.params.empresaId, req.body,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.post(`${relationshipPath}/:empresaId/block`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.blockEmpresaLink(
        ctxFromReq(req), req.params.clienteId, req.params.empresaId, req.body,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.post(`${relationshipPath}/:empresaId/unblock`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.unblockEmpresaLink(
        ctxFromReq(req), req.params.clienteId, req.params.empresaId,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.delete(`${relationshipPath}/:empresaId`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.softDeleteEmpresaLink(
        ctxFromReq(req), req.params.clienteId, req.params.empresaId,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.post(`${relationshipPath}/:empresaId/restore`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.restoreEmpresaLink(
        ctxFromReq(req), req.params.clienteId, req.params.empresaId,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  // Flat list-for-scope (Onda 3): vínculos da Empresa do contexto — seleção Comercial.
  router.get('/api/v1/cliente-empresas', requireTenantScope, async (req, res, next) => {
    try {
      const orderByRaw = req.query.order_by ? String(req.query.order_by) : undefined;
      const orderBy = ['empresa', 'situacao', 'created_at'].includes(orderByRaw ?? '')
        ? orderByRaw as 'empresa' | 'situacao' | 'created_at'
        : undefined;
      const orderDirRaw = req.query.order_dir ? String(req.query.order_dir).toLowerCase() : undefined;
      const orderDir = orderDirRaw === 'asc' || orderDirRaw === 'desc' ? orderDirRaw : undefined;
      const page = await service.listEmpresaLinksForScope(ctxFromReq(req), {
        ativo: parseAtivoQuery(req.query.ativo),
        bloqueado: req.query.bloqueado == null ? undefined : parseAtivoQuery(req.query.bloqueado),
        habilitadoOperacao: req.query.habilitado_operacao == null
          ? undefined
          : parseAtivoQuery(req.query.habilitado_operacao),
        situacaoComercial: req.query.situacao ? String(req.query.situacao) : undefined,
        search: req.query.search ? String(req.query.search) : undefined,
        orderBy,
        orderDir,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
        offset: req.query.offset ? Number(req.query.offset) : undefined,
      });
      res.json(page);
    } catch (error) {
      next(error);
    }
  });

  router.get('/api/v1/cliente-empresas/:id', requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.getEmpresaLinkById(ctxFromReq(req), req.params.id);
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.get('/api/v1/clientes', requireTenantScope, async (req, res, next) => {
    try {
      const orderByRaw = req.query.order_by ? String(req.query.order_by) : undefined;
      const orderBy = orderByRaw === 'nome' || orderByRaw === 'codigo' ? orderByRaw : undefined;
      const orderDirRaw = req.query.order_dir ? String(req.query.order_dir).toLowerCase() : undefined;
      const orderDir = orderDirRaw === 'desc' || orderDirRaw === 'asc' ? orderDirRaw : undefined;
      const page = await service.list(ctxFromReq(req), {
        ativo: parseAtivoQuery(req.query.ativo),
        search: req.query.search ? String(req.query.search) : undefined,
        codigo: req.query.codigo ? String(req.query.codigo) : undefined,
        documento: req.query.documento ? String(req.query.documento) : undefined,
        orderBy,
        orderDir,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
        offset: req.query.offset ? Number(req.query.offset) : undefined,
      });
      res.json(page);
    } catch (error) {
      next(error);
    }
  });

  router.get('/api/v1/clientes/sugestao-vinculo', requireTenantScope, async (req, res, next) => {
    try {
      const data = await service.sugerirVinculo(ctxFromReq(req), { documento: req.query.documento });
      res.set('cache-control', 'no-store');
      res.json({ data });
    } catch (error) {
      next(error);
    }
  });

  router.get('/api/v1/clientes/:id', requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.get(ctxFromReq(req), req.params.id);
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.post('/api/v1/clientes', requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.create(ctxFromReq(req), req.body);
      res.status(201).json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/api/v1/clientes/:id', requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.update(ctxFromReq(req), req.params.id, req.body);
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/api/v1/clientes/:id', requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.softDelete(ctxFromReq(req), req.params.id);
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.post('/api/v1/clientes/:id/restore', requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.restore(ctxFromReq(req), req.params.id);
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });
}

function mountClienteLocalRoutes(router: Router, service: ClienteLocalService) {
  const basePath = '/api/v1/clientes/:clienteId/locais';

  router.get(basePath, requireTenantScope, async (req, res, next) => {
    try {
      const orderByRaw = req.query.order_by ? String(req.query.order_by) : undefined;
      const orderBy = ['nome', 'cidade', 'created_at'].includes(orderByRaw ?? '')
        ? orderByRaw as 'nome' | 'cidade' | 'created_at'
        : undefined;
      const orderDirRaw = req.query.order_dir ? String(req.query.order_dir).toLowerCase() : undefined;
      const orderDir = orderDirRaw === 'asc' || orderDirRaw === 'desc' ? orderDirRaw : undefined;
      const page = await service.list(ctxFromReq(req), req.params.clienteId, {
        ativo: parseAtivoQuery(req.query.ativo),
        finalidade: req.query.finalidade ? String(req.query.finalidade) : undefined,
        principal: req.query.principal == null
          ? undefined
          : parseAtivoQuery(req.query.principal),
        cidade: req.query.cidade ? String(req.query.cidade) : undefined,
        uf: req.query.uf ? String(req.query.uf) : undefined,
        search: req.query.search ? String(req.query.search) : undefined,
        orderBy,
        orderDir,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
        offset: req.query.offset ? Number(req.query.offset) : undefined,
      });
      res.json(page);
    } catch (error) {
      next(error);
    }
  });

  router.post(basePath, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.create(ctxFromReq(req), req.params.clienteId, req.body);
      res.status(201).json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.get(`${basePath}/:localId`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.get(
        ctxFromReq(req), req.params.clienteId, req.params.localId,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.patch(`${basePath}/:localId`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.update(
        ctxFromReq(req), req.params.clienteId, req.params.localId, req.body,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.put(`${basePath}/:localId/finalidades`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.setFinalidades(
        ctxFromReq(req), req.params.clienteId, req.params.localId, req.body,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.delete(`${basePath}/:localId`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.softDelete(
        ctxFromReq(req), req.params.clienteId, req.params.localId,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.post(`${basePath}/:localId/restore`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.restore(
        ctxFromReq(req), req.params.clienteId, req.params.localId,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });
}

function mountObraRoutes(router: Router, service: ObraService) {
  const basePath = '/api/v1/clientes/:clienteId/obras';

  router.get(basePath, requireTenantScope, async (req, res, next) => {
    try {
      const orderByRaw = req.query.order_by ? String(req.query.order_by) : undefined;
      const orderBy = ['nome', 'codigo', 'created_at'].includes(orderByRaw ?? '')
        ? orderByRaw as 'nome' | 'codigo' | 'created_at'
        : undefined;
      const orderDirRaw = req.query.order_dir ? String(req.query.order_dir).toLowerCase() : undefined;
      const orderDir = orderDirRaw === 'asc' || orderDirRaw === 'desc' ? orderDirRaw : undefined;
      const page = await service.list(ctxFromReq(req), req.params.clienteId, {
        ativo: parseAtivoQuery(req.query.ativo),
        status: req.query.status ? String(req.query.status) : undefined,
        operacional: req.query.operacional == null
          ? undefined
          : parseAtivoQuery(req.query.operacional),
        search: req.query.search ? String(req.query.search) : undefined,
        cidade: req.query.cidade ? String(req.query.cidade) : undefined,
        uf: req.query.uf ? String(req.query.uf) : undefined,
        orderBy,
        orderDir,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
        offset: req.query.offset ? Number(req.query.offset) : undefined,
      });
      res.json(page);
    } catch (error) {
      next(error);
    }
  });

  router.post(basePath, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.create(ctxFromReq(req), req.params.clienteId, req.body);
      res.status(201).json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.get(`${basePath}/:obraId`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.get(ctxFromReq(req), req.params.clienteId, req.params.obraId);
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.patch(`${basePath}/:obraId`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.update(
        ctxFromReq(req), req.params.clienteId, req.params.obraId, req.body,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.delete(`${basePath}/:obraId`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.softDelete(
        ctxFromReq(req), req.params.clienteId, req.params.obraId,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.post(`${basePath}/:obraId/restore`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.restore(
        ctxFromReq(req), req.params.clienteId, req.params.obraId,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.get(`${basePath}/:obraId/empresas`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.get(ctxFromReq(req), req.params.clienteId, req.params.obraId);
      res.json({ data: row.empresas });
    } catch (error) {
      next(error);
    }
  });

  router.get(`${basePath}/:obraId/locais`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.get(ctxFromReq(req), req.params.clienteId, req.params.obraId);
      res.json({ data: row.locais });
    } catch (error) {
      next(error);
    }
  });

  router.post(`${basePath}/:obraId/empresas/:empresaId`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.linkEmpresa(
        ctxFromReq(req), req.params.clienteId, req.params.obraId, req.params.empresaId,
      );
      res.status(201).json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.delete(`${basePath}/:obraId/empresas/:empresaId`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.unlinkEmpresa(
        ctxFromReq(req), req.params.clienteId, req.params.obraId, req.params.empresaId,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.post(`${basePath}/:obraId/empresas/:empresaId/restore`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.restoreEmpresa(
        ctxFromReq(req), req.params.clienteId, req.params.obraId, req.params.empresaId,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.post(`${basePath}/:obraId/locais`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.linkLocal(
        ctxFromReq(req), req.params.clienteId, req.params.obraId, req.body,
      );
      res.status(201).json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.delete(`${basePath}/:obraId/locais/:localId`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.unlinkLocal(
        ctxFromReq(req), req.params.clienteId, req.params.obraId, req.params.localId,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.post(`${basePath}/:obraId/locais/:localId/restore`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.restoreLocal(
        ctxFromReq(req), req.params.clienteId, req.params.obraId, req.params.localId,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.post(`${basePath}/:obraId/locais/:localId/principal`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.setPrincipal(
        ctxFromReq(req), req.params.clienteId, req.params.obraId, req.params.localId,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });
}

function mountTabelaPrecoRoutes(router: Router, service: TabelaPrecoService) {
  const basePath = '/api/v1/tabelas-preco';

  router.get(`${basePath}/preco-cliente`, requireTenantScope, async (req, res, next) => {
    try {
      const allowed = new Set(['clienteEmpresaId', 'produtoId', 'unidadeMedidaId', 'businessDate']);
      if (Object.keys(req.query).some((key) => !allowed.has(key))) {
        throw new AppError(422, 'VALIDATION_ERROR', 'Unexpected price query field');
      }
      const price = await service.resolveClientPrice(ctxFromReq(req), {
        clienteEmpresaId: req.query.clienteEmpresaId,
        produtoId: req.query.produtoId,
        unidadeMedidaId: req.query.unidadeMedidaId,
        businessDate: req.query.businessDate,
      });
      res.json({ data: price });
    } catch (error) {
      next(error);
    }
  });

  router.get(basePath, requireTenantScope, async (req, res, next) => {
    try {
      const orderByRaw = req.query.order_by ? String(req.query.order_by) : undefined;
      const orderBy = ['nome', 'codigo', 'created_at'].includes(orderByRaw ?? '')
        ? orderByRaw as 'nome' | 'codigo' | 'created_at'
        : undefined;
      const orderDirRaw = req.query.order_dir ? String(req.query.order_dir).toLowerCase() : undefined;
      const orderDir = orderDirRaw === 'asc' || orderDirRaw === 'desc' ? orderDirRaw : undefined;
      const page = await service.list(ctxFromReq(req), {
        ativo: parseAtivoQuery(req.query.ativo),
        vigente: parseAtivoQuery(req.query.vigente),
        ehPadrao: parseAtivoQuery(req.query.eh_padrao),
        search: req.query.search ? String(req.query.search) : undefined,
        orderBy,
        orderDir,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
        offset: req.query.offset ? Number(req.query.offset) : undefined,
      });
      res.json(page);
    } catch (error) {
      next(error);
    }
  });

  router.post(basePath, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.create(ctxFromReq(req), req.body);
      res.status(201).json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.get(`${basePath}/:tabelaId`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.get(ctxFromReq(req), req.params.tabelaId);
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.patch(`${basePath}/:tabelaId`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.update(ctxFromReq(req), req.params.tabelaId, req.body);
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.delete(`${basePath}/:tabelaId`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.softDelete(ctxFromReq(req), req.params.tabelaId);
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.post(`${basePath}/:tabelaId/restore`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.restore(ctxFromReq(req), req.params.tabelaId);
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.get(`${basePath}/:tabelaId/empresas`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.get(ctxFromReq(req), req.params.tabelaId);
      res.json({ data: row.empresas });
    } catch (error) {
      next(error);
    }
  });

  router.post(`${basePath}/:tabelaId/empresas/:empresaId`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.linkEmpresa(
        ctxFromReq(req), req.params.tabelaId, req.params.empresaId,
      );
      res.status(201).json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.delete(`${basePath}/:tabelaId/empresas/:empresaId`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.unlinkEmpresa(
        ctxFromReq(req), req.params.tabelaId, req.params.empresaId,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.post(`${basePath}/:tabelaId/empresas/:empresaId/restore`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.restoreEmpresa(
        ctxFromReq(req), req.params.tabelaId, req.params.empresaId,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.post(`${basePath}/:tabelaId/empresas/:empresaId/padrao`, requireTenantScope, async (req, res, next) => {
    try {
      const ctx = ctxFromReq(req);
      if (ctx.empresaId && ctx.empresaId !== req.params.empresaId) {
        res.status(403).json({ error: { code: 'PERMISSION_DENIED', message: 'Permission denied' } });
        return;
      }
      const row = await service.setPadrao(
        { ...ctx, empresaId: req.params.empresaId },
        req.params.tabelaId,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.get(`${basePath}/:tabelaId/itens`, requireTenantScope, async (req, res, next) => {
    try {
      const page = await service.listItens(ctxFromReq(req), req.params.tabelaId, {
        ativo: parseAtivoQuery(req.query.ativo),
        limit: req.query.limit ? Number(req.query.limit) : undefined,
        offset: req.query.offset ? Number(req.query.offset) : undefined,
      });
      res.json(page);
    } catch (error) {
      next(error);
    }
  });

  router.post(`${basePath}/:tabelaId/itens`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.createItem(ctxFromReq(req), req.params.tabelaId, req.body);
      res.status(201).json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.patch(`${basePath}/:tabelaId/itens/:itemId`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.updateItem(
        ctxFromReq(req), req.params.tabelaId, req.params.itemId, req.body,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.delete(`${basePath}/:tabelaId/itens/:itemId`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.softDeleteItem(
        ctxFromReq(req), req.params.tabelaId, req.params.itemId,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });

  router.post(`${basePath}/:tabelaId/itens/:itemId/restore`, requireTenantScope, async (req, res, next) => {
    try {
      const row = await service.restoreItem(
        ctxFromReq(req), req.params.tabelaId, req.params.itemId,
      );
      res.json({ data: row });
    } catch (error) {
      next(error);
    }
  });
}

function mountCondicaoPagamentoRoutes(router: Router, service: CondicaoPagamentoService) {
  const base = '/api/v1/condicoes-pagamento';
  router.get(`${base}/resolve`, requireTenantScope, async (req, res, next) => {
    try {
      const clienteEmpresaId = typeof req.query.clienteEmpresaId === 'string' ? req.query.clienteEmpresaId : '';
      res.json({ data: await service.resolveForClienteEmpresaHttp(ctxFromReq(req), clienteEmpresaId) });
    } catch (e) { next(e); }
  });
  router.get(base, requireTenantScope, async (req,res,next)=>{try { res.json(await service.list(ctxFromReq(req),{ativo:parseAtivoQuery(req.query.ativo),ehPadrao:parseAtivoQuery(req.query.eh_padrao),search:req.query.search?String(req.query.search):undefined,limit:req.query.limit?Number(req.query.limit):undefined,offset:req.query.offset?Number(req.query.offset):undefined})); } catch(e){next(e);} });
  router.post(base, requireTenantScope, async (req,res,next)=>{try{res.status(201).json({data:await service.create(ctxFromReq(req),req.body)});}catch(e){next(e);}});
  router.get(`${base}/:id`, requireTenantScope, async(req,res,next)=>{try{res.json({data:await service.get(ctxFromReq(req),req.params.id)});}catch(e){next(e);}});
  router.patch(`${base}/:id`, requireTenantScope, async(req,res,next)=>{try{res.json({data:await service.update(ctxFromReq(req),req.params.id,req.body)});}catch(e){next(e);}});
  router.delete(`${base}/:id`, requireTenantScope, async(req,res,next)=>{try{res.json({data:await service.softDelete(ctxFromReq(req),req.params.id)});}catch(e){next(e);}});
  router.post(`${base}/:id/restore`, requireTenantScope, async(req,res,next)=>{try{res.json({data:await service.restore(ctxFromReq(req),req.params.id)});}catch(e){next(e);}});
  router.put(`${base}/:id/parcelas`, requireTenantScope, async(req,res,next)=>{try{res.json({data:await service.replaceParcelas(ctxFromReq(req),req.params.id,req.body)});}catch(e){next(e);}});
  router.post(`${base}/:id/empresas/:empresaId`, requireTenantScope, async(req,res,next)=>{try{res.status(201).json({data:await service.linkEmpresa(ctxFromReq(req),req.params.id,req.params.empresaId)});}catch(e){next(e);}});
  router.delete(`${base}/:id/empresas/:empresaId`, requireTenantScope, async(req,res,next)=>{try{res.json({data:await service.unlinkEmpresa(ctxFromReq(req),req.params.id,req.params.empresaId)});}catch(e){next(e);}});
  router.post(`${base}/:id/empresas/:empresaId/restore`, requireTenantScope, async(req,res,next)=>{try{res.json({data:await service.restoreEmpresa(ctxFromReq(req),req.params.id,req.params.empresaId)});}catch(e){next(e);}});
  router.post(`${base}/:id/padrao`, requireTenantScope, async(req,res,next)=>{try{res.json({data:await service.setPadrao(ctxFromReq(req),req.params.id)});}catch(e){next(e);}});
}

function mountComercialSimulacaoRoutes(router: Router, service: ComercialSimulacaoVendaService) {
  router.post('/api/v1/comercial/simular-venda', requireTenantScope, async (req, res, next) => {
    try {
      res.json({ data: await service.simular(ctxFromReq(req), req.body) });
    } catch (error) {
      next(error);
    }
  });
}

function mountOrcamentoRoutes(router: Router, service: OrcamentoService) {
  const base = '/api/v1/orcamentos';
  router.get(base, requireTenantScope, async (req, res, next) => {
    try {
      res.json(await service.list(ctxFromReq(req), {
        limit: req.query.limit === undefined ? undefined : Number(req.query.limit),
        offset: req.query.offset === undefined ? undefined : Number(req.query.offset),
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        status: typeof req.query.status === 'string' ? req.query.status : undefined,
        clienteEmpresaId: typeof req.query.clienteEmpresaId === 'string' ? req.query.clienteEmpresaId : undefined,
        validadeDe: typeof req.query.validadeDe === 'string' ? req.query.validadeDe : undefined,
        validadeAte: typeof req.query.validadeAte === 'string' ? req.query.validadeAte : undefined,
        origem: typeof req.query.origem === 'string' ? req.query.origem : undefined,
      }));
    } catch (error) { next(error); }
  });
  router.post(base, requireTenantScope, async (req, res, next) => {
    try { res.status(201).json({ data: await service.create(ctxFromReq(req), req.body) }); }
    catch (error) { next(error); }
  });
  router.get(`${base}/:id`, requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.get(ctxFromReq(req), req.params.id) }); }
    catch (error) { next(error); }
  });
  router.patch(`${base}/:id`, requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.update(ctxFromReq(req), req.params.id, req.body) }); }
    catch (error) { next(error); }
  });
  router.post(`${base}/:id/cancelar`, requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.cancel(ctxFromReq(req), req.params.id) }); }
    catch (error) { next(error); }
  });
  router.get(`${base}/:id/versoes`, requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.listVersions(ctxFromReq(req), req.params.id) }); }
    catch (error) { next(error); }
  });
  router.post(`${base}/:id/versoes`, requireTenantScope, async (req, res, next) => {
    try { res.status(201).json({ data: await service.createVersion(ctxFromReq(req), req.params.id, req.body) }); }
    catch (error) { next(error); }
  });
}

function mountPedidoRoutes(router: Router, service: PedidoService) {
  const base = '/api/v1/pedidos';
  router.get(base, requireTenantScope, async (req, res, next) => {
    try {
      res.json(await service.list(ctxFromReq(req), {
        limit: req.query.limit === undefined ? undefined : Number(req.query.limit),
        offset: req.query.offset === undefined ? undefined : Number(req.query.offset),
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        status: typeof req.query.status === 'string' ? req.query.status : undefined,
        clienteEmpresaId: typeof req.query.clienteEmpresaId === 'string' ? req.query.clienteEmpresaId : undefined,
        tipoOperacao: typeof req.query.tipoOperacao === 'string' ? req.query.tipoOperacao : undefined,
        origem: typeof req.query.origem === 'string' ? req.query.origem : undefined,
        tipoComercial: typeof req.query.tipoComercial === 'string' ? req.query.tipoComercial : undefined,
      }));
    } catch (error) { next(error); }
  });
  router.post(base, requireTenantScope, async (req, res, next) => {
    try { res.status(201).json({ data: await service.create(ctxFromReq(req), req.body) }); }
    catch (error) { next(error); }
  });
  router.get(`${base}/:id`, requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.get(ctxFromReq(req), req.params.id) }); }
    catch (error) { next(error); }
  });
  router.patch(`${base}/:id`, requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.update(ctxFromReq(req), req.params.id, req.body) }); }
    catch (error) { next(error); }
  });
  router.get(`${base}/:id/historico`, requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.history(ctxFromReq(req), req.params.id) }); }
    catch (error) { next(error); }
  });
  router.post(`${base}/:id/status`, requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.transition(ctxFromReq(req), req.params.id, req.body?.status, req.body?.motivo) }); }
    catch (error) { next(error); }
  });
  router.post(`${base}/:id/cancelar`, requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.cancel(ctxFromReq(req), req.params.id, req.body?.motivo) }); }
    catch (error) { next(error); }
  });
  router.post('/api/v1/orcamentos/:id/converter-pedido', requireTenantScope, async (req, res, next) => {
    try { res.status(201).json({ data: await service.convert(ctxFromReq(req), req.params.id, req.body) }); }
    catch (error) { next(error); }
  });
}

function mountExpedicaoRoutes(router: Router, service: ExpedicaoService) {
  const entregas = '/api/v1/entregas';
  const romaneios = '/api/v1/romaneios';

  router.get(entregas, requireTenantScope, async (req, res, next) => {
    try {
      res.json(await service.listEntregas(ctxFromReq(req), {
        limit: req.query.limit === undefined ? undefined : Number(req.query.limit),
        offset: req.query.offset === undefined ? undefined : Number(req.query.offset),
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        status: typeof req.query.status === 'string' ? req.query.status : undefined,
        pedidoId: typeof req.query.pedidoId === 'string' ? req.query.pedidoId : undefined,
        cidade: typeof req.query.cidade === 'string' ? req.query.cidade : undefined,
        clienteId: typeof req.query.clienteId === 'string' ? req.query.clienteId : undefined,
      }));
    } catch (error) { next(error); }
  });
  router.post(entregas, requireTenantScope, async (req, res, next) => {
    try { res.status(201).json({ data: await service.createEntrega(ctxFromReq(req), req.body) }); }
    catch (error) { next(error); }
  });
  router.get(`${entregas}/:id`, requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.getEntrega(ctxFromReq(req), req.params.id) }); }
    catch (error) { next(error); }
  });
  router.patch(`${entregas}/:id`, requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.applyEntregaPatch(ctxFromReq(req), req.params.id, req.body) }); }
    catch (error) { next(error); }
  });
  router.get(`${entregas}/:id/historico`, requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.historyEntrega(ctxFromReq(req), req.params.id) }); }
    catch (error) { next(error); }
  });
  router.post(`${entregas}/:id/separacao`, requireTenantScope, async (req, res, next) => {
    try { res.status(201).json({ data: await service.concluirSeparacao(ctxFromReq(req), req.params.id, req.body) }); }
    catch (error) { next(error); }
  });
  router.post(`${entregas}/:id/registrar`, requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.registrarFinal(ctxFromReq(req), req.params.id, req.body) }); }
    catch (error) { next(error); }
  });
  router.post(`${entregas}/:id/devolucao`, requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.devolucao(ctxFromReq(req), req.params.id, req.body) }); }
    catch (error) { next(error); }
  });

  router.get(romaneios, requireTenantScope, async (req, res, next) => {
    try {
      res.json(await service.listRomaneios(ctxFromReq(req), {
        limit: req.query.limit === undefined ? undefined : Number(req.query.limit),
        offset: req.query.offset === undefined ? undefined : Number(req.query.offset),
      }));
    } catch (error) { next(error); }
  });
  router.post(romaneios, requireTenantScope, async (req, res, next) => {
    try { res.status(201).json({ data: await service.criarRomaneioDespacho(ctxFromReq(req), req.body) }); }
    catch (error) { next(error); }
  });
  router.get(`${romaneios}/:id`, requireTenantScope, async (req, res, next) => {
    try { res.json({ data: await service.getRomaneio(ctxFromReq(req), req.params.id) }); }
    catch (error) { next(error); }
  });
}
export function createApiRouter(deps: ApiDeps) {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      environment: deps.config.erpEnv,
      database: deps.config.databaseUrl ? 'configured' : 'not_configured',
      timestamp: new Date().toISOString(),
      version: deps.config.appVersion,
    });
  });

  router.get('/ready', async (_req, res) => {
    const ok = await deps.db.checkConnection();
    if (!ok) {
      res.status(503).json({
        status: 'not_ready',
        database: 'unreachable',
        timestamp: new Date().toISOString(),
        version: deps.config.appVersion,
      });
      return;
    }
    res.json({
      status: 'ready',
      database: 'ok',
      timestamp: new Date().toISOString(),
      version: deps.config.appVersion,
    });
  });

  router.post('/api/v1/auth/session', async (req, res, next) => {
    try {
      const session = await createPasswordAuthSession({
        config: deps.config,
        db: deps.db,
        body: req.body,
      });
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).json({
        data: {
          access_token: session.accessToken,
          token_type: session.tokenType,
          expires_in: session.expiresIn,
          user: session.user,
          profiles: session.profiles.map((p) => ({
            id: p.id,
            group_id: p.groupId,
            empresa_id: p.empresaId,
            role: p.role,
            full_name: p.fullName,
            permissoes: p.permissoes,
            group_name: p.groupName,
            empresas: p.empresas,
          })),
        },
      });
    } catch (error) {
      next(error);
    }
  });

  /** Revalida Bearer + devolve perfil/permissões server-side (restore SPA fail-closed). */
  router.get('/api/v1/auth/session', async (req, res, next) => {
    try {
      const session = await resolveBearerAuthSession({
        config: deps.config,
        db: deps.db,
        authorizationHeader: req.header('authorization') || undefined,
      });
      res.setHeader('Cache-Control', 'no-store');
      if (req.query.guard !== undefined) {
        if (typeof req.query.guard !== 'string' || req.query.guard.length > 4096) throw new AppError(422, 'VALIDATION_ERROR', 'Invalid guard request');
        let guard: unknown;
        try { guard = JSON.parse(req.query.guard); } catch { throw new AppError(422, 'VALIDATION_ERROR', 'Invalid guard request'); }
        res.status(200).json({ data: { allowed: resolveSessionEntityGuard(session.profiles, guard) } });
        return;
      }
      res.status(200).json({
        data: {
          access_token: session.accessToken,
          token_type: session.tokenType,
          user: session.user,
          profiles: session.profiles.map((p) => ({
            id: p.id,
            group_id: p.groupId,
            empresa_id: p.empresaId,
            role: p.role,
            full_name: p.fullName,
            permissoes: p.permissoes,
            group_name: p.groupName,
            empresas: p.empresas,
          })),
        },
      });
    } catch (error) {
      next(error);
    }
  });

  router.get('/api/v1/meta', (_req, res) => {
    res.json({
      runtime: 'ERP-RUNTIME-08B',
      auth: getAuthFoundation(deps.config.authMode),
      config: publicConfigView(deps.config),
      httpPilotEntities: ['Marca', 'UnidadeMedida', 'GrupoProduto', 'SetorAtividade', 'CondicaoPagamento', 'TabelaPreco', 'Cliente', 'ClienteEmpresa', 'ClienteLocal', 'Obra', 'Produto', 'Orcamento', 'Pedido'],
      preparedEntities: ['Produto', 'Cliente', 'ClienteEmpresa', 'ClienteLocal', 'Obra', 'TabelaPreco', 'CondicaoPagamento', 'Orcamento', 'Pedido', 'Entrega', 'Romaneio', 'SeparacaoConferencia'],
      httpEntities: ['Marca', 'UnidadeMedida', 'GrupoProduto', 'SetorAtividade', 'Produto', 'Cliente', 'ClienteEmpresa', 'ClienteLocal', 'Obra', 'CondicaoPagamento', 'TabelaPreco', 'Orcamento', 'Pedido', 'Entrega', 'Romaneio'],
      rlsModel: 'ENABLE+FORCE fail-closed; BFF uses privileged DB role; JWT policies planned with Auth',
      note: 'Produto frontendHttp piloto ativo (list/get Comercial); ClienteLocal e Obra frontendHttp nested ativos; ClienteEmpresa frontendHttp list-for-scope ativo; Cliente frontendHttp ativo no piloto Onda 3; CondicaoPagamento e TabelaPreco frontendHttp ativos; Orcamento/Pedido persistem snapshot de CondicaoPagamento (codigo+nome+parcelas), snapshot de TabelaPreco (codigo+nome), refs de promocao e desconto/total aplicados no servidor (simular-venda); Orcamento validade_em fail-closed em create/update/convert; conversao Orçamento→Pedido copia/verifica snapshots fail-closed (pós-031); Pedido cancel fail-closed (RBAC cancelar + estado EM_ABERTO + auditoria before/after); listagem Orçamento/Pedido HTTP fail-closed (403/5xx ≠ empty-state; queryKey groupId+empresaId+filters; busca vazia ≠ erro HTTP); troca de tenant limpa form/list cache comercial fail-closed (removeQueries outro groupId/empresaId + descarta rascunho); observacoes sanitizadas no write; Pedido update bloqueado quando CANCELADO; UI alçada de desconto fail-closed (exibe bloqueio + desabilita Salvar; sem autoaprovação; trava anti duplo-clique); pickers mestres Cliente/Condição/Produto/Tabela fail-closed (loading+erro 403/5xx com banner, nunca empty silencioso); agenda de parcelas read-only pós simular-venda/condição (fail-closed se ausente); Pedido resumo de endereço Local/Obra pós-seleção via get HTTP fail-closed; UI simular-venda dirty-state fail-closed (limpa preview/agenda ao mudar condição/itens/promo e exige re-simular antes de salvar); resumo texto read-only Orçamento/Pedido a partir da entidade + snapshots (fail-closed se incompletos pós-031; painel/janela texto, sem PDF novo); UI itens fail-closed quantidade/preço >0 antes de simular/salvar (mensagens por linha + gate Salvar/Simular); pickers mestres ocultam Condicao/Tabela/Produto/ClienteEmpresa inativos exceto seleção atual (ghost+snapshot; fail-closed); a11y Comercial HTTP: aria-live assertive em banners/list errors e polite em loading/hints; aria-invalid+aria-describedby em linhas de item; nomes acessíveis Simular/Salvar/Cancelar/Resumo/Converter; retry rede/5xx em list/masters/simular com banner Tentar novamente (fail-closed; formatComercialHttpError; 4xx sem retry silencioso); Orcamento and Pedido use the canonical frontend HTTP client; Pedido backend HTTP is active; Expedicao: Entrega/Romaneio/Separacao HTTP opt-in, efeitos Pedido/estoque fail-closed ate homologacao operacional',
      authSession: {
        passwordLoginPath: '/api/v1/auth/session',
        browserLogin: deps.config.authMode === 'supabase_user',
      },
      produto: {
        masterData: true,
        pagination: true,
        tenantFkIntegrity: true,
        frontendHttp: true,
        outboxClaimLease: true,
        outboxFakeBatch: true,
        outboxCatalogProjection: true,
        outboxConsumerPrepared: true,
        outboxDeadLetterReprocess: true,
        outboxConfirmIdempotent: true,
        outboxListRead: true,
        outboxMetrics: true,
        outboxDeadLetterDiscard: true,
      },
      cliente: {
        masterData: true,
        pagination: true,
        sequentialCodigo: true,
        documentoUniqueness: true,
        softDeleteRestore: true,
        central360ReadModel: true,
        frontendHttp: true,
      },
      clienteEmpresa: {
        commercialEligibility: true,
        pagination: true,
        tenantIntegrity: true,
        softDeleteRestore: true,
        tabelaPrecoLink: true,
        listForScope: true,
        frontendHttp: true,
      },
      clienteLocal: {
        canonicalAddress: true,
        multiPurpose: true,
        pagination: true,
        transactionalAudit: true,
        frontendHttp: true,
      },
      obra: {
        canonicalBusinessContext: true,
        companyAuthorization: true,
        typedLocals: true,
        sequentialCodigo: true,
        pagination: true,
        transactionalAudit: true,
        frontendHttp: true,
        optionalOnPedido: true,
      },
      tabelaPreco: {
        masterData: true,
        companyAuthorization: true,
        productUnitPricing: true,
        sequentialCodigo: true,
        pagination: true,
        transactionalAudit: true,
        frontendHttp: true,
      },
      condicaoPagamento: {
        masterData: true,
        companyAuthorization: true,
        parcelasAtomicas: true,
        resolucaoClienteEmpresa: true,
        frontendHttp: true,
      },
      comercialSimulacao: {
        vendaHttp: true,
        precoServidor: true,
        parcelasSchedule: true,
        promocaoFailClosed: true,
        persistOnWrite: true,
      },
      orcamento: {
        backendHttp: true,
        frontendHttp: true,
        pagination: true,
        tenantIntegrity: true,
        sequentialNumero: true,
        transactionalAudit: true,
        rbacFailClosed: true,
        cancelByState: true,
        condicaoSnapshot: true,
        tabelaSnapshot: true,
        promocaoSnapshotFailClosed: true,
        simularPersistFailClosed: true,
        validadeFailClosed: true,
        convertSnapshotFailClosed: true,
        listFailClosed: true,
        listSearchFilterFailClosed: true,
        tenantCacheFailClosed: true,
        observacoesSanitized: true,
        descontoAlcadaUiFailClosed: true,
        saveIdempotency: true,
        mastersPickerFailClosed: true,
        parcelaSchedulePreviewFailClosed: true,
        simulacaoDirtyFailClosed: true,
        textoResumoPreviewFailClosed: true,
      },
      pedido: {
        backendHttp: true,
        frontendHttp: true,
        pagination: true,
        tenantIntegrity: true,
        sequentialNumero: true,
        transactionalAudit: true,
        rbacFailClosed: true,
        cancelByState: true,
        idempotentConversion: true,
        statusHistory: true,
        condicaoSnapshot: true,
        tabelaSnapshot: true,
        promocaoSnapshotFailClosed: true,
        simularPersistFailClosed: true,
        convertValidadeFailClosed: true,
        convertSnapshotFailClosed: true,
        listFailClosed: true,
        listSearchFilterFailClosed: true,
        tenantCacheFailClosed: true,
        observacoesSanitized: true,
        updateBlockedWhenCancelled: true,
        descontoAlcadaUiFailClosed: true,
        saveIdempotency: true,
        mastersPickerFailClosed: true,
        parcelaSchedulePreviewFailClosed: true,
        deliveryAddressSummaryFailClosed: true,
        simulacaoDirtyFailClosed: true,
        textoResumoPreviewFailClosed: true,
      },
      expedicao: {
        backendHttp: true,
        frontendHttp: true,
        entities: ['Entrega', 'Romaneio', 'SeparacaoConferencia'],
        pagination: true,
        tenantIntegrity: true,
        sequentialNumero: true,
        transactionalAudit: true,
        rbacFailClosed: true,
        idempotency: true,
        statusHistory: true,
        pedidoEstoqueSideEffects: deps.expedicaoPedidoEstoqueSideEffects ?? 'reserved',
        estoqueFonteOficial: deps.expedicaoPedidoEstoqueSideEffects === 'ledger'
          ? 'expedicao_estoque_saldos'
          : null,
        migration: '036_expedicao_entregas_romaneios.sql',
        migrationEstoqueLedger: '037_expedicao_estoque_movimentos.sql',
        migrationAppliedOperationally: false,
        migrationNumberingNote: '036/037; gap intencional sem 032; 026 histórica travada; sem saldo de abertura inventado',
      },
    });
  });

  mountCrud(router, '/api/v1/marcas', deps.marcaService);
  mountCrud(router, '/api/v1/unidades-medida', deps.unidadeService);
  mountCrud(router, '/api/v1/grupos-produto', deps.grupoProdutoService);
  mountCrud(router, '/api/v1/setores-atividade', deps.setorService);
  mountProdutoRoutes(router, deps.produtoService);
  mountClienteRoutes(router, deps.clienteService, deps.clienteCentral360Service);
  mountClienteLocalRoutes(router, deps.clienteLocalService);
  mountObraRoutes(router, deps.obraService);
  mountTabelaPrecoRoutes(router, deps.tabelaPrecoService);
  mountCondicaoPagamentoRoutes(router, deps.condicaoPagamentoService);
  mountComercialSimulacaoRoutes(router, deps.comercialSimulacaoVendaService);
  mountOrcamentoRoutes(router, deps.orcamentoService);
  mountPedidoRoutes(router, deps.pedidoService);
  mountExpedicaoRoutes(router, deps.expedicaoService);

  return router;
}
