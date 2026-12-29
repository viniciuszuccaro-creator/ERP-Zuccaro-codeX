import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { InMemoryAuditRepository, PostgresAuditRepository } from './audit/auditRepository.js';
import type { AppConfig } from './config/env.js';
import type { AuthDbClient, DbClient } from './db/client.js';
import {
  InMemoryProdutoRelationGuard,
  PostgresProdutoRelationGuard,
} from './db/produtoRelationGuard.js';
import { InMemoryRbacGuard, PostgresRbacGuard } from './db/rbacGuard.js';
import { InMemoryTenantGuard, PostgresTenantGuard } from './db/tenantGuard.js';
import { createErrorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createSupabaseAuthMiddleware, requestIdMiddleware, scopeMiddleware } from './middleware/requestContext.js';
import { mountLegacyClientReviewRead } from './api/legacyClientReviewRoute.js';
import { mountPedidoFinanceiroRoutes } from './api/pedidoFinanceiroRoutes.js';
import { mountSupplierSettlementHistoryRead } from './api/supplierSettlementHistoryRead.js';
import {
  createInMemoryGrupoProdutoRepo,
  createInMemorySetorRepo,
  createInMemoryUnidadeRepo,
} from './repositories/inMemoryCadastroRepositories.js';
import { createInMemoryProdutoRepo } from './repositories/inMemoryProdutoRepository.js';
import { createInMemoryClienteRepo } from './repositories/inMemoryClienteRepository.js';
import { InMemoryClienteLocalRepository } from './repositories/inMemoryClienteLocalRepository.js';
import { InMemoryMarcaRepository } from './repositories/inMemoryMarcaRepository.js';
import {
  PostgresGrupoProdutoRepository,
  PostgresSetorRepository,
  PostgresUnidadeRepository,
} from './repositories/postgresCadastroRepositories.js';
import { PostgresProdutoRepository } from './repositories/postgresProdutoRepository.js';
import { PostgresClienteRepository } from './repositories/postgresClienteRepository.js';
import { PostgresClienteLocalRepository } from './repositories/postgresClienteLocalRepository.js';
import { InMemoryObraRepository } from './repositories/inMemoryObraRepository.js';
import { PostgresObraRepository } from './repositories/postgresObraRepository.js';
import { PostgresMarcaRepository } from './repositories/postgresMarcaRepository.js';
import {
  grupoProdutoCreateSchema,
  grupoProdutoUpdateSchema,
  setorCreateSchema,
  setorUpdateSchema,
  unidadeCreateSchema,
  unidadeUpdateSchema,
} from './repositories/cadastroTypes.js';
import { ClienteService } from './services/clienteService.js';
import { ClienteCentral360Service } from './services/clienteCentral360Service.js';
import { ClienteLocalService } from './services/clienteLocalService.js';
import { ObraService } from './services/obraService.js';
import { TabelaPrecoService } from './services/tabelaPrecoService.js';
import { MarcaService } from './services/marcaService.js';
import { ProdutoService } from './services/produtoService.js';
import { TenantCrudService } from './services/tenantCrudService.js';
import { OrganizacionalService } from './services/organizacionalService.js';
import type { A1VaultService } from './services/a1VaultService.js';
import { createApiRouter } from './api/router.js';
import { accessReviewPath, mountIaContextualRoutes } from './api/iaContextualRoutes.js';
import { IaContextualService, type IaProvider } from './services/iaContextualService.js';
import { readAccessMembershipOverview } from './services/accessMembershipOverview.js';
import { mountAccessMembershipRoutes } from './api/accessMembershipRoutes.js';
import { InMemoryTabelaPrecoRepository } from './repositories/inMemoryTabelaPrecoRepository.js';
import { PostgresTabelaPrecoRepository } from './repositories/postgresTabelaPrecoRepository.js';
import { InMemoryCondicaoPagamentoRepository } from './repositories/inMemoryCondicaoPagamentoRepository.js';
import { PostgresCondicaoPagamentoRepository } from './repositories/postgresCondicaoPagamentoRepository.js';
import { CondicaoPagamentoService } from './services/condicaoPagamentoService.js';
import { InMemoryOrcamentoRepository } from './repositories/inMemoryOrcamentoRepository.js';
import { PostgresOrcamentoRepository } from './repositories/postgresOrcamentoRepository.js';
import { OrcamentoService } from './services/orcamentoService.js';
import { InMemoryPedidoRepository } from './repositories/inMemoryPedidoRepository.js';
import { PostgresPedidoRepository } from './repositories/postgresPedidoRepository.js';
import { PedidoService } from './services/pedidoService.js';
import { InMemoryExpedicaoRepository } from './repositories/inMemoryExpedicaoRepository.js';
import { PostgresExpedicaoRepository } from './repositories/postgresExpedicaoRepository.js';
import { ExpedicaoService } from './services/expedicaoService.js';
import type { ExpedicaoEstoquePort, ExpedicaoPedidoSideEffectPort } from './repositories/expedicaoTypes.js';
import type { PedidoRepository } from './repositories/pedidoTypes.js';
import { OportunidadeService } from './services/oportunidadeService.js';
import { FornecedorService } from './services/fornecedorService.js';
import { PostgresFornecedorRepository } from './repositories/postgresFornecedorRepository.js';
import { PostgresOportunidadeRepository } from './repositories/postgresOportunidadeRepository.js';
import { InMemoryOportunidadeRepository } from './repositories/inMemoryOportunidadeRepository.js';
import type { ComercialCostPort } from './services/comercialMargemAlcadaPolicy.js';
import type { ComercialAlcadaConfigPort } from './services/comercialCondicaoAvistaPolicy.js';
import type { MalwareScanPort, StoragePort } from './services/storagePort.js';

export type CreateAppOptions = {
  accessReviewProvider?: Required<Pick<IaProvider, 'explainAccessReview'>>;
  a1VaultService?: Pick<A1VaultService, 'upload' | 'metadata' | 'revoke' | 'rotate'>;
  expedicaoPedidoPort?: ExpedicaoPedidoSideEffectPort;
  expedicaoEstoquePort?: ExpedicaoEstoquePort;
  expedicaoPedidoReader?: Pick<PedidoRepository, "getForExpedicao">;
  config: AppConfig;
  db: DbClient;
  authDb?: AuthDbClient;
  useMemory?: boolean;
  /** Optional preconfigured tenant guard (tests). */
  tenantGuard?: InMemoryTenantGuard | PostgresTenantGuard;
  /** Optional relation guard for Produto FKs (tests). */
  produtoRelationGuard?: InMemoryProdutoRelationGuard | PostgresProdutoRelationGuard;
  /** Optional RBAC guard using the canonical entityGuard permission tree (tests). */
  rbacGuard?: InMemoryRbacGuard | PostgresRbacGuard;
  authFetchImpl?: typeof fetch;
  /** Explicit opt-in after verified Auth; never enables tenant context from dev headers. */
  tenantContextEnabled?: boolean;
  pedidoFinanceiroEnabled?: boolean;
  supplierSettlementHistoryEnabled?: boolean;
  storagePort?: StoragePort;
  malwareScanPort?: MalwareScanPort;
  /** Porta de custo para alçada de margem (Onda 2). Null/omitido = skip (não inventa custo). */
  costPort?: ComercialCostPort | null;
  /** Config de alçada (à vista). Null/omitido = fail-closed (não libera desconto). */
  alcadaConfig?: ComercialAlcadaConfigPort | null;
};

export function createApp(options: CreateAppOptions) {
  const { config, db } = options;
  const authDb = options.authDb ?? db;
  if (config.authDatabaseUrl && !authDb.withAuthIdentity) throw new Error('AUTH_IDENTITY_CONTEXT_REQUIRED');
  const useMemory = options.useMemory === true || !config.databaseUrl;

  const auditRepo = useMemory ? new InMemoryAuditRepository() : new PostgresAuditRepository(db);
  const tenantGuard = options.tenantGuard
    ?? (useMemory ? new InMemoryTenantGuard() : new PostgresTenantGuard(db));
  const produtoRelationGuard = options.produtoRelationGuard
    ?? (useMemory ? new InMemoryProdutoRelationGuard() : new PostgresProdutoRelationGuard(db));
  const rbacGuard = options.rbacGuard
    ?? (useMemory ? new InMemoryRbacGuard() : new PostgresRbacGuard(db));

  const marcaRepo = useMemory ? new InMemoryMarcaRepository() : new PostgresMarcaRepository(db);
  const unidadeRepo = useMemory ? createInMemoryUnidadeRepo() : new PostgresUnidadeRepository(db);
  const grupoRepo = useMemory ? createInMemoryGrupoProdutoRepo() : new PostgresGrupoProdutoRepository(db);
  const setorRepo = useMemory ? createInMemorySetorRepo() : new PostgresSetorRepository(db);
  const produtoRepo = useMemory ? createInMemoryProdutoRepo(config.produtoEmpresaEnabled===true) : new PostgresProdutoRepository(db,config.produtoEmpresaEnabled===true);
  const clienteRepo = useMemory ? createInMemoryClienteRepo() : new PostgresClienteRepository(db);
  const clienteLocalRepo = useMemory
    ? new InMemoryClienteLocalRepository()
    : new PostgresClienteLocalRepository(db);
  const obraRepo = useMemory ? new InMemoryObraRepository() : new PostgresObraRepository(db);
  const tabelaPrecoRepo = useMemory
    ? new InMemoryTabelaPrecoRepository()
    : new PostgresTabelaPrecoRepository(db);
  const condicaoPagamentoRepo = useMemory ? new InMemoryCondicaoPagamentoRepository() : new PostgresCondicaoPagamentoRepository(db);
  const orcamentoRepo = useMemory ? new InMemoryOrcamentoRepository() : new PostgresOrcamentoRepository(db);
  const pedidoRepo = useMemory ? new InMemoryPedidoRepository() : new PostgresPedidoRepository(db);

  const marcaService = new MarcaService(marcaRepo, auditRepo, tenantGuard, rbacGuard, useMemory ? undefined : db);
  const unidadeService = new TenantCrudService(unidadeRepo, auditRepo, tenantGuard, {
    entityName: 'UnidadeMedida',
    notFoundCode: 'UNIDADE_NOT_FOUND',
    createSchema: unidadeCreateSchema,
    updateSchema: unidadeUpdateSchema,
    getEmpresaId: (row) => row.empresa_id,
    resolveEmpresaIdFromCreate: (data, scope) => data.empresa_id ?? scope.empresaId,
    resolveEmpresaIdFromUpdate: (data, current) => (data.empresa_id === undefined ? current.empresa_id : data.empresa_id),
  });
  const grupoProdutoService = new TenantCrudService(grupoRepo, auditRepo, tenantGuard, {
    entityName: 'GrupoProduto',
    authorization: { guard: rbacGuard, moduleName: 'Cadastros', section: 'grupo_produto' },
    notFoundCode: 'GRUPO_PRODUTO_NOT_FOUND',
    createSchema: grupoProdutoCreateSchema,
    updateSchema: grupoProdutoUpdateSchema,
    getEmpresaId: (row) => row.empresa_id,
    resolveEmpresaIdFromCreate: (data, scope) => data.empresa_id ?? scope.empresaId,
    resolveEmpresaIdFromUpdate: (data, current) => (data.empresa_id === undefined ? current.empresa_id : data.empresa_id),
  });
  const setorService = new TenantCrudService(setorRepo, auditRepo, tenantGuard, {
    entityName: 'SetorAtividade',
    authorization: { guard: rbacGuard, moduleName: 'Cadastros', section: 'setor_atividade' },
    notFoundCode: 'SETOR_NOT_FOUND',
    createSchema: setorCreateSchema,
    updateSchema: setorUpdateSchema,
    getEmpresaId: (row) => row.empresa_id,
    resolveEmpresaIdFromCreate: (data, scope) => data.empresa_id ?? scope.empresaId,
    resolveEmpresaIdFromUpdate: (data, current) => (data.empresa_id === undefined ? current.empresa_id : data.empresa_id),
  });
  const produtoService = new ProdutoService(
    produtoRepo,
    auditRepo,
    tenantGuard,
    produtoRelationGuard,
    rbacGuard,
    options.storagePort,
    options.malwareScanPort,
  );
  const clienteService = new ClienteService(
    clienteRepo,
    auditRepo,
    tenantGuard,
    rbacGuard,
    tabelaPrecoRepo,
    condicaoPagamentoRepo,
  );
  const tabelaPrecoService = new TabelaPrecoService(
    tabelaPrecoRepo,
    auditRepo,
    tenantGuard,
    rbacGuard,
    clienteRepo,
  );
  const condicaoPagamentoService = new CondicaoPagamentoService(condicaoPagamentoRepo, auditRepo, tenantGuard, rbacGuard);
  const costPort = options.costPort ?? null;
  const alcadaConfig = options.alcadaConfig ?? null;
  const orcamentoService = new OrcamentoService(
    orcamentoRepo, auditRepo, tenantGuard, rbacGuard, clienteRepo, produtoRepo, unidadeRepo, condicaoPagamentoRepo,
    tabelaPrecoService,
    costPort,
    alcadaConfig,
    tabelaPrecoRepo,
  );
  const pedidoService = new PedidoService(
    pedidoRepo, orcamentoRepo, auditRepo, tenantGuard, rbacGuard, clienteRepo, produtoRepo,
    unidadeRepo, condicaoPagamentoRepo, clienteLocalRepo, obraRepo, tabelaPrecoRepo,
    tabelaPrecoService,
    costPort,
    alcadaConfig,
  );
  const expedicaoService = new ExpedicaoService(useMemory ? new InMemoryExpedicaoRepository() : new PostgresExpedicaoRepository(db), auditRepo, tenantGuard, rbacGuard, options.expedicaoPedidoPort, options.expedicaoEstoquePort, options.expedicaoPedidoReader ?? pedidoRepo);
  const oportunidadeService = config.crmHttpEnabled===true
    ? new OportunidadeService(useMemory ? new InMemoryOportunidadeRepository() : new PostgresOportunidadeRepository(db),
      auditRepo,tenantGuard,rbacGuard,clienteRepo,orcamentoRepo,pedidoRepo,useMemory?null:pedidoService) : null;
  const fornecedorService = (config.fornecedorHttpEnabled === true || config.fornecedorHttpReadOnly === true) && !useMemory
    ? new FornecedorService(new PostgresFornecedorRepository(db), auditRepo, rbacGuard) : null;
  const obraService = new ObraService(
    obraRepo,
    clienteRepo,
    clienteLocalRepo,
    auditRepo,
    tenantGuard,
    rbacGuard,
  );
  const clienteLocalService = new ClienteLocalService(
    clienteLocalRepo,
    clienteRepo,
    auditRepo,
    tenantGuard,
    rbacGuard,
    obraService,
  );
  const clienteCentral360Service = new ClienteCentral360Service(
    clienteService,
    orcamentoService,
    pedidoService,
    clienteLocalService,
    obraService,
    rbacGuard,
    oportunidadeService,
  );

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }
      if (config.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      // Não lança Error (vira 500 "Internal server error" em produção).
      // Origem fora da allowlist: rejeita CORS sem derrubar a request com 500.
      callback(null, false);
    },
    credentials: true,
  }));
  if (options.accessReviewProvider) {
    app.post(accessReviewPath, (_req, res, next) => {
      res.setHeader('Cache-Control', 'no-store');
      next();
    });
  }
  app.use(express.json({ limit: config.bodyLimit }));
  app.use(rateLimit({
    windowMs: config.rateLimitWindowMs,
    max: config.rateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
  }));
  app.use(requestIdMiddleware);
  if (config.authMode === 'supabase_user') {
    if (!config.supabaseUrl || !config.supabaseAnonKey) {
      throw new Error('Supabase Auth configuration missing');
    }
    app.use(createSupabaseAuthMiddleware({
      supabaseUrl: config.supabaseUrl, anonKey: config.supabaseAnonKey, db: authDb, fetchImpl: options.authFetchImpl,
      requireAuthContext: Boolean(config.authDatabaseUrl),
    }));
  }

  app.use(scopeMiddleware);
  if (options.tenantContextEnabled === true) {
    if (!db.withTenantContext) throw new Error('TENANT_CONTEXT_CLIENT_REQUIRED');
    const publicPaths = new Set(['/health', '/ready', '/api/v1/meta', '/api/v1/auth/session']);
    app.use((req, res, next) => {
      if (config.authMode !== 'supabase_user' || publicPaths.has(req.path) || req.authVerified !== true) { next(); return; }
      let alive = true;
      res.once('finish', () => { alive = false; });
      res.once('close', () => { alive = false; });
      try {
        db.withTenantContext!({ groupId: req.groupId || '', empresaId: req.empresaId }, next, () => alive);
      } catch (error) { next(error); }
    });
  }
  app.use(createApiRouter({
    a1VaultService: options.a1VaultService,
    organizacionalService: useMemory ? undefined : new OrganizacionalService(db, auditRepo, rbacGuard, tenantGuard),
    fornecedorService,
    config,
    db,
    authDb,
    marcaService,
    unidadeService,
    grupoProdutoService,
    setorService,
    produtoService,
    clienteService,
    clienteCentral360Service,
    clienteLocalService,
    obraService,
    tabelaPrecoService,
    condicaoPagamentoService,
    orcamentoService,
    pedidoService,
    oportunidadeService,
    expedicaoService,
  }));
  if (!useMemory && config.authMode === 'supabase_user' && options.tenantContextEnabled === true) mountLegacyClientReviewRead(app, db, rbacGuard);
  if (!useMemory && config.authMode === 'supabase_user' && options.tenantContextEnabled === true && options.pedidoFinanceiroEnabled === true) mountPedidoFinanceiroRoutes(app, db, rbacGuard);
  if (!useMemory && config.erpEnv === 'hml' && config.authMode === 'supabase_user' && options.tenantContextEnabled === true && options.supplierSettlementHistoryEnabled === true) mountSupplierSettlementHistoryRead(app, db, rbacGuard);
  if (!useMemory && config.erpEnv === 'hml' && config.authMode === 'supabase_user' && options.tenantContextEnabled === true) {
    mountAccessMembershipRoutes(app, db, rbacGuard, config.accessMembershipProvisioningEnabled === true);
    if (options.accessReviewProvider) {
      const service = new IaContextualService(auditRepo, tenantGuard, rbacGuard, options.accessReviewProvider,
        ctx => db.withTransaction(async executor => {
          await rbacGuard.assertAllowed(ctx, 'Sistema', ['Controle de Acesso'], 'visualizar', { allowGlobalWildcard: false, executor });
          await rbacGuard.assertAllowed(ctx, 'IA', 'acessos_revisao', 'visualizar', { allowGlobalWildcard: false, executor });
          return readAccessMembershipOverview(executor, ctx);
        }, { readOnlySnapshot: true }));
      mountIaContextualRoutes(app, service, true);
    }
  }
  app.use(notFoundHandler);
  app.use(createErrorHandler(config));

  return {
    app,
    marcaService,
    unidadeService,
    grupoProdutoService,
    setorService,
    produtoService,
    clienteService,
    clienteCentral360Service,
    clienteLocalService,
    obraService,
    tabelaPrecoService,
    condicaoPagamentoService,
    orcamentoService,
    pedidoService,
    auditRepo,
    oportunidadeService,
    expedicaoService,
    tenantGuard,
    produtoRelationGuard,
    rbacGuard,
    useMemory,
  };
}
