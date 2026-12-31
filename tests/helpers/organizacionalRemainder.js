import { gatewayCompanyScopeRemainder } from './gatewayCompanyScopeRemainder.js';
import { integrationConfigScopeRemainder } from './integrationConfigScopeRemainder.js';
import { cadastroKpiRemainder } from './cadastroKpiRemainder.js';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { produtoCatalogoRemainder } from './produtoCatalogoRemainder.js';

// Exact authorized organizational delta; all historical assertion hashes stay unchanged.
// Only historical comparisons use this projection; current behavior has separate tests.
const entries = {
  "server/src/repositories/postgresClienteRepository.ts": {
    "baseline": "c3bc02c1129c4dc9239b7cf59c6b0d80268aa6ebfffadf48e68c141f33cfaa90",
    "hunks": [
      {
        "before": "",
        "after": "    // A contact-only command must not require UPDATE on unrelated master columns.\n    if (data.contatos !== undefined && Object.keys(data).every(key => key === 'contatos')) {\n      const result = await executor.query(\n        `UPDATE clientes SET contatos=$1::jsonb\n         WHERE group_id=$2 AND id=$3\n         RETURNING *, to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"') AS cliente_updated_at_canonical`,\n        [data.contatos === null ? null : JSON.stringify(data.contatos), scope.groupId, id],\n      );\n      const row = result.rows[0] as Record<string, unknown> | undefined;\n      return row ? mapCliente(row) : null;\n    }\n"
      }
    ]
  },
  "server/src/app.ts": {
    "baseline": "696acc2f603c866168e904ee68c327874be84ddf973de488b0635666faa57fd2",
    "hunks": [
      {
        "before": "    entityName: 'GrupoProduto',\n    notFoundCode: 'GRUPO_PRODUTO_NOT_FOUND',\n",
        "after": "    entityName: 'GrupoProduto',\n    authorization: { guard: rbacGuard, moduleName: 'Cadastros', section: 'grupo_produto' },\n    notFoundCode: 'GRUPO_PRODUTO_NOT_FOUND',\n"
      },
      {
        "before": "import { MarcaService } from './services/marcaService.js';\nimport { ProdutoService } from './services/produtoService.js';\nimport { TenantCrudService } from './services/tenantCrudService.js';\nimport { createApiRouter } from './api/router.js';\nimport { InMemoryTabelaPrecoRepository } from './repositories/inMemoryTabelaPrecoRepository.js';\nimport { PostgresTabelaPrecoRepository } from './repositories/postgresTabelaPrecoRepository.js';\n",
        "after": "import { MarcaService } from './services/marcaService.js';\nimport { ProdutoService } from './services/produtoService.js';\nimport { TenantCrudService } from './services/tenantCrudService.js';\nimport { OrganizacionalService } from './services/organizacionalService.js';\nimport type { A1VaultService } from './services/a1VaultService.js';\nimport { createApiRouter } from './api/router.js';\nimport { InMemoryTabelaPrecoRepository } from './repositories/inMemoryTabelaPrecoRepository.js';\nimport { PostgresTabelaPrecoRepository } from './repositories/postgresTabelaPrecoRepository.js';\n"
      },
      {
        "before": "import type { MalwareScanPort, StoragePort } from './services/storagePort.js';\n\nexport type CreateAppOptions = {\n  expedicaoPedidoPort?: ExpedicaoPedidoSideEffectPort;\n  expedicaoEstoquePort?: ExpedicaoEstoquePort;\n  expedicaoPedidoReader?: Pick<PedidoRepository, \"getForExpedicao\">;\n",
        "after": "import type { MalwareScanPort, StoragePort } from './services/storagePort.js';\n\nexport type CreateAppOptions = {\n  a1VaultService?: Pick<A1VaultService, 'upload' | 'metadata' | 'revoke' | 'rotate'>;\n  expedicaoPedidoPort?: ExpedicaoPedidoSideEffectPort;\n  expedicaoEstoquePort?: ExpedicaoEstoquePort;\n  expedicaoPedidoReader?: Pick<PedidoRepository, \"getForExpedicao\">;\n"
      },
      {
        "before": "    });\n  }\n  app.use(createApiRouter({\n    fornecedorService,\n    config,\n    db,\n",
        "after": "    });\n  }\n  app.use(createApiRouter({\n    a1VaultService: options.a1VaultService,\n    organizacionalService: useMemory ? undefined : new OrganizacionalService(db, auditRepo, rbacGuard, tenantGuard),\n    fornecedorService,\n    config,\n    db,\n"
      }
    ]
  },
  "server/src/api/router.ts": {
    "baseline": "217c6df91ec330e11987f0b90a571ef3870e922059a9af57b9f478a06cdbd2f5",
    "hunks": [
      {
        "before": "import { Router, type Request } from 'express';\nimport { z } from 'zod';\nimport { AppError } from './errors.js';\nimport type { AppConfig } from '../config/env.js';\n",
        "after": "import { Router, type Request } from 'express';\nimport { mountOrganizacionalRoutes } from './organizacionalRoutes.js';\nimport type { OrganizacionalService } from '../services/organizacionalService.js';\nimport type { A1VaultService } from '../services/a1VaultService.js';\nimport { mountA1VaultRoutes } from './a1VaultRoute.js';\nimport { z } from 'zod';\nimport { AppError } from './errors.js';\nimport type { AppConfig } from '../config/env.js';\n"
      },
      {
        "before": "};\n\nexport type ApiDeps = {\n  config: AppConfig;\n  db: DbClient;\n  authDb?: AuthDbClient;\n",
        "after": "};\n\nexport type ApiDeps = {\n  a1VaultService?: Pick<A1VaultService, 'upload' | 'metadata' | 'revoke' | 'rotate'>;\n  organizacionalService?: OrganizacionalService;\n  config: AppConfig;\n  db: DbClient;\n  authDb?: AuthDbClient;\n"
      },
      {
        "before": "}\nexport function createApiRouter(deps: ApiDeps) {\n  const router = Router();\n\n  router.get('/health', (_req, res) => {\n    res.json({\n",
        "after": "}\nexport function createApiRouter(deps: ApiDeps) {\n  const router = Router();\n  mountA1VaultRoutes(router, deps.a1VaultService, ctxFromReq);\n  if (deps.organizacionalService) mountOrganizacionalRoutes(router, deps.organizacionalService);\n\n  router.get('/health', (_req, res) => {\n    res.json({\n"
      }
    ]
  },
  "src/api/httpApiClient.js": {
    "baseline": "2d01bd57ba79ce0a0bbdfbcc527429fecc930c4b78450b51d67534239f9a62eb",
    "hunks": [
      {
        "before": "",
        "after": "    fornecedores: {\n      /** @param {{search?: string, limit?: number, offset?: number, signal?: AbortSignal}} [options] */\n      list({ search, limit, offset, signal } = {}) {\n        return readFornecedor('/api/v1/fornecedores', { query: { search, limit, offset }, signal });\n      },\n      /** @param {string} id @param {{signal?: AbortSignal}} [options] */\n      get(id, { signal } = {}) {\n        return readFornecedor('/api/v1/fornecedores/' + encodeURIComponent(id), { signal });\n      },\n    },\n"
      },
      {
        "before": "",
        "after": "  /** @param {string} path @param {Parameters<typeof request>[1]} options */\n  async function readFornecedor(path, options) {\n    const scope = Object.freeze({ ...(getScope() || {}) });\n    const fail = (status, code) => createHttpError(status, { error: { code } }, undefined);\n    if (!scope.token?.trim() || !scope.groupId || !scope.actorId) throw fail(401, 'AUTH_REQUIRED');\n    const assertCurrent = () => {\n      const current = getScope() || {};\n      if (options?.signal?.aborted || current.token !== scope.token || current.actorId !== scope.actorId ||\n          current.groupId !== scope.groupId || (current.empresaId || null) !== (scope.empresaId || null)) {\n        throw fail(409, 'CONTEXT_CHANGED');\n      }\n    };\n    assertCurrent();\n    try {\n      const result = await request(path, options, scope);\n      assertCurrent();\n      return result;\n    } catch (error) {\n      assertCurrent();\n      throw error;\n    }\n  }\n\n"
      },
      {
        "before": "",
        "after": "export const fornecedorReadApi = createHttpApiClient({ getScope: () => readErpHttpSession() || {} }).fornecedores;\n"
      },
      {
        "before": "import { MAX_BANK_STATEMENT_BYTES } from './bankStatementContract.js';\nimport { createClienteLocalBatchHttpApi } from './clienteLocalBatchHttp.js';\n\n/**\n",
        "after": "import { MAX_BANK_STATEMENT_BYTES } from './bankStatementContract.js';\nimport { createClienteLocalBatchHttpApi } from './clienteLocalBatchHttp.js';\nimport { createOrganizacionalHttp } from './organizacionalHttp.js';\n\n/**\n"
      },
      {
        "before": "  /** @type {Record<string, ReturnType<typeof createCrudEntity>>} */\n  const entities = {};\n  for (const name of [\"Entrega\",\"Romaneio\",\"SeparacaoConferencia\"]) entities[name]=entityRoutes[name];\n  for (const name of HTTP_PILOT_ENTITIES) {\n",
        "after": "  /** @type {Record<string, ReturnType<typeof createCrudEntity>>} */\n  const entities = {};\n  for (const name of ['GrupoEmpresarial', 'Empresa']) entities[name] = createOrganizacionalHttp(name, request, getScope);\n  for (const name of [\"Entrega\",\"Romaneio\",\"SeparacaoConferencia\"]) entities[name]=entityRoutes[name];\n  for (const name of HTTP_PILOT_ENTITIES) {\n"
      }
    ]
  },
  "src/components/cadastros/GrupoEmpresarialForm.jsx": {
    "baseline": "73e2d8cf1de1a71cb888c703519e55a4c9db332f19e8f1c357b6de68e8f744d7",
    "hunks": [
      {
        "before": "import useCadastroRecordState from './useCadastroRecordState';\nimport React, { useMemo, useState } from \"react\";\nimport { Input } from \"@/components/ui/input\";\nimport { Label } from \"@/components/ui/label\";\nimport { Button } from \"@/components/ui/button\";\n",
        "after": "import useCadastroRecordState from './useCadastroRecordState';\nimport React, { useMemo, useState, useRef, useEffect, useId } from \"react\";\nimport { HTTP_CONTEXT_CHANGED } from '@/api/erpHttpSession';\nimport { isHttpBackendMode } from '@/api/base44Client';\nimport { hasCadastroEntityPermission } from './cadastroEditLoadPolicy';\nimport { Input } from \"@/components/ui/input\";\nimport { Label } from \"@/components/ui/label\";\nimport { Button } from \"@/components/ui/button\";\n"
      },
      {
        "before": "/**\n * V21.1.2 - WINDOW MODE READY\n */\nexport default function GrupoEmpresarialForm({ grupo, item, data, initialData, defaultValues, onSubmit, isSubmitting, windowMode = false }) {\n  const normalize = (registro) => {\n    if (!registro) return null;\n    return {\n",
        "after": "/**\n * V21.1.2 - WINDOW MODE READY\n */\nexport default function GrupoEmpresarialForm({ grupo, item, data, initialData, defaultValues, onSubmit, isSubmitting, windowMode = false, loadIncomplete = false, isLoadingRecord = false }) {\n  const normalize = (registro) => {\n    if (!registro) return null;\n    return {\n"
      },
      {
        "before": "  };\n\n  const dadosIniciais = normalize(item || data || initialData || defaultValues || grupo);\n  const { canCreate, canEdit, canDelete } = usePermissions();\n  const { empresaAtual, grupoAtual, filterInContext } = useContextoVisual();\n  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || dadosIniciais?.group_id || dadosIniciais?.id || null;\n  const contextoValido = Boolean(groupId || dadosIniciais?.id);\n  const podeCriar = canCreate(\"Cadastros\", \"GrupoEmpresarial\") || canCreate(\"Sistema\", \"Grupos\") || canCreate(\"Cadastros\", null);\n  const podeEditar = canEdit(\"Cadastros\", \"GrupoEmpresarial\") || canEdit(\"Sistema\", \"Grupos\") || canEdit(\"Cadastros\", null);\n  const podeExcluir = canDelete(\"Cadastros\", \"GrupoEmpresarial\") || canDelete(\"Sistema\", \"Grupos\") || canDelete(\"Cadastros\", null);\n  const podeSalvar = dadosIniciais?.id ? podeEditar : podeCriar;\n\n  const [formData, setFormData] = useCadastroRecordState(dadosIniciais || {\n    nome: \"\",\n",
        "after": "  };\n\n  const dadosIniciais = normalize(item || data || initialData || defaultValues || grupo);\n  const { canCreate, canEdit, canDelete, hasPermission, user, isLoading: permissionsLoading } = usePermissions();\n  const { empresaAtual, grupoAtual, filterInContext, contextoCanonico, isLoading: contextLoading } = useContextoVisual();\n  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || dadosIniciais?.group_id || dadosIniciais?.id || null;\n  const contextoValido = Boolean(groupId || dadosIniciais?.id);\n  const empresasContextReady = !contextLoading && Boolean(contextoCanonico?.groupId && contextoCanonico.groupId === groupId);\n  const checkers = { canCreate, canEdit, canDelete, hasPermission };\n  const podeCriar = !permissionsLoading && !isHttpBackendMode && hasCadastroEntityPermission('GrupoEmpresarial', 'criar', checkers);\n  const podeEditar = !permissionsLoading && hasCadastroEntityPermission('GrupoEmpresarial', 'editar', checkers);\n  const podeExcluir = !isHttpBackendMode && hasCadastroEntityPermission('GrupoEmpresarial', 'excluir', checkers);\n  const podeSalvar = !loadIncomplete && !isLoadingRecord && (dadosIniciais?.id ? podeEditar : podeCriar);\n  const podeEditarIE = podeSalvar && (!isHttpBackendMode || (hasPermission('Fiscal', 'tabelas_fiscais', 'editar') && dadosIniciais?.supported_fields?.includes('inscricao_estadual')));\n  const busy = useRef(false);\n  const [sessionEpoch, setSessionEpoch] = useState(0);\n  const editorInstance = useId();\n  useEffect(() => {\n    const invalidate = () => setSessionEpoch(value => value + 1);\n    window.addEventListener(HTTP_CONTEXT_CHANGED, invalidate);\n    return () => window.removeEventListener(HTTP_CONTEXT_CHANGED, invalidate);\n  }, []);\n\n  const [formData, setFormData] = useCadastroRecordState(dadosIniciais || {\n    nome: \"\",\n"
      },
      {
        "before": "    status: \"Ativo\",\n    governanca_consolidada: false,\n    score_integracao_erp: 0\n  }, JSON.stringify([dadosIniciais?.id ?? null, dadosIniciais?.updated_at ?? dadosIniciais?.updated_date ?? null, grupoAtual?.id ?? null, empresaAtual?.id ?? null]));\n\n  // Escopo multiempresa: Empresa via filterInContext (group_id). Sem list unscoped.\n  // enabled exige contexto; erro ≠ zero KPI fabricado.\n  const { data: empresas = [], isError: isErrorEmpresas } = useQuery({\n    queryKey: [\"empresas\", groupId || \"sem-grupo\"],\n    queryFn: () => filterInContext('Empresa', groupId ? { group_id: groupId } : {}, 'razao_social', 500),\n    enabled: contextoValido,\n  });\n\n  const empresasDoGrupo = useMemo(() => empresas.filter((empresa) => {\n    if (!groupId) return true;\n    return empresa.group_id === groupId || empresa.grupo_id === groupId || (formData.empresas_ids || []).includes(empresa.id);\n  }), [empresas, formData.empresas_ids, groupId]);\n\n  const buildPayload = (extra = {}) => {\n    const empresasIds = Array.isArray(formData.empresas_ids) ? formData.empresas_ids.map((id) => sanitizeText(id, 120)).filter(Boolean) : [];\n",
        "after": "    status: \"Ativo\",\n    governanca_consolidada: false,\n    score_integracao_erp: 0\n  }, JSON.stringify([dadosIniciais?.id ?? null, dadosIniciais?.version ?? dadosIniciais?.updated_at ?? dadosIniciais?.updated_date ?? null, dadosIniciais?.inscricao_estadual, dadosIniciais?.supported_fields, grupoAtual?.id ?? null, empresaAtual?.id ?? null]));\n\n  // Escopo multiempresa: Empresa via filterInContext (group_id). Sem list unscoped.\n  // enabled exige contexto; erro ≠ zero KPI fabricado.\n  const { data: empresas = [], isError: isErrorEmpresas, isPending: empresasLoading } = useQuery({\n    queryKey: [\"grupo-empresas-vinculadas\", user?.id, user?.perfil_acesso_id, groupId, empresaAtual?.id, dadosIniciais?.version, sessionEpoch, editorInstance, contextoCanonico?.groupId],\n    gcTime: 0,\n    queryFn: () => filterInContext('Empresa', groupId ? { group_id: groupId } : {}, 'razao_social', 500),\n    enabled: contextoValido && empresasContextReady,\n  });\n\n  const empresasDoGrupo = useMemo(() => (empresasContextReady ? empresas : []).filter((empresa) => {\n    if (!groupId) return true;\n    return empresa.group_id === groupId || empresa.grupo_id === groupId || (formData.empresas_ids || []).includes(empresa.id);\n  }), [empresas, formData.empresas_ids, groupId, empresasContextReady]);\n\n  const buildPayload = (extra = {}) => {\n    const empresasIds = Array.isArray(formData.empresas_ids) ? formData.empresas_ids.map((id) => sanitizeText(id, 120)).filter(Boolean) : [];\n"
      },
      {
        "before": "      cnpj: sanitizeDocument(formData.cnpj, 32),\n      cnpj_opcional: sanitizeDocument(formData.cnpj, 32),\n      descricao: sanitizeText(formData.descricao, 1000),\n      inscricao_estadual: sanitizeDocument(formData.inscricao_estadual, 32),\n      empresas_ids: empresasIds,\n      status: sanitizeText(formData.status || \"Ativo\", 40),\n      score_integracao_erp: toNumber(formData.score_integracao_erp, 0),\n",
        "after": "      cnpj: sanitizeDocument(formData.cnpj, 32),\n      cnpj_opcional: sanitizeDocument(formData.cnpj, 32),\n      descricao: sanitizeText(formData.descricao, 1000),\n      inscricao_estadual: formData.inscricao_estadual === dadosIniciais?.inscricao_estadual\n        ? dadosIniciais?.inscricao_estadual : sanitizeDocument(formData.inscricao_estadual, 40),\n      empresas_ids: empresasIds,\n      status: sanitizeText(formData.status || \"Ativo\", 40),\n      score_integracao_erp: toNumber(formData.score_integracao_erp, 0),\n"
      },
      {
        "before": "    };\n  };\n\n  const handleSubmit = (e) => {\n    e.preventDefault();\n    if (!podeSalvar) {\n      alert(dadosIniciais?.id ? \"Sem permissao para editar grupo empresarial.\" : \"Sem permissao para criar grupo empresarial.\");\n      return;\n",
        "after": "    };\n  };\n\n  const handleSubmit = async (e) => {\n    e.preventDefault();\n    if (busy.current) return;\n    if (!podeSalvar) {\n      alert(dadosIniciais?.id ? \"Sem permissao para editar grupo empresarial.\" : \"Sem permissao para criar grupo empresarial.\");\n      return;\n"
      },
      {
        "before": "      alert(\"Preencha o nome do grupo\");\n      return;\n    }\n    onSubmit(payload);\n  };\n\n  const handleExcluir = () => {\n",
        "after": "      alert(\"Preencha o nome do grupo\");\n      return;\n    }\n    busy.current = true;\n    try { await onSubmit(payload); }\n    catch (error) { console.error('Falha ao salvar grupo', error); }\n    finally { busy.current = false; }\n  };\n\n  const handleExcluir = () => {\n"
      },
      {
        "before": "  };\n\n  const handleAlternarStatus = () => {\n    if (!podeEditar) {\n      alert(\"Sem permissao para alterar status do grupo empresarial.\");\n      return;\n",
        "after": "  };\n\n  const handleAlternarStatus = () => {\n    if (isHttpBackendMode) return;\n    if (!podeEditar) {\n      alert(\"Sem permissao para alterar status do grupo empresarial.\");\n      return;\n"
      },
      {
        "before": "  };\n\n  const toggleEmpresa = (empresaId) => {\n    if (!podeSalvar) return;\n    const ids = formData.empresas_ids || [];\n    if (ids.includes(empresaId)) {\n",
        "after": "  };\n\n  const toggleEmpresa = (empresaId) => {\n    if (isHttpBackendMode) return;\n    if (!podeSalvar) return;\n    const ids = formData.empresas_ids || [];\n    if (ids.includes(empresaId)) {\n"
      },
      {
        "before": "  const formContent = (\n    <form onSubmit={handleSubmit} className=\"space-y-4\">\n      <CadastroCodigoRegistroField\n        idOnly\n        hasId={Boolean(dadosIniciais?.id)}\n        entityId={dadosIniciais?.id}\n        action=\"id-tecnico-grupo-empresarial\"\n      />\n      <div>\n        <Label>Nome do Grupo *</Label>\n        <Input value={formData.nome} onChange={(e) => setFormData({ ...formData, nome: e.target.value })} placeholder=\"Ex: Grupo CPA\" disabled={!podeSalvar} data-permission=\"Cadastros.GrupoEmpresarial.editar\" data-action=\"editar-nome-grupo\" data-sensitive />\n      </div>\n\n      <div>\n        <Label>Descricao</Label>\n        <Textarea value={formData.descricao || \"\"} onChange={(e) => setFormData({ ...formData, descricao: e.target.value })} placeholder=\"Descricao do grupo empresarial...\" rows={2} disabled={!podeSalvar} data-permission=\"Cadastros.GrupoEmpresarial.editar\" data-action=\"editar-descricao-grupo\" data-sensitive />\n      </div>\n\n      <div className=\"grid grid-cols-2 gap-4\">\n        <div>\n          <Label>CNPJ do Grupo</Label>\n          <Input value={formData.cnpj || \"\"} onChange={(e) => setFormData({ ...formData, cnpj: e.target.value })} placeholder=\"00.000.000/0001-00\" disabled={!podeSalvar} data-permission=\"Cadastros.GrupoEmpresarial.editar\" data-action=\"editar-cnpj-grupo\" data-sensitive />\n        </div>\n\n        <div>\n          <Label>Inscricao Estadual</Label>\n          <Input value={formData.inscricao_estadual} onChange={(e) => setFormData({ ...formData, inscricao_estadual: e.target.value })} disabled={!podeSalvar} data-permission=\"Cadastros.GrupoEmpresarial.editar\" data-action=\"editar-inscricao-grupo\" data-sensitive />\n        </div>\n      </div>\n\n",
        "after": "  const formContent = (\n    <form onSubmit={handleSubmit} className=\"space-y-4\">\n      <CadastroCodigoRegistroField\n        value={dadosIniciais?.codigo}\n        hasId={Boolean(dadosIniciais?.id)}\n        entityId={dadosIniciais?.id}\n        action=\"codigo-registro-grupo-empresarial\"\n      />\n      <div>\n        <Label>Nome do Grupo *</Label>\n        <Input value={formData.nome} onChange={(e) => setFormData({ ...formData, nome: e.target.value })} placeholder=\"Ex: Grupo CPA\" disabled={!podeSalvar} data-permission=\"Cadastros.Organizacional.editar\" data-action=\"editar-nome-grupo\" data-sensitive />\n      </div>\n\n      <div>\n        <Label>Descricao</Label>\n        <Textarea value={formData.descricao || \"\"} onChange={(e) => setFormData({ ...formData, descricao: e.target.value })} placeholder=\"Descricao do grupo empresarial...\" rows={2} disabled={!podeSalvar} data-permission=\"Cadastros.Organizacional.editar\" data-action=\"editar-descricao-grupo\" data-sensitive />\n      </div>\n\n      <div className=\"grid grid-cols-2 gap-4\">\n        <div>\n          <Label>CNPJ do Grupo</Label>\n          <Input value={formData.cnpj || \"\"} onChange={(e) => setFormData({ ...formData, cnpj: e.target.value })} placeholder=\"00.000.000/0001-00\" disabled={!podeSalvar} data-permission=\"Cadastros.Organizacional.editar\" data-action=\"editar-cnpj-grupo\" data-sensitive />\n        </div>\n\n        <div>\n          <Label>Inscricao Estadual</Label>\n          <Input value={formData.inscricao_estadual || ''} onChange={(e) => setFormData({ ...formData, inscricao_estadual: e.target.value })} disabled={!podeEditarIE} data-permission={isHttpBackendMode ? 'Fiscal.tabelas_fiscais.editar' : 'Cadastros.Organizacional.editar'} data-action=\"editar-inscricao-grupo\" data-sensitive />\n        </div>\n      </div>\n\n"
      },
      {
        "before": "            {empresasDoGrupo.map((empresa) => (\n              <div key={empresa.id} className=\"flex items-center justify-between p-2 hover:bg-slate-50 rounded\">\n                <div className=\"flex items-center gap-2\">\n                  <input type=\"checkbox\" checked={(formData.empresas_ids || []).includes(empresa.id)} onChange={() => toggleEmpresa(empresa.id)} disabled={!podeSalvar} className=\"w-4 h-4\" data-permission=\"Cadastros.GrupoEmpresarial.vincularEmpresa\" data-action=\"vincular-empresa-grupo\" data-sensitive />\n                  <div>\n                    <p className=\"text-sm font-medium\">{empresa.razao_social}</p>\n                    <p className=\"text-xs text-slate-500\">{empresa.cnpj}</p>\n",
        "after": "            {empresasDoGrupo.map((empresa) => (\n              <div key={empresa.id} className=\"flex items-center justify-between p-2 hover:bg-slate-50 rounded\">\n                <div className=\"flex items-center gap-2\">\n                  <input type=\"checkbox\" checked={(formData.empresas_ids || []).includes(empresa.id)} onChange={() => toggleEmpresa(empresa.id)} disabled={!podeSalvar || isHttpBackendMode} className=\"w-4 h-4\" data-permission=\"Cadastros.GrupoEmpresarial.vincularEmpresa\" data-action=\"vincular-empresa-grupo\" data-sensitive />\n                  <div>\n                    <p className=\"text-sm font-medium\">{empresa.razao_social}</p>\n                    <p className=\"text-xs text-slate-500\">{empresa.cnpj}</p>\n"
      },
      {
        "before": "              </div>\n            ))}\n\n            {empresasDoGrupo.length === 0 && (\n              <p className=\"text-sm text-slate-500 text-center py-4\">\n                {isErrorEmpresas\n                  ? 'Contagem de empresas indisponível (erro de carga ≠ zero).'\n                  : 'Nenhuma empresa cadastrada'}\n              </p>\n",
        "after": "              </div>\n            ))}\n\n            {(empresasLoading || isErrorEmpresas || empresasDoGrupo.length === 0) && (\n              <p className=\"text-sm text-slate-500 text-center py-4\">\n                {!contextLoading && !empresasContextReady ? 'Contexto de Grupo indisponivel. Reabra o cadastro.' : empresasLoading ? 'Carregando empresas vinculadas...' : isErrorEmpresas\n                  ? 'Contagem de empresas indisponível (erro de carga ≠ zero).'\n                  : 'Nenhuma empresa cadastrada'}\n              </p>\n"
      },
      {
        "before": "          <Label>Governanca Consolidada</Label>\n          <p className=\"text-xs text-slate-500\">Sincroniza Plano de Contas entre empresas</p>\n        </div>\n        <Switch checked={formData.governanca_consolidada} onCheckedChange={(v) => setFormData({ ...formData, governanca_consolidada: v })} disabled={!podeSalvar} data-permission=\"Cadastros.GrupoEmpresarial.governanca\" data-action=\"alternar-governanca-grupo\" data-sensitive />\n      </div>\n\n      <Badge className=\"bg-blue-100 text-blue-700\">\n        <Network className=\"w-3 h-3 mr-1\" />\n        Score Integracao ERP: {formData.score_integracao_erp}% (calculado por IA)\n      </Badge>\n\n      <div className=\"flex justify-end gap-3 pt-4 border-t\">\n        {dadosIniciais && (\n          <>\n            <Button type=\"button\" variant=\"outline\" onClick={handleAlternarStatus} disabled={!podeEditar} data-permission=\"Cadastros.GrupoEmpresarial.alterarStatus\" data-sensitive className={formData.status === \"Ativo\" ? \"border-orange-300 text-orange-700\" : \"border-green-300 text-green-700\"}>\n              {formData.status === \"Ativo\" ? (\n                <><PowerOff className=\"w-4 h-4 mr-2\" />Inativar</>\n              ) : (\n",
        "after": "          <Label>Governanca Consolidada</Label>\n          <p className=\"text-xs text-slate-500\">Sincroniza Plano de Contas entre empresas</p>\n        </div>\n        <Switch checked={formData.governanca_consolidada} onCheckedChange={(v) => setFormData({ ...formData, governanca_consolidada: v })} disabled={!podeSalvar || isHttpBackendMode} data-permission=\"Cadastros.GrupoEmpresarial.governanca\" data-action=\"alternar-governanca-grupo\" data-sensitive />\n      </div>\n\n      {!isHttpBackendMode && <Badge className=\"bg-blue-100 text-blue-700\">\n        <Network className=\"w-3 h-3 mr-1\" />\n        Score Integracao ERP: {formData.score_integracao_erp}% (calculado por IA)\n      </Badge>}\n\n      <div className=\"flex justify-end gap-3 pt-4 border-t\">\n        {dadosIniciais && (\n          <>\n            <Button type=\"button\" variant=\"outline\" onClick={handleAlternarStatus} disabled={!podeEditar || isHttpBackendMode} data-permission=\"Cadastros.GrupoEmpresarial.alterarStatus\" data-sensitive className={formData.status === \"Ativo\" ? \"border-orange-300 text-orange-700\" : \"border-green-300 text-green-700\"}>\n              {formData.status === \"Ativo\" ? (\n                <><PowerOff className=\"w-4 h-4 mr-2\" />Inativar</>\n              ) : (\n"
      },
      {
        "before": "            </Button>\n          </>\n        )}\n        <Button type=\"submit\" disabled={isSubmitting || !podeSalvar} data-permission=\"Cadastros.GrupoEmpresarial.salvar\" data-action=\"salvar-grupo-empresarial\" data-sensitive>\n          {isSubmitting && <Loader2 className=\"w-4 h-4 mr-2 animate-spin\" />}\n          {dadosIniciais ? \"Atualizar Grupo\" : \"Criar Grupo\"}\n        </Button>\n",
        "after": "            </Button>\n          </>\n        )}\n        <Button type=\"submit\" disabled={isSubmitting || !podeSalvar} data-permission=\"Cadastros.Organizacional.editar\" data-action=\"salvar-grupo-empresarial\" data-sensitive>\n          {isSubmitting && <Loader2 className=\"w-4 h-4 mr-2 animate-spin\" />}\n          {dadosIniciais ? \"Atualizar Grupo\" : \"Criar Grupo\"}\n        </Button>\n"
      }
    ]
  },
  "src/components/cadastros/EmpresaForm.jsx": {
    "baseline": "259cfa15e5e4781a01c0df91c59b316e1ad69e7748db638300af861138d4e2fa",
    "hunks": [
      {
        "before": "﻿import React, { useEffect, useState } from \"react\";\nimport { Input } from \"@/components/ui/input\";\nimport useCadastroRecordState from './useCadastroRecordState';\nimport { Label } from \"@/components/ui/label\";\nimport { Button } from \"@/components/ui/button\";\nimport { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from \"@/components/ui/select\";\n",
        "after": "﻿import React, { useEffect, useState } from \"react\";\nimport { Input } from \"@/components/ui/input\";\nimport { useRef } from 'react';\nimport { isHttpBackendMode } from '@/api/base44Client';\nimport useCadastroRecordState from './useCadastroRecordState';\nimport CadastroCodigoRegistroField from './CadastroCodigoRegistroField';\nimport CertificadoA1Panel from '../fiscal/CertificadoA1Panel';\nimport useCertificadoA1 from '../fiscal/useCertificadoA1';\nimport { useQueryClient } from '@tanstack/react-query';\nimport { Label } from \"@/components/ui/label\";\nimport { Button } from \"@/components/ui/button\";\nimport { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from \"@/components/ui/select\";\n"
      },
      {
        "before": "  return {\n    ...EMPRESA_FORM_DEFAULTS,\n    ...src,\n    certificado_digital: {\n      ...EMPRESA_FORM_DEFAULTS.certificado_digital,\n      ...(src.certificado_digital && typeof src.certificado_digital === \"object\" ? src.certificado_digital : {}),\n",
        "after": "  return {\n    ...EMPRESA_FORM_DEFAULTS,\n    ...src,\n    regime_tributario: Array.isArray(src.supported_fields)\n      ? (src.regime_tributario ?? '') : (src.regime_tributario ?? EMPRESA_FORM_DEFAULTS.regime_tributario),\n    certificado_digital: {\n      ...EMPRESA_FORM_DEFAULTS.certificado_digital,\n      ...(src.certificado_digital && typeof src.certificado_digital === \"object\" ? src.certificado_digital : {}),\n"
      },
      {
        "before": "  const { canCreate, canEdit, hasPermission, hasPermissionKey } = usePermissions();\n  const { empresaAtual, grupoAtual } = useContextoVisual();\n  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || dadosIniciais?.group_id || null;\n  const contextoValido = Boolean(empresaAtual?.id || groupId || dadosIniciais?.empresa_id || dadosIniciais?.group_id);\n  const permCheckers = { hasPermission, canCreate, canEdit };\n  const podeCriar = hasCadastroEntityPermission(\"Empresa\", \"criar\", permCheckers);\n",
        "after": "  const { canCreate, canEdit, hasPermission, hasPermissionKey } = usePermissions();\n  const { empresaAtual, grupoAtual } = useContextoVisual();\n  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || dadosIniciais?.group_id || null;\n  const queryClient = useQueryClient();\n  const vault = useCertificadoA1({ groupId, empresaId: dadosIniciais?.id });\n  const contextoValido = Boolean(empresaAtual?.id || groupId || dadosIniciais?.empresa_id || dadosIniciais?.group_id);\n  const permCheckers = { hasPermission, canCreate, canEdit };\n  const podeCriar = hasCadastroEntityPermission(\"Empresa\", \"criar\", permCheckers);\n"
      },
      {
        "before": "    ? \"Cadastros.Organizacional.editar\"\n    : \"Cadastros.Organizacional.criar\";\n  const permissaoCertificado = \"Cadastros.Empresa.Certificado.editar\";\n  const podeEditarCertificado = podeSalvar && hasPermissionKey(permissaoCertificado);\n  const saveBlocked = Boolean(isLoadingRecord || loadIncomplete);\n  const [formData, setFormData] = useCadastroRecordState(mergeEmpresaFormData(dadosIniciais), JSON.stringify([\n    dadosIniciais?.id ?? null, dadosIniciais?.updated_date ?? null,\n    dadosIniciais?.razao_social, dadosIniciais?.cnpj, dadosIniciais?.nome_fantasia,\n    grupoAtual?.id ?? null, empresaAtual?.id ?? null,\n  ]));\n",
        "after": "    ? \"Cadastros.Organizacional.editar\"\n    : \"Cadastros.Organizacional.criar\";\n  const permissaoCertificado = \"Cadastros.Empresa.Certificado.editar\";\n  const podeEditarCertificado = !isHttpBackendMode && podeSalvar && hasPermissionKey(permissaoCertificado);\n  const saveBlocked = Boolean(isLoadingRecord || loadIncomplete);\n  const podeEditarFiscal = podeSalvar && (!isHttpBackendMode || hasPermission('Fiscal', 'tabelas_fiscais', 'editar'));\n  const fiscalPermission = isHttpBackendMode ? 'Fiscal.tabelas_fiscais.editar' : permissaoFormulario;\n  const supportsIE = !isHttpBackendMode || dadosIniciais?.supported_fields?.includes('inscricao_estadual');\n  const supportsRegime = !isHttpBackendMode || dadosIniciais?.supported_fields?.includes('regime_tributario');\n  const persistBusy = useRef(false);\n  const [formData, setFormData] = useCadastroRecordState(mergeEmpresaFormData(dadosIniciais), JSON.stringify([\n    dadosIniciais?.id ?? null, dadosIniciais?.version ?? dadosIniciais?.updated_at ?? dadosIniciais?.updated_date ?? null,\n    dadosIniciais?.inscricao_estadual, dadosIniciais?.regime_tributario, dadosIniciais?.supported_fields,\n    dadosIniciais?.razao_social, dadosIniciais?.cnpj, dadosIniciais?.nome_fantasia,\n    grupoAtual?.id ?? null, empresaAtual?.id ?? null,\n  ]));\n"
      },
      {
        "before": "      nome_fantasia: sanitizeText(formData.nome_fantasia, 180),\n      nome: sanitizeText(formData.nome_fantasia || formData.razao_social, 180),\n      cnpj: sanitizeDocument(formData.cnpj, 32),\n      inscricao_estadual: sanitizeDocument(formData.inscricao_estadual, 32),\n      regime_tributario: sanitizeText(formData.regime_tributario, 80),\n      tipo: sanitizeText(formData.tipo, 40),\n      status: sanitizeText(formData.status, 40),\n",
        "after": "      nome_fantasia: sanitizeText(formData.nome_fantasia, 180),\n      nome: sanitizeText(formData.nome_fantasia || formData.razao_social, 180),\n      cnpj: sanitizeDocument(formData.cnpj, 32),\n      inscricao_estadual: formData.inscricao_estadual === dadosIniciais?.inscricao_estadual\n        ? dadosIniciais?.inscricao_estadual : sanitizeDocument(formData.inscricao_estadual, 40),\n      regime_tributario: sanitizeText(formData.regime_tributario, 80),\n      tipo: sanitizeText(formData.tipo, 40),\n      status: sanitizeText(formData.status, 40),\n"
      },
      {
        "before": "  };\n\n  const handleSubmit = async () => {\n    if (saveBlocked) {\n      toast.error(\"Aguarde o carregamento completo do registro antes de salvar.\");\n      return;\n",
        "after": "  };\n\n  const handleSubmit = async () => {\n    if (persistBusy.current) return;\n    if (saveBlocked) {\n      toast.error(\"Aguarde o carregamento completo do registro antes de salvar.\");\n      return;\n"
      },
      {
        "before": "      toast.error(\"Razao Social e CNPJ sao obrigatorios.\");\n      return;\n    }\n    onSubmit(payload);\n  };\n\n  const formContent = (\n",
        "after": "      toast.error(\"Razao Social e CNPJ sao obrigatorios.\");\n      return;\n    }\n    persistBusy.current = true;\n    try { await onSubmit(payload); }\n    catch (error) { toast.error(error.message || 'Falha ao salvar empresa.'); }\n    finally { persistBusy.current = false; }\n  };\n\n  const formContent = (\n"
      },
      {
        "before": "          </AlertDescription>\n        </Alert>\n      )}\n      {dadosIniciais?.id && (\n        <div className=\"rounded border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600\">\n          <span className=\"font-medium\">ID do cadastro (somente leitura): </span>\n          <code className=\"break-all select-text\">{dadosIniciais.id}</code>\n        </div>\n      )}\n      <div className=\"grid grid-cols-2 gap-4\">\n        <div>\n          <Label>Razao Social *</Label>\n",
        "after": "          </AlertDescription>\n        </Alert>\n      )}\n      <CadastroCodigoRegistroField value={dadosIniciais?.codigo} hasId={Boolean(dadosIniciais?.id)} entityId={dadosIniciais?.id} action=\"codigo-registro-empresa\" />\n      <div className=\"grid grid-cols-2 gap-4\">\n        <div>\n          <Label>Razao Social *</Label>\n"
      },
      {
        "before": "\n        <div>\n          <Label>Inscricao Estadual</Label>\n          <Input value={formData.inscricao_estadual} onChange={(e) => setFormData({ ...formData, inscricao_estadual: e.target.value })} disabled={!podeSalvar || saveBlocked} data-permission={permissaoFormulario} data-action=\"editar-inscricao-estadual-empresa\" data-sensitive />\n        </div>\n      </div>\n\n      <div>\n        <Label>Regime Tributario</Label>\n        <Select value={formData.regime_tributario} onValueChange={(v) => setFormData({ ...formData, regime_tributario: v })} disabled={!podeSalvar || saveBlocked}>\n          <SelectTrigger data-permission={permissaoFormulario} data-action=\"selecionar-regime-tributario-empresa\" data-sensitive>\n            <SelectValue />\n          </SelectTrigger>\n          <SelectContent>\n",
        "after": "\n        <div>\n          <Label>Inscricao Estadual</Label>\n          <Input value={formData.inscricao_estadual || ''} onChange={(e) => setFormData({ ...formData, inscricao_estadual: e.target.value })} disabled={!podeEditarFiscal || saveBlocked || !supportsIE} data-permission={fiscalPermission} data-action=\"editar-inscricao-estadual-empresa\" data-sensitive />\n        </div>\n      </div>\n\n      <div>\n        <Label>Regime Tributario</Label>\n        <Select value={formData.regime_tributario} onValueChange={(v) => setFormData({ ...formData, regime_tributario: v })} disabled={!podeEditarFiscal || saveBlocked || !supportsRegime}>\n          <SelectTrigger data-permission={fiscalPermission} data-action=\"selecionar-regime-tributario-empresa\" data-sensitive>\n            <SelectValue />\n          </SelectTrigger>\n          <SelectContent>\n"
      },
      {
        "before": "\n      <div className=\"p-4 bg-amber-50 rounded border border-amber-200\">\n        <h4 className=\"font-semibold mb-3\">Certificado Digital</h4>\n        {!podeEditarCertificado && (\n          <p className=\"text-xs text-amber-800 mb-3\">\n            Edicao de certificado exige permissao especifica. Alteracoes nesta secao estao bloqueadas.\n",
        "after": "\n      <div className=\"p-4 bg-amber-50 rounded border border-amber-200\">\n        <h4 className=\"font-semibold mb-3\">Certificado Digital</h4>\n        {isHttpBackendMode ? <>\n          <CertificadoA1Panel key={vault.panelKey} scope={vault.a1Scope} metadata={vault.certificate}\n            ready={vault.certificateQuery.isSuccess && !vault.certificateQuery.isFetching}\n            onUploaded={() => queryClient.invalidateQueries({ queryKey: vault.certificateQueryKey })} />\n          {!vault.scopeMatches && <p role=\"status\" className=\"text-xs text-amber-800\">Contexto da empresa indisponivel para o certificado.</p>}\n          {vault.scopeMatches && !vault.allowed && <p role=\"status\" className=\"text-xs text-amber-800\">Sem permissao para certificados.</p>}\n          {vault.scopeMatches && vault.allowed && vault.certificateQuery.isError && <p role=\"alert\" className=\"text-xs text-red-700\">Cofre A1 indisponivel. Nenhum envio confirmado.</p>}\n        </> : <>\n        {!podeEditarCertificado && (\n          <p className=\"text-xs text-amber-800 mb-3\">\n            Edicao de certificado exige permissao especifica. Alteracoes nesta secao estao bloqueadas.\n"
      },
      {
        "before": "            </AlertDescription>\n          </Alert>\n        )}\n      </div>\n\n      <div className=\"flex justify-end gap-3 pt-4 border-t\">\n",
        "after": "            </AlertDescription>\n          </Alert>\n        )}\n        </>}\n      </div>\n\n      <div className=\"flex justify-end gap-3 pt-4 border-t\">\n"
      }
    ]
  },
  "src/components/cadastros/VisualizadorUniversalEntidadeV24.jsx": {
    "baseline": "41b81b733b08e16edd6d1a393ccbeb67e00670f8d8b77c597c882e64c8d85799",
    "hunks": [
      {
        "before": "import { buildOrganizacionalPatch } from '@/api/organizacionalHttp';\nimport { readErpHttpSession, HTTP_CONTEXT_CHANGED } from '@/api/erpHttpSession';\nimport { useQuery, useQueryClient } from \"@tanstack/react-query\";\nimport {\n",
        "after": "import { buildOrganizacionalPatch } from '@/api/organizacionalHttp';\nimport { readErpHttpSession, HTTP_CONTEXT_CHANGED } from '@/api/erpHttpSession';\nimport { fornecedorReadApi } from '@/api/httpApiClient';\nimport { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';\nimport { useQuery, useQueryClient } from \"@tanstack/react-query\";\nimport {\n"
      },
      {
        "before": "  const ENTITY   = nomeEntidade || entityName || \"\";\n  const TITULO   = tituloDisplay || ENTITY;\n  const FormComponent = FormComponentProp || DEFAULT_FORM_COMPONENTS[ENTITY] || null;\n  const _camposPrincipais = camposPrincipais || [];\n  const _extraColors      = extraColors || {};\n",
        "after": "  const ENTITY   = nomeEntidade || entityName || \"\";\n  const TITULO   = tituloDisplay || ENTITY;\n  const fornecedorHttp = ENTITY === \"Fornecedor\" && isHttpBackendMode && import.meta.env.VITE_ERP_HTTP_FORNECEDOR_READ === 'true';\n  const FormComponent = fornecedorHttp ? null : (FormComponentProp || DEFAULT_FORM_COMPONENTS[ENTITY] || null);\n  const _camposPrincipais = camposPrincipais || [];\n  const _extraColors      = extraColors || {};\n"
      },
      {
        "before": "  const clienteFonteLocal = clienteHttpSemPiloto || clienteFonteLocalOnly;\n  const clientePilotoHttpOff = clienteHttpSemPiloto;\n  const permCheckers = { hasPermission, canCreate, canEdit, canDelete, isLoading: permissionsLoading };\n  const canViewCadastro = hasCadastroEntityPermission(ENTITY, \"visualizar\", permCheckers);\n  const canCreateCadastro = hasCadastroEntityPermission(ENTITY, \"criar\", permCheckers);\n  const canEditCadastro = hasCadastroEntityPermission(ENTITY, \"editar\", permCheckers);\n  const canDeleteCadastro = hasCadastroEntityPermission(ENTITY, \"excluir\", permCheckers);\n  // Tenant masters: gate efetivo é Cadastros.Organizacional (não Cadastros.Empresa.*).\n  // data-permission do Button/Input deve espelhar o mesmo gate — senão busca/+ Novo ficam \"Acesso negado\".\n",
        "after": "  const clienteFonteLocal = clienteHttpSemPiloto || clienteFonteLocalOnly;\n  const clientePilotoHttpOff = clienteHttpSemPiloto;\n  const permCheckers = {\n    hasPermission,\n    canCreate: fornecedorHttp ? null : canCreate,\n    canEdit: fornecedorHttp ? null : canEdit,\n    canDelete: fornecedorHttp ? null : canDelete,\n    isLoading: permissionsLoading,\n  };\n  const canViewCadastro = hasCadastroEntityPermission(ENTITY, \"visualizar\", permCheckers);\n  const canCreateCadastro = hasCadastroEntityPermission(ENTITY, \"criar\", permCheckers);\n  const canEditCadastro = hasCadastroEntityPermission(ENTITY, \"editar\", permCheckers);\n  const canDeleteCadastro = hasCadastroEntityPermission(ENTITY, \"excluir\", permCheckers);\n  const [supplierEpoch, setSupplierEpoch] = useState(0);\n  const [supplierDetail, setSupplierDetail] = useState(null);\n  const supplierSession = fornecedorHttp ? readErpHttpSession() : null;\n  const supplierMatches = Boolean(supplierSession?.actorId && supplierSession.groupId === groupId &&\n    (supplierSession.empresaId || null) === empresaId);\n  const supplierScope = JSON.stringify([supplierSession?.actorId, groupId, empresaId, supplierEpoch]);\n  const assertSupplierScope = () => {\n    const current = readErpHttpSession();\n    if (!supplierMatches || !current?.token || current.token !== supplierSession?.token ||\n        current.actorId !== supplierSession?.actorId || current.groupId !== groupId ||\n        (current.empresaId || null) !== empresaId) throw new Error('CONTEXT_CHANGED');\n  };\n  useEffect(() => {\n    if (!fornecedorHttp) return;\n    const reset = () => { setSupplierEpoch(value => value + 1); setSupplierDetail(null); };\n    window.addEventListener(HTTP_CONTEXT_CHANGED, reset);\n    return () => window.removeEventListener(HTTP_CONTEXT_CHANGED, reset);\n  }, [fornecedorHttp]);\n  const showSupplierDetail = fornecedorHttp && supplierMatches && canViewCadastro && supplierDetail?.scope === supplierScope;\n  const supplierDetailQuery = useQuery({\n    queryKey: ['fornecedor-http-detalhe', supplierScope, supplierDetail?.id],\n    enabled: Boolean(showSupplierDetail && supplierDetail?.id),\n    queryFn: ({ signal }) => {\n      assertSupplierScope();\n      return fornecedorReadApi.get(supplierDetail.id, { signal });\n    },\n    retry: false,\n    gcTime: 0,\n  });\n  // Tenant masters: gate efetivo é Cadastros.Organizacional (não Cadastros.Empresa.*).\n  // data-permission do Button/Input deve espelhar o mesmo gate — senão busca/+ Novo ficam \"Acesso negado\".\n"
      },
      {
        "before": "\n  const COLUMNS = useMemo(function() {\n    if (columns && columns.length > 0) return columns;\n    const FIELD_LABELS = {\n",
        "after": "\n  const COLUMNS = useMemo(function() {\n    if (fornecedorHttp) return [\n      { field: \"codigo\", label: \"Código\", sortable: false },\n      { field: \"nome\", label: \"Nome\", sortable: false },\n      { field: \"razao_social\", label: \"Razão social\", sortable: false },\n      { field: \"nome_fantasia\", label: \"Nome fantasia\", sortable: false },\n      { field: \"status\", label: \"Status\", sortable: false },\n    ];\n    if (columns && columns.length > 0) return columns;\n    const FIELD_LABELS = {\n"
      },
      {
        "before": "    }\n    return [{ field: \"nome\", label: \"Nome\", sortable: true }, { field: \"status\", label: \"Status\", sortable: false }];\n  }, [JSON.stringify(columns), JSON.stringify(_camposPrincipais)]);\n\n  // ── estado ──────────────────────────────────────────────────────────────────\n",
        "after": "    }\n    return [{ field: \"nome\", label: \"Nome\", sortable: true }, { field: \"status\", label: \"Status\", sortable: false }];\n  }, [JSON.stringify(columns), JSON.stringify(_camposPrincipais), fornecedorHttp]);\n\n  // ── estado ──────────────────────────────────────────────────────────────────\n"
      },
      {
        "before": "\n  // Contagem — erro ≠ zero; loading ≠ 0: total desconhecido até number validado (Codex P1 a9948387).\n  const { counts, isLoading: countsLoading, countsUnavailable } = useEntityCounts(ENTITY ? [ENTITY] : []);\n  const rawEntityCount = counts && Object.prototype.hasOwnProperty.call(counts, ENTITY)\n    ? counts[ENTITY]\n",
        "after": "\n  // Contagem — erro ≠ zero; loading ≠ 0: total desconhecido até number validado (Codex P1 a9948387).\n  const { counts, isLoading: countsLoading, countsUnavailable: legacyCountsUnavailable } = useEntityCounts(ENTITY && !fornecedorHttp ? [ENTITY] : []);\n  const countsUnavailable = fornecedorHttp || legacyCountsUnavailable;\n  const rawEntityCount = counts && Object.prototype.hasOwnProperty.call(counts, ENTITY)\n    ? counts[ENTITY]\n"
      },
      {
        "before": "\n  const queryKey = useMemo(\n    function() { return [\"viz-v33\", ENTITY, sortField, sortDir, page, pageSize, debouncedSearch, empresaId, groupId]; },\n    [ENTITY, sortField, sortDir, page, pageSize, debouncedSearch, empresaId, groupId]\n  );\n  const visibleScope = JSON.stringify([ENTITY, groupId, empresaId, debouncedSearch]);\n  // Limpa cache no render ao trocar tenant/busca — evita um frame com linhas do contexto anterior.\n  if (lastGoodScope.current !== visibleScope) {\n",
        "after": "\n  const queryKey = useMemo(\n    function() {\n      const legacyKey = [\"viz-v33\", ENTITY, sortField, sortDir, page, pageSize, debouncedSearch, empresaId, groupId];\n      return fornecedorHttp ? [...legacyKey, supplierScope] : legacyKey;\n    },\n    [ENTITY, sortField, sortDir, page, pageSize, debouncedSearch, empresaId, groupId, fornecedorHttp, supplierScope]\n  );\n  const visibleScope = JSON.stringify([ENTITY, groupId, empresaId, debouncedSearch, fornecedorHttp ? supplierScope : null]);\n  // Limpa cache no render ao trocar tenant/busca — evita um frame com linhas do contexto anterior.\n  if (lastGoodScope.current !== visibleScope) {\n"
      },
      {
        "before": "  const { data: rawItems, isFetching, isError, status } = useQuery({\n    queryKey: queryKey,\n    queryFn: async function() {\n      if (!ENTITY) return [];\n      const res = await base44.functions.invoke(\"entityListSorted\", {\n        entityName: ENTITY,\n",
        "after": "  const { data: rawItems, isFetching, isError, status } = useQuery({\n    queryKey: queryKey,\n    queryFn: async function({ signal }) {\n      if (!ENTITY) return [];\n      if (fornecedorHttp) {\n        assertSupplierScope();\n        const result = await fornecedorReadApi.list({ search: debouncedSearch?.trim(), limit: pageSize, offset: skip, signal });\n        if (!Array.isArray(result?.items) || typeof result.hasMore !== 'boolean') throw new Error('FORNECEDOR_PAGE_INVALID');\n        return result;\n      }\n      const res = await base44.functions.invoke(\"entityListSorted\", {\n        entityName: ENTITY,\n"
      },
      {
        "before": "    refetchOnMount: 'always',\n    placeholderData: function(prev, previousQuery) {\n      return getScopedCadastroPlaceholder(prev, previousQuery?.queryKey, queryKey);\n    },\n    // HTTP + Cliente sem piloto: não consultar store local (evita lista vazia como “sucesso”).\n    enabled: !!ENTITY && contextoValido && canViewCadastro && !clienteHttpSemPiloto,\n  });\n\n  // items: estabilidade total — nunca desaparece durante sort/paginação/exclusão\n  const items = useMemo(function() {\n    const arr = Array.isArray(rawItems) ? rawItems : [];\n    if (arr.length > 0) {\n",
        "after": "    refetchOnMount: 'always',\n    placeholderData: function(prev, previousQuery) {\n      if (fornecedorHttp) return undefined;\n      return getScopedCadastroPlaceholder(prev, previousQuery?.queryKey, queryKey);\n    },\n    // HTTP + Cliente sem piloto: não consultar store local (evita lista vazia como “sucesso”).\n    enabled: !!ENTITY && contextoValido && canViewCadastro && !clienteHttpSemPiloto && (!fornecedorHttp || supplierMatches),\n  });\n\n  // items: estabilidade total — nunca desaparece durante sort/paginação/exclusão\n  const items = useMemo(function() {\n    if (fornecedorHttp) return supplierMatches && canViewCadastro && Array.isArray(rawItems?.items) ? rawItems.items : [];\n    const arr = Array.isArray(rawItems) ? rawItems : [];\n    if (arr.length > 0) {\n"
      },
      {
        "before": "    lastGoodData.current = [];\n    return [];\n  }, [rawItems, isFetching, isError, status]);\n\n  // Reset do cache quando muda de entidade, empresa, grupo ou busca\n",
        "after": "    lastGoodData.current = [];\n    return [];\n  }, [rawItems, isFetching, isError, status, fornecedorHttp, supplierMatches, canViewCadastro]);\n\n  // Reset do cache quando muda de entidade, empresa, grupo ou busca\n"
      },
      {
        "before": "                      </button>\n                    )}\n                    {FormComponent && (\n                      <button\n",
        "after": "                      </button>\n                    )}\n                    {fornecedorHttp && (\n                      <button type=\"button\" title=\"Visualizar fornecedor\" aria-label=\"Visualizar fornecedor\"\n                        onClick={e => { e.stopPropagation(); setSupplierDetail({ id: item.id, scope: supplierScope }); }}\n                        className=\"h-7 w-7 flex items-center justify-center rounded-sm text-slate-600 hover:bg-blue-50\">\n                        <Eye className=\"w-3.5 h-3.5\" />\n                      </button>\n                    )}\n                    {FormComponent && (\n                      <button\n"
      },
      {
        "before": "        </select>\n\n        <select\n          value={sortField + \"|\" + sortDir}\n          onChange={function(e) { handleSortDropdown(e.target.value); }}\n",
        "after": "        </select>\n\n        {!fornecedorHttp && <select\n          value={sortField + \"|\" + sortDir}\n          onChange={function(e) { handleSortDropdown(e.target.value); }}\n"
      },
      {
        "before": "              ];\n            })}\n        </select>\n\n        <button\n",
        "after": "              ];\n            })}\n        </select>}\n\n        <button\n"
      },
      {
        "before": "        </div>\n      )}\n      {/* Paginação */}\n      <div className=\"flex items-center justify-between text-xs text-slate-500 shrink-0 flex-wrap gap-1\">\n",
        "after": "        </div>\n      )}\n      {fornecedorHttp && !supplierMatches && (\n        <p role=\"alert\" className=\"text-sm text-amber-800\">Aguarde a confirmação do contexto para consultar fornecedores.</p>\n      )}\n      {/* Paginação */}\n      <div className=\"flex items-center justify-between text-xs text-slate-500 shrink-0 flex-wrap gap-1\">\n"
      },
      {
        "before": "            type=\"button\"\n            onClick={function() { setPage(function(p) { return p + 1; }); }}\n            disabled={items.length < pageSize || isFetching}\n            className=\"h-7 px-2 border border-slate-200 rounded-sm bg-white hover:bg-slate-50 disabled:opacity-40\"\n            data-action={`Cadastros.${ENTITY}.proxima-pagina`}\n",
        "after": "            type=\"button\"\n            onClick={function() { setPage(function(p) { return p + 1; }); }}\n            disabled={(fornecedorHttp ? !rawItems?.hasMore : items.length < pageSize) || isFetching}\n            className=\"h-7 px-2 border border-slate-200 rounded-sm bg-white hover:bg-slate-50 disabled:opacity-40\"\n            data-action={`Cadastros.${ENTITY}.proxima-pagina`}\n"
      },
      {
        "before": "      </div>\n\n      {/* Modal formulário */}\n      {FormComponent && showForm && (\n",
        "after": "      </div>\n\n      {showSupplierDetail && (\n        <Dialog open onOpenChange={open => { if (!open) setSupplierDetail(null); }}>\n          <DialogContent>\n            <DialogHeader><DialogTitle>Fornecedor</DialogTitle></DialogHeader>\n            {supplierDetailQuery.isPending && <span>Carregando...</span>}\n            {supplierDetailQuery.isError && <p role=\"alert\">Não foi possível consultar o fornecedor.</p>}\n            {supplierDetailQuery.data && (\n              <dl className=\"grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm\">\n                {[[\"codigo\", \"Código\"], [\"nome\", \"Nome\"], [\"razao_social\", \"Razão social\"],\n                  [\"nome_fantasia\", \"Nome fantasia\"], [\"status\", \"Status\"]].map(([field, label]) => (\n                  <React.Fragment key={field}>\n                    <dt className=\"text-slate-500\">{label}</dt>\n                    <dd className=\"min-w-0 break-words\">{supplierDetailQuery.data[field] || \"—\"}</dd>\n                  </React.Fragment>\n                ))}\n              </dl>\n            )}\n          </DialogContent>\n        </Dialog>\n      )}\n      {/* Modal formulário */}\n      {FormComponent && showForm && (\n"
      },
      {
        "before": " */\nimport React, { useState, useEffect, useCallback, useMemo, useRef } from \"react\";\nimport { useQuery, useQueryClient } from \"@tanstack/react-query\";\nimport {\n",
        "after": " */\nimport React, { useState, useEffect, useCallback, useMemo, useRef } from \"react\";\nimport { buildOrganizacionalPatch } from '@/api/organizacionalHttp';\nimport { readErpHttpSession, HTTP_CONTEXT_CHANGED } from '@/api/erpHttpSession';\nimport { useQuery, useQueryClient } from \"@tanstack/react-query\";\nimport {\n"
      },
      {
        "before": "  const scopeKey = ENTITY + \":\" + (groupId || \"\") + \":\" + (empresaId || \"\");\n  const formScopeRef = useRef(scopeKey);\n  const activeScopeRef = useRef(scopeKey);\n  const previousScopeRef = useRef(scopeKey);\n",
        "after": "  const scopeKey = ENTITY + \":\" + (groupId || \"\") + \":\" + (empresaId || \"\");\n  const formScopeRef = useRef(scopeKey);\n  const organizacionalBusy = useRef(false);\n  const organizacionalEditor = useRef(null);\n  useEffect(() => {\n    const invalidate = () => {\n      if (!organizacionalEditor.current) return;\n      organizacionalEditor.current = null;\n      editRequestRef.current += 1;\n      setShowForm(false);\n      setEditItem(null);\n      setIsSaving(false);\n    };\n    window.addEventListener(HTTP_CONTEXT_CHANGED, invalidate);\n    return () => { window.removeEventListener(HTTP_CONTEXT_CHANGED, invalidate); invalidate(); };\n  }, []);\n  const activeScopeRef = useRef(scopeKey);\n  const previousScopeRef = useRef(scopeKey);\n"
      },
      {
        "before": "  // ── formulário ───────────────────────────────────────────────────────────────\n  const handleCloseForm = useCallback(function(wasSaved) {\n    editRequestRef.current += 1;\n    formScopeRef.current = null;\n",
        "after": "  // ── formulário ───────────────────────────────────────────────────────────────\n  const handleCloseForm = useCallback(function(wasSaved) {\n    organizacionalEditor.current = null;\n    editRequestRef.current += 1;\n    formScopeRef.current = null;\n"
      },
      {
        "before": "  }, [ENTITY, queryClient]);\n\n  const handlePersistSubmit = useCallback(async function(formData) {\n    if (!formData || !ENTITY) return;\n",
        "after": "  }, [ENTITY, queryClient]);\n\n  const organizacionalBinding = organizacionalEditor.current;\n  const handlePersistSubmit = useCallback(async function(formData) {\n    if (!formData || !ENTITY) return;\n"
      },
      {
        "before": "      throw error;\n    }\n    if (formData._action === \"delete\") {\n      if (!canDeleteCadastro) {\n",
        "after": "      throw error;\n    }\n    if (isHttpBackendMode && isTenantMasterEntity(ENTITY)) {\n      if (organizacionalBusy.current) return;\n      if (!editItem?.id || isLoadingEdit || editLoadBlocked || !canEditCadastro || formData._action) {\n        throw new Error('Edicao organizacional indisponivel para este registro/acao.');\n      }\n      const opened = readErpHttpSession();\n      if (!organizacionalBinding || organizacionalEditor.current !== organizacionalBinding\n          || organizacionalBinding.id !== editItem.id || !opened\n          || ['token', 'actorId', 'groupId', 'empresaId', 'scopeType'].some(k => opened[k] !== organizacionalBinding.session?.[k])) {\n        alert('Contexto alterado desde a abertura. Reabra o cadastro.');\n        throw new Error('Editor organizacional obsoleto.');\n      }\n      const generation = editRequestRef.current;\n      let changed = false;\n      const invalidate = () => { changed = true; };\n      const current = () => {\n        const active = readErpHttpSession();\n        return !changed && organizacionalEditor.current === organizacionalBinding && generation === editRequestRef.current && active && opened\n          && ['token', 'actorId', 'groupId', 'empresaId', 'scopeType'].every(k => active[k] === opened[k]);\n      };\n      if (!opened || opened.groupId !== groupId || (opened.empresaId || null) !== (empresaId || null)) throw new Error('Sessao/contexto alterado. Reabra o cadastro.');\n      organizacionalBusy.current = true;\n      window.addEventListener(HTTP_CONTEXT_CHANGED, invalidate);\n      setIsSaving(true);\n      try {\n        const payload = buildOrganizacionalPatch(ENTITY, editItem, formData);\n        if (!current()) throw new Error('Contexto alterado.');\n        await base44.entities[ENTITY].update(editItem.id, payload);\n        // Backend owns the transaction and audit. Never stamp a tenant-master company locally.\n        if (current()) { setIsSaving(false); handleCloseForm(true); }\n      } catch (error) {\n        if (current()) alert('Erro ao salvar: ' + error.message);\n        throw error;\n      } finally {\n        window.removeEventListener(HTTP_CONTEXT_CHANGED, invalidate);\n        organizacionalBusy.current = false;\n        if (current()) setIsSaving(false);\n      }\n      return;\n    }\n    if (formData._action === \"delete\") {\n      if (!canDeleteCadastro) {\n"
      },
      {
        "before": "      setIsSaving(false);\n    }\n  }, [ENTITY, editItem, empresaId, groupId, scopeKey, handleCloseForm, canCreateCadastro, canEditCadastro, canDeleteCadastro, createInContext, updateInContext, deleteInContext, auditCadastroEvent, isLoadingEdit, editLoadBlocked]);\n\n  const handleNewItem = useCallback(function() {\n",
        "after": "      setIsSaving(false);\n    }\n  }, [ENTITY, editItem, empresaId, groupId, scopeKey, handleCloseForm, canCreateCadastro, canEditCadastro, canDeleteCadastro, createInContext, updateInContext, deleteInContext, auditCadastroEvent, isLoadingEdit, editLoadBlocked, organizacionalBinding]);\n\n  const handleNewItem = useCallback(function() {\n"
      },
      {
        "before": "    formScopeRef.current = scopeKey;\n    const request = ++editRequestRef.current;\n    const requestedScope = scopeKey;\n    const stillCurrent = function() {\n",
        "after": "    formScopeRef.current = scopeKey;\n    const request = ++editRequestRef.current;\n    organizacionalEditor.current = isHttpBackendMode && isTenantMasterEntity(ENTITY)\n      ? Object.freeze({ id: item.id, session: Object.freeze({ ...readErpHttpSession() }) }) : null;\n    const requestedScope = scopeKey;\n    const stillCurrent = function() {\n"
      }
    ]
  },
  "tests/cursor-identidade-consolidacao.test.js": {
    "baseline": "cd057ca776052f3ebf282be3383b562ec1afb50440aa594ec08df2251b10d4bd",
    "hunks": [
      {
        "before": "import { perfilPolicyRemainder, perfilViewerRemainder } from './helpers/perfilGateRemainder.js';\nimport { scopeListCacheRemainder } from './helpers/scopeListCacheRemainder.js';\n\n// Coorte ID-only restante (golden e36231b3). Operador/Condicao/MoedaIndice/ContatoB2B\n",
        "after": "import { perfilPolicyRemainder, perfilViewerRemainder } from './helpers/perfilGateRemainder.js';\nimport { scopeListCacheRemainder } from './helpers/scopeListCacheRemainder.js';\nimport { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';\n\n// Coorte ID-only restante (golden e36231b3). Operador/Condicao/MoedaIndice/ContatoB2B\n"
      },
      {
        "before": "  ContatoB2B: 'contatoBoundId',\n};\nconst read = path => readFileSync(path, 'utf8').replace(/\\r\\n/g, '\\n');\nconst head = path => execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:${path}`], { encoding: 'utf8' }).replace(/\\r\\n/g, '\\n');\nconst tree = (path, source) => ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);\n",
        "after": "  ContatoB2B: 'contatoBoundId',\n};\nconst read = path => {\n  const source = readFileSync(path, 'utf8').replace(/\\r\\n/g, '\\n');\n  return organizacionalSourceForPath(path, source);\n};\nconst head = path => execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:${path}`], { encoding: 'utf8' }).replace(/\\r\\n/g, '\\n');\nconst tree = (path, source) => ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);\n"
      }
    ]
  },
  "tests/perfil-pedido-contract-reconciliation.test.js": {
    "baseline": "815c07900ca354437132fae6754486e7ae4ac5ad27b9c2743913dc4301aff278",
    "hunks": [
      {
        "before": "  const cadastroPerm = evaluate(vars.get('cadastroPerm').getText(ast), { ENTITY: 'PerfilAcesso', getCadastroEntityPermissionKey });\n  for (const action of ['criar', 'editar', 'excluir']) {\n    const events = [], env = { ENTITY: 'PerfilAcesso', formScopeRef: { current: 'scope' }, scopeKey: 'scope', activeScopeRef: { current: 'scope' },\n      assertCadastroFormScopeCurrent, canCreateCadastro: false, canEditCadastro: false, canDeleteCadastro: false,\n      editItem: action === 'editar' ? { id: 'synthetic-profile' } : null, cadastroPerm,\n",
        "after": "  const cadastroPerm = evaluate(vars.get('cadastroPerm').getText(ast), { ENTITY: 'PerfilAcesso', getCadastroEntityPermissionKey });\n  for (const action of ['criar', 'editar', 'excluir']) {\n    const events = [], env = { isHttpBackendMode: false, ENTITY: 'PerfilAcesso', formScopeRef: { current: 'scope' }, scopeKey: 'scope', activeScopeRef: { current: 'scope' },\n      assertCadastroFormScopeCurrent, canCreateCadastro: false, canEditCadastro: false, canDeleteCadastro: false,\n      editItem: action === 'editar' ? { id: 'synthetic-profile' } : null, cadastroPerm,\n"
      }
    ]
  },
  "tests/cliente-local-batch-preservation.test.js": {
    "baseline": "bc51aedcd15eede90329b6606b68a397f881757f7acb130a706229c74344fa45",
    "hunks": [
      {
        "before": "import assert from 'node:assert/strict';\nimport test from 'node:test';\n",
        "after": "import { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';\nconst readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, readFileSync(file, ...args));\nimport assert from 'node:assert/strict';\nimport test from 'node:test';\n"
      },
      {
        "before": "\ntest('address review PostgreSQL suite is wired to the required database and rejects skipped runs', () => {\n  const runner = readFileSync('server/scripts/runPostgresTests.mjs', 'utf8');\n  assert.match(runner, /\\['LEGACY_ADDRESS_REVIEW', 'tests\\/legacy-address-postgres\\.test\\.ts'\\]/);\n  assert.match(runner, /label === 'LEGACY_ADDRESS_REVIEW' \\? \\{ LEGACY_ADDRESS_PG_TEST_URL: process\\.env\\.DATABASE_URL \\}/);\n",
        "after": "\ntest('address review PostgreSQL suite is wired to the required database and rejects skipped runs', () => {\n  const runner = readOrganizacionalSource('server/scripts/runPostgresTests.mjs', 'utf8');\n  assert.match(runner, /\\['LEGACY_ADDRESS_REVIEW', 'tests\\/legacy-address-postgres\\.test\\.ts'\\]/);\n  assert.match(runner, /label === 'LEGACY_ADDRESS_REVIEW' \\? \\{ LEGACY_ADDRESS_PG_TEST_URL: process\\.env\\.DATABASE_URL \\}/);\n"
      },
      {
        "before": "test('local batch preserves entire prior router and historical guard comparisons', () => {\n  const file = 'server/src/api/router.ts';\n  const source = clienteLocalOperationalRemainder(file, readFileSync(file, 'utf8')).replace(/\\r\\n/g, '\\n');\n  const previous = execFileSync('git', ['show', `64f0dcf2:${file}`], { encoding: 'utf8' }).replace(/\\r\\n/g, '\\n');\n  assert.equal(clienteLocalBatchRemainder(file, source, true), previous);\n",
        "after": "test('local batch preserves entire prior router and historical guard comparisons', () => {\n  const file = 'server/src/api/router.ts';\n  const source = clienteLocalOperationalRemainder(file, readOrganizacionalSource(file, 'utf8')).replace(/\\r\\n/g, '\\n');\n  const previous = execFileSync('git', ['show', `64f0dcf2:${file}`], { encoding: 'utf8' }).replace(/\\r\\n/g, '\\n');\n  assert.equal(clienteLocalBatchRemainder(file, source, true), previous);\n"
      },
      {
        "before": "test('operational address wiring peels only exact additions and retains every ancestral byte', () => {\n  for (const file of ['server/src/api/router.ts', 'src/api/httpApiClient.js', 'src/components/cadastros/CadastroClienteCompleto.jsx']) {\n    const source = readFileSync(file, 'utf8').replace(/\\r\\n/g, '\\n');\n    const previous = execFileSync('git', ['show', `84f820d823e87499b0037b0ea2c75e508369afaf:${file}`], { encoding: 'utf8' }).replace(/\\r\\n/g, '\\n');\n    assert.equal(clienteLocalOperationalRemainder(file, source), previous);\n",
        "after": "test('operational address wiring peels only exact additions and retains every ancestral byte', () => {\n  for (const file of ['server/src/api/router.ts', 'src/api/httpApiClient.js', 'src/components/cadastros/CadastroClienteCompleto.jsx']) {\n    const source = readOrganizacionalSource(file, 'utf8').replace(/\\r\\n/g, '\\n');\n    const previous = execFileSync('git', ['show', `84f820d823e87499b0037b0ea2c75e508369afaf:${file}`], { encoding: 'utf8' }).replace(/\\r\\n/g, '\\n');\n    assert.equal(clienteLocalOperationalRemainder(file, source), previous);\n"
      }
    ]
  },
  "tests/cursor-callback-record-state.test.js": {
    "baseline": "e745dc7bdd022caeb9b444138870c1e6554822286610bc3b72633d797a4656d5",
    "hunks": [
      {
        "before": "import test from 'node:test';\nimport assert from 'node:assert/strict';\n",
        "after": "import { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';\nconst readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, fs.readFileSync(file, ...args));\nimport test from 'node:test';\nimport assert from 'node:assert/strict';\n"
      },
      {
        "before": "}\nconst path = 'src/components/cadastros/useCadastroRecordState.js';\nconst source = fs.readFileSync(path, 'utf8');\nconst ast = parse(path, source);\nconst fn = ast.statements.find(ts.isFunctionDeclaration);\n",
        "after": "}\nconst path = 'src/components/cadastros/useCadastroRecordState.js';\nconst source = readOrganizacionalSource(path, 'utf8');\nconst ast = parse(path, source);\nconst fn = ast.statements.find(ts.isFunctionDeclaration);\n"
      },
      {
        "before": "  const file = `src/components/cadastros/${name}Form.jsx`;\n  // #353: CodigoField autorizado em RotaPadrao/TabelaPreco — remainder restaura pin e36231b3.\n  const after = parse(file, cadastroCodigoRegistroRemainder(file, fs.readFileSync(file, 'utf8')));\n  const before = parse(file, execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:${file}`], { encoding: 'utf8' }));\n  const declarations = tree => find(tree, node => ts.isVariableDeclaration(node)\n",
        "after": "  const file = `src/components/cadastros/${name}Form.jsx`;\n  // #353: CodigoField autorizado em RotaPadrao/TabelaPreco — remainder restaura pin e36231b3.\n  const after = parse(file, cadastroCodigoRegistroRemainder(file, readOrganizacionalSource(file, 'utf8')));\n  const before = parse(file, execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:${file}`], { encoding: 'utf8' }));\n  const declarations = tree => find(tree, node => ts.isVariableDeclaration(node)\n"
      },
      {
        "before": "test('ContatoB2B graduou do pin RecordState para useCadastroReopenOnIdentity com contatoBoundId', () => {\n  const file = 'src/components/cadastros/ContatoB2BForm.jsx';\n  const source = fs.readFileSync(file, 'utf8');\n  assert.equal(names.includes('ContatoB2B'), false);\n  assert.match(source, /useCadastroReopenOnIdentity/);\n",
        "after": "test('ContatoB2B graduou do pin RecordState para useCadastroReopenOnIdentity com contatoBoundId', () => {\n  const file = 'src/components/cadastros/ContatoB2BForm.jsx';\n  const source = readOrganizacionalSource(file, 'utf8');\n  assert.equal(names.includes('ContatoB2B'), false);\n  assert.match(source, /useCadastroReopenOnIdentity/);\n"
      },
      {
        "before": "test('Servico graduou do pin RecordState para useCadastroReopenOnIdentity com servicoBoundId', () => {\n  const file = 'src/components/cadastros/ServicoForm.jsx';\n  const source = fs.readFileSync(file, 'utf8');\n  assert.equal(names.includes('Servico'), false);\n  assert.match(source, /useCadastroReopenOnIdentity/);\n",
        "after": "test('Servico graduou do pin RecordState para useCadastroReopenOnIdentity com servicoBoundId', () => {\n  const file = 'src/components/cadastros/ServicoForm.jsx';\n  const source = readOrganizacionalSource(file, 'utf8');\n  assert.equal(names.includes('Servico'), false);\n  assert.match(source, /useCadastroReopenOnIdentity/);\n"
      },
      {
        "before": "test('TipoFrete graduou do pin RecordState para useCadastroReopenOnIdentity com tipoFreteBoundId', () => {\n  const file = 'src/components/cadastros/TipoFreteForm.jsx';\n  const source = fs.readFileSync(file, 'utf8');\n  assert.equal(names.includes('TipoFrete'), false);\n  assert.match(source, /useCadastroReopenOnIdentity/);\n",
        "after": "test('TipoFrete graduou do pin RecordState para useCadastroReopenOnIdentity com tipoFreteBoundId', () => {\n  const file = 'src/components/cadastros/TipoFreteForm.jsx';\n  const source = readOrganizacionalSource(file, 'utf8');\n  assert.equal(names.includes('TipoFrete'), false);\n  assert.match(source, /useCadastroReopenOnIdentity/);\n"
      },
      {
        "before": "test('SegmentoCliente graduou do pin RecordState para useCadastroReopenOnIdentity com segmentoBoundId', () => {\n  const file = 'src/components/cadastros/SegmentoClienteForm.jsx';\n  const source = fs.readFileSync(file, 'utf8');\n  assert.equal(names.includes('SegmentoCliente'), false);\n  assert.match(source, /useCadastroReopenOnIdentity/);\n",
        "after": "test('SegmentoCliente graduou do pin RecordState para useCadastroReopenOnIdentity com segmentoBoundId', () => {\n  const file = 'src/components/cadastros/SegmentoClienteForm.jsx';\n  const source = readOrganizacionalSource(file, 'utf8');\n  assert.equal(names.includes('SegmentoCliente'), false);\n  assert.match(source, /useCadastroReopenOnIdentity/);\n"
      },
      {
        "before": "test('KitProduto graduou do pin RecordState para useCadastroReopenOnIdentity com kitBoundId', () => {\n  const file = 'src/components/cadastros/KitProdutoForm.jsx';\n  const source = fs.readFileSync(file, 'utf8');\n  assert.equal(names.includes('KitProduto'), false);\n  assert.match(source, /useCadastroReopenOnIdentity/);\n",
        "after": "test('KitProduto graduou do pin RecordState para useCadastroReopenOnIdentity com kitBoundId', () => {\n  const file = 'src/components/cadastros/KitProdutoForm.jsx';\n  const source = readOrganizacionalSource(file, 'utf8');\n  assert.equal(names.includes('KitProduto'), false);\n  assert.match(source, /useCadastroReopenOnIdentity/);\n"
      },
      {
        "before": "test('Filial graduou do pin RecordState para useCadastroReopenOnIdentity com filialBoundId', () => {\n  const file = 'src/components/cadastros/FilialForm.jsx';\n  const source = fs.readFileSync(file, 'utf8');\n  assert.equal(names.includes('Filial'), false);\n  assert.match(source, /useCadastroReopenOnIdentity/);\n",
        "after": "test('Filial graduou do pin RecordState para useCadastroReopenOnIdentity com filialBoundId', () => {\n  const file = 'src/components/cadastros/FilialForm.jsx';\n  const source = readOrganizacionalSource(file, 'utf8');\n  assert.equal(names.includes('Filial'), false);\n  assert.match(source, /useCadastroReopenOnIdentity/);\n"
      },
      {
        "before": "test('CentroResultado graduou do pin RecordState para useCadastroReopenOnIdentity com centroBoundId', () => {\n  const file = 'src/components/cadastros/CentroResultadoForm.jsx';\n  const source = fs.readFileSync(file, 'utf8');\n  assert.equal(names.includes('CentroResultado'), false);\n  assert.match(source, /useCadastroReopenOnIdentity/);\n",
        "after": "test('CentroResultado graduou do pin RecordState para useCadastroReopenOnIdentity com centroBoundId', () => {\n  const file = 'src/components/cadastros/CentroResultadoForm.jsx';\n  const source = readOrganizacionalSource(file, 'utf8');\n  assert.equal(names.includes('CentroResultado'), false);\n  assert.match(source, /useCadastroReopenOnIdentity/);\n"
      },
      {
        "before": "test('JobAgendado graduou do pin RecordState para useCadastroReopenOnIdentity com jobBoundId', () => {\n  const file = 'src/components/cadastros/JobAgendadoForm.jsx';\n  const source = fs.readFileSync(file, 'utf8');\n  assert.equal(names.includes('JobAgendado'), false);\n  assert.match(source, /useCadastroReopenOnIdentity/);\n",
        "after": "test('JobAgendado graduou do pin RecordState para useCadastroReopenOnIdentity com jobBoundId', () => {\n  const file = 'src/components/cadastros/JobAgendadoForm.jsx';\n  const source = readOrganizacionalSource(file, 'utf8');\n  assert.equal(names.includes('JobAgendado'), false);\n  assert.match(source, /useCadastroReopenOnIdentity/);\n"
      },
      {
        "before": "test('RotaPadrao graduou do pin RecordState para useCadastroReopenOnIdentity com rotaBoundId', () => {\n  const file = 'src/components/cadastros/RotaPadraoForm.jsx';\n  const source = fs.readFileSync(file, 'utf8');\n  assert.equal(names.includes('RotaPadrao'), false);\n  assert.match(source, /useCadastroReopenOnIdentity/);\n",
        "after": "test('RotaPadrao graduou do pin RecordState para useCadastroReopenOnIdentity com rotaBoundId', () => {\n  const file = 'src/components/cadastros/RotaPadraoForm.jsx';\n  const source = readOrganizacionalSource(file, 'utf8');\n  assert.equal(names.includes('RotaPadrao'), false);\n  assert.match(source, /useCadastroReopenOnIdentity/);\n"
      },
      {
        "before": "test('CatalogoWeb graduou do pin RecordState para useCadastroReopenOnIdentity com catalogoBoundId', () => {\n  const file = 'src/components/cadastros/CatalogoWebForm.jsx';\n  const source = fs.readFileSync(file, 'utf8');\n  assert.equal(names.includes('CatalogoWeb'), false);\n  assert.match(source, /useCadastroReopenOnIdentity/);\n",
        "after": "test('CatalogoWeb graduou do pin RecordState para useCadastroReopenOnIdentity com catalogoBoundId', () => {\n  const file = 'src/components/cadastros/CatalogoWebForm.jsx';\n  const source = readOrganizacionalSource(file, 'utf8');\n  assert.equal(names.includes('CatalogoWeb'), false);\n  assert.match(source, /useCadastroReopenOnIdentity/);\n"
      },
      {
        "before": "test('Produto keeps the complete initializer and HTTP GET contract; props version cannot overwrite a loaded HTTP draft', () => {\n  const file = 'src/components/cadastros/ProdutoFormV22_Completo.jsx';\n  const after = parse(file, fs.readFileSync(file, 'utf8'));\n  const before = parse(file, execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:${file}`], { encoding: 'utf8' }));\n  const declaration = (tree, name) => find(tree, node => ts.isVariableDeclaration(node) && node.name.getText(tree) === name)[0];\n",
        "after": "test('Produto keeps the complete initializer and HTTP GET contract; props version cannot overwrite a loaded HTTP draft', () => {\n  const file = 'src/components/cadastros/ProdutoFormV22_Completo.jsx';\n  const after = parse(file, readOrganizacionalSource(file, 'utf8'));\n  const before = parse(file, execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:${file}`], { encoding: 'utf8' }));\n  const declaration = (tree, name) => find(tree, node => ts.isVariableDeclaration(node) && node.name.getText(tree) === name)[0];\n"
      },
      {
        "before": "test('Colaborador retains legacy-code permission and all save/status/delete handlers', () => {\n  const file = 'src/components/rh/ColaboradorForm.jsx';\n  const after = parse(file, fs.readFileSync(file, 'utf8'));\n  const before = parse(file, execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:${file}`], { encoding: 'utf8' }));\n  const contracts = tree => find(tree, node => ts.isVariableDeclaration(node) && /^(handle|podeEditarCodigoLegado)/.test(node.name.getText(tree))).map(node => node.getText(tree));\n",
        "after": "test('Colaborador retains legacy-code permission and all save/status/delete handlers', () => {\n  const file = 'src/components/rh/ColaboradorForm.jsx';\n  const after = parse(file, readOrganizacionalSource(file, 'utf8'));\n  const before = parse(file, execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:${file}`], { encoding: 'utf8' }));\n  const contracts = tree => find(tree, node => ts.isVariableDeclaration(node) && /^(handle|podeEditarCodigoLegado)/.test(node.name.getText(tree))).map(node => node.getText(tree));\n"
      },
      {
        "before": "  test(`${file}: retained payload owner, validators, complete initializer and permissions`, () => {\n    const path = 'src/components/' + file;\n    const after = parse(path, iaResponseValidationRemainder(path, fs.readFileSync(path, 'utf8')));\n    const before = parse(path, execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:${path}`], { encoding: 'utf8' }));\n    const contract = tree => find(tree, node => ts.isVariableDeclaration(node)\n",
        "after": "  test(`${file}: retained payload owner, validators, complete initializer and permissions`, () => {\n    const path = 'src/components/' + file;\n    const after = parse(path, iaResponseValidationRemainder(path, readOrganizacionalSource(path, 'utf8')));\n    const before = parse(path, execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:${path}`], { encoding: 'utf8' }));\n    const contract = tree => find(tree, node => ts.isVariableDeclaration(node)\n"
      },
      {
        "before": "test('Cliente RHF actual reset effect changes records, clears transient validation and preserves same-identity edits', () => {\n  const path = 'src/components/comercial/ClienteForm.jsx';\n  const tree = parse(path, fs.readFileSync(path, 'utf8'));\n  const effect = find(tree, node => ts.isCallExpression(node) && node.expression.getText(tree) === 'useEffect'\n    && node.arguments[0].getText(tree).includes('hydratedIdentity'))[0];\n",
        "after": "test('Cliente RHF actual reset effect changes records, clears transient validation and preserves same-identity edits', () => {\n  const path = 'src/components/comercial/ClienteForm.jsx';\n  const tree = parse(path, readOrganizacionalSource(path, 'utf8'));\n  const effect = find(tree, node => ts.isCallExpression(node) && node.expression.getText(tree) === 'useEffect'\n    && node.arguments[0].getText(tree).includes('hydratedIdentity'))[0];\n"
      },
      {
        "before": "test('TabelaPreco complete resets item draft by ID/scope without changing its persistence owner', () => {\n  const path = 'src/components/cadastros/TabelaPrecoFormCompleto.jsx';\n  const tree = parse(path, fs.readFileSync(path, 'utf8'));\n  const state = find(tree, node => ts.isVariableDeclaration(node) && node.name.getText(tree) === '[itensTabela, setItensTabela]')[0];\n  assert.equal(state.initializer.expression.getText(tree), 'useCadastroRecordState');\n",
        "after": "test('TabelaPreco complete resets item draft by ID/scope without changing its persistence owner', () => {\n  const path = 'src/components/cadastros/TabelaPrecoFormCompleto.jsx';\n  const tree = parse(path, readOrganizacionalSource(path, 'utf8'));\n  const state = find(tree, node => ts.isVariableDeclaration(node) && node.name.getText(tree) === '[itensTabela, setItensTabela]')[0];\n  assert.equal(state.initializer.expression.getText(tree), 'useCadastroRecordState');\n"
      },
      {
        "before": "  for (const name of ['ClienteForm', 'ClienteFormCompleto']) {\n    const path = `src/components/comercial/${name}.jsx`;\n    const tree = parse(path, fs.readFileSync(path, 'utf8'));\n    const declaration = find(tree, node => ts.isVariableDeclaration(node) && node.name.getText(tree) === 'cliente')[0];\n    const names = ['clienteProp', 'item', 'data', 'initialData', name === 'ClienteForm' ? 'defaultValuesProp' : 'defaultValues'];\n",
        "after": "  for (const name of ['ClienteForm', 'ClienteFormCompleto']) {\n    const path = `src/components/comercial/${name}.jsx`;\n    const tree = parse(path, readOrganizacionalSource(path, 'utf8'));\n    const declaration = find(tree, node => ts.isVariableDeclaration(node) && node.name.getText(tree) === 'cliente')[0];\n    const names = ['clienteProp', 'item', 'data', 'initialData', name === 'ClienteForm' ? 'defaultValuesProp' : 'defaultValues'];\n"
      },
      {
        "before": "test('Empresa reopen without validity metadata clears the previous expiry warning without a certificate fixture', () => {\n  const path = 'src/components/cadastros/EmpresaForm.jsx';\n  const tree = parse(path, fs.readFileSync(path, 'utf8'));\n  const effect = find(tree, node => ts.isCallExpression(node) && node.expression.getText(tree) === 'useEffect'\n    && node.arguments[0].getText(tree).includes('setAlertaCertificado'))[0];\n",
        "after": "test('Empresa reopen without validity metadata clears the previous expiry warning without a certificate fixture', () => {\n  const path = 'src/components/cadastros/EmpresaForm.jsx';\n  const tree = parse(path, readOrganizacionalSource(path, 'utf8'));\n  const effect = find(tree, node => ts.isCallExpression(node) && node.expression.getText(tree) === 'useEffect'\n    && node.arguments[0].getText(tree).includes('setAlertaCertificado'))[0];\n"
      }
    ]
  },
  "tests/date-arithmetic-contracts.test.js": {
    "baseline": "0fb38c71c7a859390ebd84ea930db1856b46d18c95c2653bc9cfdbb1ee5af435",
    "hunks": [
      {
        "before": "import { portalReadRemainder } from './helpers/portalReadRemainder.js';\nimport {runtimeProofSource} from './helpers/runtimeProofSource.js';\n",
        "after": "import { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';\nconst readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, fs.readFileSync(file, ...args));\nimport { portalReadRemainder } from './helpers/portalReadRemainder.js';\nimport {runtimeProofSource} from './helpers/runtimeProofSource.js';\n"
      },
      {
        "before": "import {componentContractRemainder} from './helpers/componentContractRemainder.js';\n\nconst fixtures=JSON.parse(fs.readFileSync('tests/fixtures/date-arithmetic-stage21.json','utf8'));\ntest('date arithmetic cohort is fixed at 28 modules and 79 proven native Date operands',()=>{\n  assert.equal(fixtures.length,28);\n",
        "after": "import {componentContractRemainder} from './helpers/componentContractRemainder.js';\n\nconst fixtures=JSON.parse(readOrganizacionalSource('tests/fixtures/date-arithmetic-stage21.json','utf8'));\ntest('date arithmetic cohort is fixed at 28 modules and 79 proven native Date operands',()=>{\n  assert.equal(fixtures.length,28);\n"
      },
      {
        "before": "});\nfor(const fixture of fixtures) test(`${fixture.file}: exact timestamp edits preserve all remaining executable code`,()=>{\n  let source=queryKeyMigrationRemainder(fixture.file,primitiveUiBoundaryRemainder(fixture.file,iaResponseValidationRemainder(fixture.file,readBoundaryRemainder(fixture.file,componentContractRemainder(fixture.file,portalReadRemainder(fixture.file,runtimeProofSource(fixture.file)))))));\n  source=metricReportRemainder(fixture.file,boletoSourceRemainder(fixture.file,source));\n  if(fixture.file==='src/components/rh/PontoTab.jsx')source=partialInputRemainder(fixture.file,source);\n",
        "after": "});\nfor(const fixture of fixtures) test(`${fixture.file}: exact timestamp edits preserve all remaining executable code`,()=>{\n  let source=queryKeyMigrationRemainder(fixture.file,primitiveUiBoundaryRemainder(fixture.file,iaResponseValidationRemainder(fixture.file,readBoundaryRemainder(fixture.file,componentContractRemainder(fixture.file,portalReadRemainder(fixture.file,organizacionalSourceForPath(fixture.file,runtimeProofSource(fixture.file))))))));\n  source=metricReportRemainder(fixture.file,boletoSourceRemainder(fixture.file,source));\n  if(fixture.file==='src/components/rh/PontoTab.jsx')source=partialInputRemainder(fixture.file,source);\n"
      }
    ]
  },
  "tests/fornecedor-http-preservation.test.js": {
    "baseline": "a9e09883d2fe5c4f081503c5363484971877f42f91904e352f9a8e7d031de293",
    "hunks": [
      {
        "before": "import test from 'node:test';\nimport assert from 'node:assert/strict';\n",
        "after": "import { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';\nconst readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, fs.readFileSync(file, ...args));\nimport test from 'node:test';\nimport assert from 'node:assert/strict';\n"
      },
      {
        "before": "for (const file of ['server/src/app.ts', 'server/src/api/router.ts']) {\n  test(`supplier wiring preserves entire prior ${file} and rejects outside edits`, () => {\n    const source = fs.readFileSync(file, 'utf8');\n    // Baseline composição #401 tip — adapter portado sem reescrever o restante.\n    const previous = execFileSync('git', ['show', `5d9a7e37c:${file}`], { encoding: 'utf8' });\n",
        "after": "for (const file of ['server/src/app.ts', 'server/src/api/router.ts']) {\n  test(`supplier wiring preserves entire prior ${file} and rejects outside edits`, () => {\n    const source = readOrganizacionalSource(file, 'utf8');\n    // Baseline composição #401 tip — adapter portado sem reescrever o restante.\n    const previous = execFileSync('git', ['show', `5d9a7e37c:${file}`], { encoding: 'utf8' });\n"
      },
      {
        "before": "test('legacy test retains whole-source equality and zero migration delta', () => {\n  const file = 'tests/legado-importador-consolidacao.test.js';\n  const source = fs.readFileSync(file, 'utf8');\n  const previous = execFileSync('git', ['show', `5d9a7e37c:${file}`], { encoding: 'utf8' });\n  assert.equal(fornecedorHttpRemainder(file, source).replace(/\\r\\n/g, '\\n'), previous.replace(/\\r\\n/g, '\\n'));\n",
        "after": "test('legacy test retains whole-source equality and zero migration delta', () => {\n  const file = 'tests/legado-importador-consolidacao.test.js';\n  const source = readOrganizacionalSource(file, 'utf8');\n  const previous = execFileSync('git', ['show', `5d9a7e37c:${file}`], { encoding: 'utf8' });\n  assert.equal(fornecedorHttpRemainder(file, source).replace(/\\r\\n/g, '\\n'), previous.replace(/\\r\\n/g, '\\n'));\n"
      }
    ]
  },
  "tests/setor-rbac-preservation.test.js": {
    "baseline": "9e9c0191a50216f5d09249490ad6429bb1b48697461b9407e8765391261726e5",
    "hunks": [
      {
        "before": "import test from 'node:test';\nimport assert from 'node:assert/strict';\n",
        "after": "import { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';\nconst readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, fs.readFileSync(file, ...args));\nimport test from 'node:test';\nimport assert from 'node:assert/strict';\n"
      },
      {
        "before": "\nconst file = 'server/src/app.ts';\nconst source = fs.readFileSync(file, 'utf8').replace(/\\r\\n/g, '\\n');\nconst wiring = \"    authorization: { guard: rbacGuard, moduleName: 'Cadastros', section: 'setor_atividade' },\\n\";\ntest('Setor wiring preserves the complete published app, including supplier wiring', () => {\n",
        "after": "\nconst file = 'server/src/app.ts';\nconst source = readOrganizacionalSource(file, 'utf8').replace(/\\r\\n/g, '\\n');\nconst wiring = \"    authorization: { guard: rbacGuard, moduleName: 'Cadastros', section: 'setor_atividade' },\\n\";\ntest('Setor wiring preserves the complete published app, including supplier wiring', () => {\n"
      }
    ]
  },
  "tests/cadastro-query-payload-boundaries.test.js": {
    "baseline": "893c634f31fca9b887508ae05a3bc99961544c89e4dc0969f5a253c65931b9bd",
    "hunks": [
      {
        "before": "test('Cliente contatos/locais: remainder rejeita omissao repeticao e efeito colateral nos hunks', () => {\n  const source = read('src/components/cadastros/CadastroClienteCompleto.jsx');\n",
        "after": "import { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';\nconst readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, fs.readFileSync(file, ...args));\ntest('Cliente contatos/locais: remainder rejeita omissao repeticao e efeito colateral nos hunks', () => {\n  const source = read('src/components/cadastros/CadastroClienteCompleto.jsx');\n"
      },
      {
        "before": "});\n\nconst read = path => fs.readFileSync(path, 'utf8').replace(/\\r\\n/g, '\\n');\nconst parse = (path, source = read(path)) => ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);\nfunction nodes(tree, predicate) {\n",
        "after": "});\n\nconst read = path => readOrganizacionalSource(path, 'utf8').replace(/\\r\\n/g, '\\n');\nconst parse = (path, source = read(path)) => ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);\nfunction nodes(tree, predicate) {\n"
      }
    ]
  },
  "tests/publication-baseline-contracts.test.js": {
    "baseline": "e3e364fcc87c04cdd0a5c2f309fd889e209d4183c304386afed6026b983a23c5",
    "hunks": [
      {
        "before": "import { clienteConferenciaRemainder } from './helpers/consolidation81Remainder.js';\nimport {\n",
        "after": "import { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';\nconst readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, fs.readFileSync(file, ...args));\nimport { clienteConferenciaRemainder } from './helpers/consolidation81Remainder.js';\nimport {\n"
      },
      {
        "before": "import {execFileSync} from 'node:child_process';\n\nconst manifest=JSON.parse(fs.readFileSync(new URL('./helpers/publicationBaselineManifest.json',import.meta.url),'utf8'));\nconst base=PUBLICATION_BASE;\ntest('publication baseline is the verified composition commit and is available in Git history',()=>{\n",
        "after": "import {execFileSync} from 'node:child_process';\n\nconst manifest=JSON.parse(readOrganizacionalSource(new URL('./helpers/publicationBaselineManifest.json',import.meta.url),'utf8'));\nconst base=PUBLICATION_BASE;\ntest('publication baseline is the verified composition commit and is available in Git history',()=>{\n"
      },
      {
        "before": "}\ntest('bulk lifecycle evolution retains the original hash and rejects changed or repeated delegation assertions',()=>{\n const source=fs.readFileSync('server/tests/bulk-consolidacao.test.ts','utf8').replace(/\\r\\n/g,'\\n');\n const restored=restoreApprovedBulkDelta(source);\n assert.equal(restored.includes(approvedBulkDelta),false);\n",
        "after": "}\ntest('bulk lifecycle evolution retains the original hash and rejects changed or repeated delegation assertions',()=>{\n const source=readOrganizacionalSource('server/tests/bulk-consolidacao.test.ts','utf8').replace(/\\r\\n/g,'\\n');\n const restored=restoreApprovedBulkDelta(source);\n assert.equal(restored.includes(approvedBulkDelta),false);\n"
      },
      {
        "before": "});\ntest('ContatoB2B callback graduation retains beforeSha and rejects omission, repetition or out-of-scope edit',()=>{\n const source=fs.readFileSync('tests/cursor-callback-record-state.test.js','utf8').replace(/\\r\\n/g,'\\n');\n const afterCat=restoreApprovedCatalogoWebCallbackDelta(source);\n const afterRota=restoreApprovedRotaPadraoCallbackDelta(afterCat);\n",
        "after": "});\ntest('ContatoB2B callback graduation retains beforeSha and rejects omission, repetition or out-of-scope edit',()=>{\n const source=readOrganizacionalSource('tests/cursor-callback-record-state.test.js','utf8').replace(/\\r\\n/g,'\\n');\n const afterCat=restoreApprovedCatalogoWebCallbackDelta(source);\n const afterRota=restoreApprovedRotaPadraoCallbackDelta(afterCat);\n"
      },
      {
        "before": "});\ntest('Servico/TipoFrete callback graduation rejects omission, repetition or out-of-scope edit',()=>{\n const source=fs.readFileSync('tests/cursor-callback-record-state.test.js','utf8').replace(/\\r\\n/g,'\\n');\n const afterCat=restoreApprovedCatalogoWebCallbackDelta(source);\n const afterRota=restoreApprovedRotaPadraoCallbackDelta(afterCat);\n",
        "after": "});\ntest('Servico/TipoFrete callback graduation rejects omission, repetition or out-of-scope edit',()=>{\n const source=readOrganizacionalSource('tests/cursor-callback-record-state.test.js','utf8').replace(/\\r\\n/g,'\\n');\n const afterCat=restoreApprovedCatalogoWebCallbackDelta(source);\n const afterRota=restoreApprovedRotaPadraoCallbackDelta(afterCat);\n"
      },
      {
        "before": "});\ntest('SegmentoCliente callback graduation rejects omission, repetition or out-of-scope edit',()=>{\n const source=fs.readFileSync('tests/cursor-callback-record-state.test.js','utf8').replace(/\\r\\n/g,'\\n');\n const afterCat=restoreApprovedCatalogoWebCallbackDelta(source);\n const afterRota=restoreApprovedRotaPadraoCallbackDelta(afterCat);\n",
        "after": "});\ntest('SegmentoCliente callback graduation rejects omission, repetition or out-of-scope edit',()=>{\n const source=readOrganizacionalSource('tests/cursor-callback-record-state.test.js','utf8').replace(/\\r\\n/g,'\\n');\n const afterCat=restoreApprovedCatalogoWebCallbackDelta(source);\n const afterRota=restoreApprovedRotaPadraoCallbackDelta(afterCat);\n"
      },
      {
        "before": "});\ntest('KitProduto callback graduation rejects omission, repetition or out-of-scope edit',()=>{\n const source=fs.readFileSync('tests/cursor-callback-record-state.test.js','utf8').replace(/\\r\\n/g,'\\n');\n const afterCat=restoreApprovedCatalogoWebCallbackDelta(source);\n const afterRota=restoreApprovedRotaPadraoCallbackDelta(afterCat);\n",
        "after": "});\ntest('KitProduto callback graduation rejects omission, repetition or out-of-scope edit',()=>{\n const source=readOrganizacionalSource('tests/cursor-callback-record-state.test.js','utf8').replace(/\\r\\n/g,'\\n');\n const afterCat=restoreApprovedCatalogoWebCallbackDelta(source);\n const afterRota=restoreApprovedRotaPadraoCallbackDelta(afterCat);\n"
      },
      {
        "before": "});\ntest('Filial callback graduation rejects omission, repetition or out-of-scope edit',()=>{\n const source=fs.readFileSync('tests/cursor-callback-record-state.test.js','utf8').replace(/\\r\\n/g,'\\n');\n const afterCat=restoreApprovedCatalogoWebCallbackDelta(source);\n const afterRota=restoreApprovedRotaPadraoCallbackDelta(afterCat);\n",
        "after": "});\ntest('Filial callback graduation rejects omission, repetition or out-of-scope edit',()=>{\n const source=readOrganizacionalSource('tests/cursor-callback-record-state.test.js','utf8').replace(/\\r\\n/g,'\\n');\n const afterCat=restoreApprovedCatalogoWebCallbackDelta(source);\n const afterRota=restoreApprovedRotaPadraoCallbackDelta(afterCat);\n"
      },
      {
        "before": "});\ntest('CentroResultado callback graduation rejects omission, repetition or out-of-scope edit',()=>{\n const source=fs.readFileSync('tests/cursor-callback-record-state.test.js','utf8').replace(/\\r\\n/g,'\\n');\n const afterCat=restoreApprovedCatalogoWebCallbackDelta(source);\n const afterRota=restoreApprovedRotaPadraoCallbackDelta(afterCat);\n",
        "after": "});\ntest('CentroResultado callback graduation rejects omission, repetition or out-of-scope edit',()=>{\n const source=readOrganizacionalSource('tests/cursor-callback-record-state.test.js','utf8').replace(/\\r\\n/g,'\\n');\n const afterCat=restoreApprovedCatalogoWebCallbackDelta(source);\n const afterRota=restoreApprovedRotaPadraoCallbackDelta(afterCat);\n"
      },
      {
        "before": "});\ntest('JobAgendado callback graduation rejects omission, repetition or out-of-scope edit',()=>{\n const source=fs.readFileSync('tests/cursor-callback-record-state.test.js','utf8').replace(/\\r\\n/g,'\\n');\n const afterCat=restoreApprovedCatalogoWebCallbackDelta(source);\n const afterRota=restoreApprovedRotaPadraoCallbackDelta(afterCat);\n",
        "after": "});\ntest('JobAgendado callback graduation rejects omission, repetition or out-of-scope edit',()=>{\n const source=readOrganizacionalSource('tests/cursor-callback-record-state.test.js','utf8').replace(/\\r\\n/g,'\\n');\n const afterCat=restoreApprovedCatalogoWebCallbackDelta(source);\n const afterRota=restoreApprovedRotaPadraoCallbackDelta(afterCat);\n"
      },
      {
        "before": "});\ntest('RotaPadrao callback graduation rejects omission, repetition or out-of-scope edit',()=>{\n const source=fs.readFileSync('tests/cursor-callback-record-state.test.js','utf8').replace(/\\r\\n/g,'\\n');\n const afterCat=restoreApprovedCatalogoWebCallbackDelta(source);\n const restored=restoreApprovedRotaPadraoCallbackDelta(afterCat);\n",
        "after": "});\ntest('RotaPadrao callback graduation rejects omission, repetition or out-of-scope edit',()=>{\n const source=readOrganizacionalSource('tests/cursor-callback-record-state.test.js','utf8').replace(/\\r\\n/g,'\\n');\n const afterCat=restoreApprovedCatalogoWebCallbackDelta(source);\n const restored=restoreApprovedRotaPadraoCallbackDelta(afterCat);\n"
      },
      {
        "before": "});\ntest('CatalogoWeb callback graduation rejects omission, repetition or out-of-scope edit',()=>{\n const source=fs.readFileSync('tests/cursor-callback-record-state.test.js','utf8').replace(/\\r\\n/g,'\\n');\n const restored=restoreApprovedCatalogoWebCallbackDelta(source);\n assert.equal(restored.includes(approvedCatalogoWebGraduationTest),false);\n",
        "after": "});\ntest('CatalogoWeb callback graduation rejects omission, repetition or out-of-scope edit',()=>{\n const source=readOrganizacionalSource('tests/cursor-callback-record-state.test.js','utf8').replace(/\\r\\n/g,'\\n');\n const restored=restoreApprovedCatalogoWebCallbackDelta(source);\n assert.equal(restored.includes(approvedCatalogoWebGraduationTest),false);\n"
      },
      {
        "before": "}\ntest('LocalEstoque residual graduation retains beforeSha and rejects omission, repetition or out-of-scope edit',()=>{\n const source=fs.readFileSync('tests/cursor-residual-independent.test.js','utf8').replace(/\\r\\n/g,'\\n');\n const restored=restoreApprovedLocalEstoqueResidualDelta(source);\n assert.equal(restored.includes(approvedLocalEstoqueGraduationTest),false);\n",
        "after": "}\ntest('LocalEstoque residual graduation retains beforeSha and rejects omission, repetition or out-of-scope edit',()=>{\n const source=readOrganizacionalSource('tests/cursor-residual-independent.test.js','utf8').replace(/\\r\\n/g,'\\n');\n const restored=restoreApprovedLocalEstoqueResidualDelta(source);\n assert.equal(restored.includes(approvedLocalEstoqueGraduationTest),false);\n"
      },
      {
        "before": "});\nfor(const entry of manifest.cases)test(entry.path+': publication fixes only Git reference, preserving every prior assertion',()=>{\n const source=fs.readFileSync(entry.path,'utf8').replace(/\\r\\n/g,'\\n');\n assert.equal(source.includes('HEAD:'),false);\n assert.equal(source.includes(\"'HEAD'\"),false);\n",
        "after": "});\nfor(const entry of manifest.cases)test(entry.path+': publication fixes only Git reference, preserving every prior assertion',()=>{\n const source=readOrganizacionalSource(entry.path,'utf8').replace(/\\r\\n/g,'\\n');\n assert.equal(source.includes('HEAD:'),false);\n assert.equal(source.includes(\"'HEAD'\"),false);\n"
      },
      {
        "before": "});\ntest('CI retains historical source for proofs and checks frontend types before build',()=>{\n const source=fs.readFileSync('.github/workflows/erp-runtime-ci.yml','utf8');\n const frontend=source.slice(source.indexOf('  frontend:'),source.indexOf('  backend:'));\n assert.match(frontend,/fetch-depth: 0/);\n",
        "after": "});\ntest('CI retains historical source for proofs and checks frontend types before build',()=>{\n const source=readOrganizacionalSource('.github/workflows/erp-runtime-ci.yml','utf8');\n const frontend=source.slice(source.indexOf('  frontend:'),source.indexOf('  backend:'));\n assert.match(frontend,/fetch-depth: 0/);\n"
      },
      {
        "before": "  assert.equal(tipPub,parentPub);\n  const historical=JSON.parse(execFileSync('git',['show','90f0a315eb3d2b59e0c2bfcab7077abc27bc3613:tests/helpers/publicationBaselineManifest.json'],{encoding:'utf8'}));\n  const current=JSON.parse(fs.readFileSync('tests/helpers/publicationBaselineManifest.json','utf8'));\n  assert.equal(current.cases.length,18);\n  assert.equal(historical.cases.length,18);\n",
        "after": "  assert.equal(tipPub,parentPub);\n  const historical=JSON.parse(execFileSync('git',['show','90f0a315eb3d2b59e0c2bfcab7077abc27bc3613:tests/helpers/publicationBaselineManifest.json'],{encoding:'utf8'}));\n  const current=JSON.parse(readOrganizacionalSource('tests/helpers/publicationBaselineManifest.json','utf8'));\n  assert.equal(current.cases.length,18);\n  assert.equal(historical.cases.length,18);\n"
      },
      {
        "before": "\ntest('P1 reopen guards reject assertion removal after beforeSha recalculation (Codex contraprova)',()=>{\n  const authorized=normalizePublicationSource(fs.readFileSync(REOPEN_CONSOLIDACAO_PATH,'utf8'));\n  assert.equal(publicationRestoredHash(authorized), REOPEN_AUTHORIZED_CURRENT_SHA);\n  assert.equal(restoreAuthorizedReopenConsolidacao(authorized), loadHistoricalReopenConsolidacao());\n",
        "after": "\ntest('P1 reopen guards reject assertion removal after beforeSha recalculation (Codex contraprova)',()=>{\n  const authorized=normalizePublicationSource(readOrganizacionalSource(REOPEN_CONSOLIDACAO_PATH,'utf8'));\n  assert.equal(publicationRestoredHash(authorized), REOPEN_AUTHORIZED_CURRENT_SHA);\n  assert.equal(restoreAuthorizedReopenConsolidacao(authorized), loadHistoricalReopenConsolidacao());\n"
      },
      {
        "before": "\ntest('P1 reopen guards reject internal mutation, omission, repetition and baseline tampering',()=>{\n  const authorized=normalizePublicationSource(fs.readFileSync(REOPEN_CONSOLIDACAO_PATH,'utf8'));\n\n  // Mutação interna (trocar outcome keep→apply).\n",
        "after": "\ntest('P1 reopen guards reject internal mutation, omission, repetition and baseline tampering',()=>{\n  const authorized=normalizePublicationSource(readOrganizacionalSource(REOPEN_CONSOLIDACAO_PATH,'utf8'));\n\n  // Mutação interna (trocar outcome keep→apply).\n"
      }
    ]
  },
  "tests/http-api-client.test.js": {
    "baseline": "fd50e1e4a093d62a7c94978639b48cccd01843cba01297eba0bda42cd01035f4",
    "hunks": [
      {
        "before": "test('CANAL selected reference preserves previous hashes and rejects mutations inside outside omitted duplicated hunks', async () => {\n  const { readFileSync } = await import('node:fs');\n",
        "after": "import { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';\ntest('CANAL selected reference preserves previous hashes and rejects mutations inside outside omitted duplicated hunks', async () => {\n  const { readFileSync } = await import('node:fs');\n"
      },
      {
        "before": "  const { clienteConferenciaRemainder, clienteSelectedReferenceHunks } = await import('./helpers/consolidation81Remainder.js');\n  for (const [file,entry] of Object.entries(clienteSelectedReferenceHunks)) {\n    const current=readFileSync(file,'utf8');\n    // Validate the full composed file first; only then inspect the unchanged ancestral hunks.\n    assert.doesNotThrow(()=>clienteConferenciaRemainder(file,current));\n",
        "after": "  const { clienteConferenciaRemainder, clienteSelectedReferenceHunks } = await import('./helpers/consolidation81Remainder.js');\n  for (const [file,entry] of Object.entries(clienteSelectedReferenceHunks)) {\n    const current=organizacionalSourceForPath(file,readFileSync(file,'utf8'));\n    // Validate the full composed file first; only then inspect the unchanged ancestral hunks.\n    assert.doesNotThrow(()=>clienteConferenciaRemainder(file,current));\n"
      },
      {
        "before": "test('CANAL actual consumer does not auto-read and clears late results on session change',async()=>{\n const {readFile}=await import('node:fs/promises');const {default:ts}=await import('typescript');const vm=await import('node:vm');\n const source=await readFile(new URL('../src/components/comercial/ClienteConferenciaLegado.jsx',import.meta.url),'utf8');\n const slots=[];let cursor=0,effects=[],listener,finish,calls=0;\n const react={createElement:(type,props,...children)=>({type,props:{...props,children:children.flat()}}),useState:init=>{const i=cursor++;if(!(i in slots))slots[i]=init;return[slots[i],v=>{slots[i]=v;}];},useRef:init=>{const i=cursor++;if(!(i in slots))slots[i]={current:init};return slots[i];},useEffect:(fn,deps)=>{const i=cursor++;if(!slots[i]||deps.some((v,n)=>v!==slots[i][n])){slots[i]=deps;effects.push(fn);}}};\n",
        "after": "test('CANAL actual consumer does not auto-read and clears late results on session change',async()=>{\n const {readFile}=await import('node:fs/promises');const {default:ts}=await import('typescript');const vm=await import('node:vm');\n const source=organizacionalSourceForPath(new URL('../src/components/comercial/ClienteConferenciaLegado.jsx',import.meta.url),await readFile(new URL('../src/components/comercial/ClienteConferenciaLegado.jsx',import.meta.url),'utf8'));\n const slots=[];let cursor=0,effects=[],listener,finish,calls=0;\n const react={createElement:(type,props,...children)=>({type,props:{...props,children:children.flat()}}),useState:init=>{const i=cursor++;if(!(i in slots))slots[i]=init;return[slots[i],v=>{slots[i]=v;}];},useRef:init=>{const i=cursor++;if(!(i in slots))slots[i]={current:init};return slots[i];},useEffect:(fn,deps)=>{const i=cursor++;if(!slots[i]||deps.some((v,n)=>v!==slots[i][n])){slots[i]=deps;effects.push(fn);}}};\n"
      },
      {
        "before": " let tree;const render=()=>{cursor=0;tree=exports.default();effects.splice(0).forEach(fn=>fn());};const walk=node=>!node||typeof node!=='object'?[]:[node,...(node.props?.children||[]).flatMap(walk)];\n render();assert.equal(calls,0);walk(tree).find(n=>n.type==='textarea').props.onChange({target:{value:JSON.stringify({identidades:[{documento:'11222333000181'}]})}});render();const run=walk(tree).find(n=>n.type==='button').props.onClick();assert.equal(calls,1);session.token='new';listener();finish([{indice:0,documento:null,legado:null}]);await run;render();assert.equal(walk(tree).some(n=>n.type==='table'),false);assert.equal(calls,1);\n const tab=await readFile(new URL('../src/components/comercial/ClientesTab.jsx',import.meta.url),'utf8');assert.ok(tab.indexOf('if (conferencia) return')<tab.indexOf('<VisualizadorUniversalEntidadeV24'));assert.match(tab,/conferencia_legado/);const commercial=await readFile(new URL('../src/pages/Comercial.jsx',import.meta.url),'utf8');const ast=ts.createSourceFile('Comercial.jsx',commercial,ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX);const wrapper=ast.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='Comercial');assert.ok(wrapper);const exported={};vm.runInNewContext(ts.transpileModule(wrapper.getText(ast),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React}}).outputText,{exports:exported,window:{location:{search:'?conferencia_legado=1'}},URLSearchParams,React:react,Suspense:'Suspense',ClientesTab:'EXACT_ONLY',ComercialContent:'BROAD'});const route=exported.default();assert.equal(route.props.children[0].type,'EXACT_ONLY');assert.equal(route.type,'Suspense');\n});\n\n",
        "after": " let tree;const render=()=>{cursor=0;tree=exports.default();effects.splice(0).forEach(fn=>fn());};const walk=node=>!node||typeof node!=='object'?[]:[node,...(node.props?.children||[]).flatMap(walk)];\n render();assert.equal(calls,0);walk(tree).find(n=>n.type==='textarea').props.onChange({target:{value:JSON.stringify({identidades:[{documento:'11222333000181'}]})}});render();const run=walk(tree).find(n=>n.type==='button').props.onClick();assert.equal(calls,1);session.token='new';listener();finish([{indice:0,documento:null,legado:null}]);await run;render();assert.equal(walk(tree).some(n=>n.type==='table'),false);assert.equal(calls,1);\n const tab=organizacionalSourceForPath(new URL('../src/components/comercial/ClientesTab.jsx',import.meta.url),await readFile(new URL('../src/components/comercial/ClientesTab.jsx',import.meta.url),'utf8'));assert.ok(tab.indexOf('if (conferencia) return')<tab.indexOf('<VisualizadorUniversalEntidadeV24'));assert.match(tab,/conferencia_legado/);const commercial=organizacionalSourceForPath(new URL('../src/pages/Comercial.jsx',import.meta.url),await readFile(new URL('../src/pages/Comercial.jsx',import.meta.url),'utf8'));const ast=ts.createSourceFile('Comercial.jsx',commercial,ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX);const wrapper=ast.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='Comercial');assert.ok(wrapper);const exported={};vm.runInNewContext(ts.transpileModule(wrapper.getText(ast),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React}}).outputText,{exports:exported,window:{location:{search:'?conferencia_legado=1'}},URLSearchParams,React:react,Suspense:'Suspense',ClientesTab:'EXACT_ONLY',ComercialContent:'BROAD'});const route=exported.default();assert.equal(route.props.children[0].type,'EXACT_ONLY');assert.equal(route.type,'Suspense');\n});\n\n"
      },
      {
        "before": " const {readFile}=await import('node:fs/promises');\n for(const path of Object.keys(clienteConferenciaHunks)){\n  const raw=await readFile(path,'utf8');\n  assert.ok(clienteConferenciaRemainder(path,raw));\n  const source=clienteSelectedReferenceRemainder(path,raw);\n",
        "after": " const {readFile}=await import('node:fs/promises');\n for(const path of Object.keys(clienteConferenciaHunks)){\n  const raw=organizacionalSourceForPath(path,await readFile(path,'utf8'));\n  assert.ok(clienteConferenciaRemainder(path,raw));\n  const source=clienteSelectedReferenceRemainder(path,raw);\n"
      },
      {
        "before": "  const { clienteConferenciaHunks, clienteConferenciaRemainder: composed, clienteSelectedReferenceRemainder, clienteConferenciaHistoricalRemainder: clienteConferenciaRemainder } = await import('./helpers/consolidation81Remainder.js');\n  for (const path of ['server/src/api/router.ts','server/src/services/clienteService.ts','src/api/httpApiClient.js']) {\n    const raw = readFileSync(path, 'utf8');\n    assert.doesNotThrow(() => composed(path, raw));\n    const source = clienteSelectedReferenceRemainder(path, raw);\n",
        "after": "  const { clienteConferenciaHunks, clienteConferenciaRemainder: composed, clienteSelectedReferenceRemainder, clienteConferenciaHistoricalRemainder: clienteConferenciaRemainder } = await import('./helpers/consolidation81Remainder.js');\n  for (const path of ['server/src/api/router.ts','server/src/services/clienteService.ts','src/api/httpApiClient.js']) {\n    const raw = organizacionalSourceForPath(path,readFileSync(path, 'utf8'));\n    assert.doesNotThrow(() => composed(path, raw));\n    const source = clienteSelectedReferenceRemainder(path, raw);\n"
      }
    ]
  },
  "tests/financial-movement-http-client.test.js": {
    "baseline": "ad99a609f17c925a4aa086b114bf6ddaa699f0565d46600b8384736588e09b92",
    "hunks": [
      {
        "before": "import { clienteConferenciaRemainder } from './helpers/consolidation81Remainder.js';\nimport test from 'node:test';\n",
        "after": "import { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';\nconst readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, fs.readFileSync(file, ...args));\nimport { clienteConferenciaRemainder } from './helpers/consolidation81Remainder.js';\nimport test from 'node:test';\n"
      },
      {
        "before": "const receipts={postManual:{id:movementId,revision:'1',state:'POSTED',replay:false},list:page,reconcile:{id:linkId,active:true,replay:false},reverseLink:{id:linkId,active:false,replay:true}};\nfunction fixture(fetchImpl,getScope=()=>({...expected,token:'synthetic-token'})){return createHttpApiClient({baseUrl:'https://synthetic.invalid',getScope,fetchImpl}).financialMovements;}\nconst read=file=>fs.readFileSync(file,'utf8').replace(/\\r\\n/g,'\\n');\nconst hash=value=>crypto.createHash('sha256').update(value).digest('hex');\ntest('shared bank executor and HTTP factory retain complete previous sources outside exact extraction/additions',()=>{\n",
        "after": "const receipts={postManual:{id:movementId,revision:'1',state:'POSTED',replay:false},list:page,reconcile:{id:linkId,active:true,replay:false},reverseLink:{id:linkId,active:false,replay:true}};\nfunction fixture(fetchImpl,getScope=()=>({...expected,token:'synthetic-token'})){return createHttpApiClient({baseUrl:'https://synthetic.invalid',getScope,fetchImpl}).financialMovements;}\nconst read=file=>readOrganizacionalSource(file,'utf8').replace(/\\r\\n/g,'\\n');\nconst hash=value=>crypto.createHash('sha256').update(value).digest('hex');\ntest('shared bank executor and HTTP factory retain complete previous sources outside exact extraction/additions',()=>{\n"
      }
    ]
  },
  "tests/guard-ofx-a1-consolidacao.test.js": {
    "baseline": "4b5599fbd03fed8f665c70d64a106d7eca8629ccb00baa4998b6132b60fd9393",
    "hunks": [
      {
        "before": "import { clienteConferenciaRemainder } from './helpers/consolidation81Remainder.js';\nimport test from 'node:test';\nimport assert from 'node:assert/strict';\n",
        "after": "import { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';\nconst readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, readFileSync(file, ...args));\nimport { clienteConferenciaRemainder } from './helpers/consolidation81Remainder.js';\nimport test from 'node:test';\nimport assert from 'node:assert/strict';\n"
      },
      {
        "before": "import { financialUiBoundaryRemainder } from './helpers/financialUiBoundaryRemainder.js';\nimport { createHttpApiClient } from '../src/api/httpApiClient.js';\n\nconst read = path => readFileSync(path, 'utf8').replace(/\\r\\n/g, '\\n');\nconst head = path => execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:${path}`], { encoding: 'utf8' }).replace(/\\r\\n/g, '\\n');\nconst emit = text => ts.transpileModule(text, { compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, removeComments: true } }).outputText;\n\n",
        "after": "import { financialUiBoundaryRemainder } from './helpers/financialUiBoundaryRemainder.js';\nimport { createHttpApiClient } from '../src/api/httpApiClient.js';\n\nconst read = path => readOrganizacionalSource(path, 'utf8').replace(/\\r\\n/g, '\\n');\nconst head = path => execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:${path}`], { encoding: 'utf8' }).replace(/\\r\\n/g, '\\n');\nconst emit = text => ts.transpileModule(text, { compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, removeComments: true } }).outputText;\n\n"
      },
      {
        "before": "  visit(tree); assert.ok(expression);\n  let listener, removed = 0;\n  const alive = { current: false }, operation = { current: new AbortController() };\n  const file = { current: { value: 'synthetic.pfx' } }, password = { current: { value: 'synthetic-only' } };\n  const window = { addEventListener: (_name, fn) => { listener = fn; }, removeEventListener: (_name, fn) => { assert.equal(fn, listener); removed++; } };\n  const effect = new Function('window', 'HTTP_CONTEXT_CHANGED', 'alive', 'operation', 'file', 'password', 'setError', `return (${expression});`)(window, 'synthetic-event', alive, operation, file, password, value => assert.ok(!value.includes('synthetic-only')));\n  const cleanup = effect(); listener();\n  assert.equal(operation.current.signal.aborted, true); assert.equal(file.current.value, ''); assert.equal(password.current.value, '');\n  cleanup(); assert.equal(alive.current, false); assert.equal(removed, 1);\n  assert.doesNotMatch(source, /localStorage|sessionStorage|setPassword|setFile|console\\./);\n});\n",
        "after": "  visit(tree); assert.ok(expression);\n  let listener, removed = 0;\n  const alive = { current: false }, operation = { current: new AbortController() };\n  const controller=operation.current,generation={current:0},busy={current:true};\n  const file = { current: { value: 'synthetic.pfx' } }, password = { current: { value: 'synthetic-only' } };\n  const window = { addEventListener: (_name, fn) => { listener = fn; }, removeEventListener: (_name, fn) => { assert.equal(fn, listener); removed++; } };\n  const effect = new Function('window', 'HTTP_CONTEXT_CHANGED', 'alive', 'operation', 'file', 'password', 'setError', 'generation','busy','allowed','ready','setPending','setResult', `return (${expression});`)(window, 'synthetic-event', alive, operation, file, password, value => assert.ok(!value.includes('synthetic-only')),generation,busy,true,true,()=>{},()=>{});\n  const cleanup = effect(); listener();\n  assert.equal(controller.signal.aborted, true); assert.equal(operation.current,null);assert.equal(busy.current,false);assert.ok(generation.current>1);assert.equal(file.current.value, ''); assert.equal(password.current.value, '');\n  cleanup(); assert.equal(alive.current, false); assert.equal(removed, 1);\n  assert.doesNotMatch(source, /localStorage|sessionStorage|setPassword|setFile|console\\./);\n});\n"
      }
    ]
  },
  "tests/guard-session-http-ia-consolidacao.test.js": {
    "baseline": "177201199e3aa6dbbf211193e03f4a6204d7f4b140ff7964f194267b4fa47220",
    "hunks": [
      {
        "before": "import test from 'node:test';\nimport assert from 'node:assert/strict';\n",
        "after": "import { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';\nconst readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, readFileSync(file, ...args));\nimport test from 'node:test';\nimport assert from 'node:assert/strict';\n"
      },
      {
        "before": "import { validarAnaliseAtendimentoIA, validarIntentAtendimentoIA } from '../src/components/lib/atendimentoIaResponsePolicy.js';\n\nconst read = path => readFileSync(path, 'utf8').replace(/\\r\\n/g, '\\n');\nconst head = path => execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:${path}`], { encoding: 'utf8' }).replace(/\\r\\n/g, '\\n');\nfunction declaration(source, name) {\n",
        "after": "import { validarAnaliseAtendimentoIA, validarIntentAtendimentoIA } from '../src/components/lib/atendimentoIaResponsePolicy.js';\n\nconst read = path => readOrganizacionalSource(path, 'utf8').replace(/\\r\\n/g, '\\n');\nconst head = path => execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:${path}`], { encoding: 'utf8' }).replace(/\\r\\n/g, '\\n');\nfunction declaration(source, name) {\n"
      }
    ]
  },
  "tests/publication-channel-counterproof.test.js": {
    "baseline": "1507cb4cf7203988f171697f97ab5781c9fa9ff7cc23c99f15d70cceb0a82cce",
    "hunks": [
      {
        "before": "import test from 'node:test';\nimport assert from 'node:assert/strict';\n",
        "after": "import { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';\nconst readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, fs.readFileSync(file, ...args));\nimport test from 'node:test';\nimport assert from 'node:assert/strict';\n"
      },
      {
        "before": "for (const [file, entry] of Object.entries(clienteConferenciaHunks)) {\n  test(file + ': channel normalization refuses changed, repeated and out-of-scope bytes', () => {\n    const composedSource = fs.readFileSync(file, 'utf8').replace(/\\r\\n/g, '\\n');\n    assert.doesNotThrow(() => clienteConferenciaRemainder(file, composedSource));\n    assert.throws(() => clienteConferenciaRemainder(file, composedSource + '\\n// SYNTHETIC_UNAPPROVED_CHANGE\\n'));\n",
        "after": "for (const [file, entry] of Object.entries(clienteConferenciaHunks)) {\n  test(file + ': channel normalization refuses changed, repeated and out-of-scope bytes', () => {\n    const composedSource = readOrganizacionalSource(file, 'utf8').replace(/\\r\\n/g, '\\n');\n    assert.doesNotThrow(() => clienteConferenciaRemainder(file, composedSource));\n    assert.throws(() => clienteConferenciaRemainder(file, composedSource + '\\n// SYNTHETIC_UNAPPROVED_CHANGE\\n'));\n"
      },
      {
        "before": "for (const [file, entry] of Object.entries(clienteSelectedReferenceHunks)) {\n  test(file + ': selected-reference composition refuses changed, omitted and repeated hunks', () => {\n    const source = clienteMasterExtrasRemainder(file, fs.readFileSync(file, 'utf8')).replace(/\\r\\n/g, '\\n');\n    assert.doesNotThrow(() => clienteConferenciaRemainder(file, source));\n    for (const [after] of entry.hunks) {\n",
        "after": "for (const [file, entry] of Object.entries(clienteSelectedReferenceHunks)) {\n  test(file + ': selected-reference composition refuses changed, omitted and repeated hunks', () => {\n    const source = clienteMasterExtrasRemainder(file, readOrganizacionalSource(file, 'utf8')).replace(/\\r\\n/g, '\\n');\n    assert.doesNotThrow(() => clienteConferenciaRemainder(file, source));\n    for (const [after] of entry.hunks) {\n"
      },
      {
        "before": "const sha = text => createHash('sha256').update(text).digest('hex');\ntest('contacts helper: entire reviewed source is pinned, not just matching declarations', () => {\n  const source = fs.readFileSync(new URL('./helpers/clienteContatosRemainder.js', import.meta.url), 'utf8').replace(/\\r\\n/g, '\\n');\n  const expected = '6bf7eca1801d8caaf1eb9f70973aad0a325f0342f6e4a838f5500d9a9ab2cc7f';\n  const bridge = JSON.parse(fs.readFileSync(new URL('./helpers/clienteMasterExtrasCompositionManifest.json', import.meta.url))).historicalHelper;\n  const verify = text => {\n    let previous = clienteMasterExtrasRemainder('tests/helpers/clienteContatosRemainder.js', text);\n",
        "after": "const sha = text => createHash('sha256').update(text).digest('hex');\ntest('contacts helper: entire reviewed source is pinned, not just matching declarations', () => {\n  const source = readOrganizacionalSource(new URL('./helpers/clienteContatosRemainder.js', import.meta.url), 'utf8').replace(/\\r\\n/g, '\\n');\n  const expected = '6bf7eca1801d8caaf1eb9f70973aad0a325f0342f6e4a838f5500d9a9ab2cc7f';\n  const bridge = JSON.parse(readOrganizacionalSource(new URL('./helpers/clienteMasterExtrasCompositionManifest.json', import.meta.url))).historicalHelper;\n  const verify = text => {\n    let previous = clienteMasterExtrasRemainder('tests/helpers/clienteContatosRemainder.js', text);\n"
      },
      {
        "before": "for (const [file, entry] of Object.entries(clienteContatosHunks)) {\n  test(file + ': exact contacts peel preserves full 0bb7313c and ancestor pins', () => {\n    const currentSource = fs.readFileSync(file, 'utf8').replace(/\\r\\n/g, '\\n');\n    const source = clienteMasterExtrasRemainder(file, currentSource);\n    const baseline = execFileSync('git', ['show', clienteContatosBaseline + ':' + file], { encoding: 'utf8' }).replace(/\\r\\n/g, '\\n');\n",
        "after": "for (const [file, entry] of Object.entries(clienteContatosHunks)) {\n  test(file + ': exact contacts peel preserves full 0bb7313c and ancestor pins', () => {\n    const currentSource = readOrganizacionalSource(file, 'utf8').replace(/\\r\\n/g, '\\n');\n    const source = clienteMasterExtrasRemainder(file, currentSource);\n    const baseline = execFileSync('git', ['show', clienteContatosBaseline + ':' + file], { encoding: 'utf8' }).replace(/\\r\\n/g, '\\n');\n"
      }
    ]
  },
  "tests/cadastros-count-erro-vazio.test.js": {
    "baseline": "5b5d8c8a3174d0beeffe21f2527d49516fecaf5275d18db7933192b68508955e",
    "hunks": [
      {
        "before": "/**\n * Pacote A / #431 — contraprova comportamental:\n",
        "after": "import { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';\nconst readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, fs.readFileSync(file, ...args));\n/**\n * Pacote A / #431 — contraprova comportamental:\n"
      },
      {
        "before": "  );\n  assert.equal(\n    fs.readFileSync(path.join(ROOT, 'components/lib/useEntityCounts.jsx'), 'utf8')\n      .includes(\"from \\\"@/components/lib/cadastroCountFilter.js\\\"\"),\n    true,\n  );\n  assert.equal(\n    fs.readFileSync(path.join(ROOT, 'components/cadastros/hooks/cadastrosAllCountsCore.js'), 'utf8')\n      .includes(\"from '../../lib/cadastroCountFilter.js'\"),\n    true,\n",
        "after": "  );\n  assert.equal(\n    readOrganizacionalSource(path.join(ROOT, 'components/lib/useEntityCounts.jsx'), 'utf8')\n      .includes(\"from \\\"@/components/lib/cadastroCountFilter.js\\\"\"),\n    true,\n  );\n  assert.equal(\n    readOrganizacionalSource(path.join(ROOT, 'components/cadastros/hooks/cadastrosAllCountsCore.js'), 'utf8')\n      .includes(\"from '../../lib/cadastroCountFilter.js'\"),\n    true,\n"
      },
      {
        "before": "  assert.deepEqual(counts, { Produto: 1, Cliente: 1, Marca: 2 });\n  // Bridge HTTP piloto permanece no facade (não só filtro local)\n  const facade = fs.readFileSync(path.join(ROOT, 'api/base44Client.js'), 'utf8');\n  assert.match(facade, /countEntitiesTouchesHttpPilot/);\n  assert.match(facade, /runHttpPilotAwareCountEntities/);\n",
        "after": "  assert.deepEqual(counts, { Produto: 1, Cliente: 1, Marca: 2 });\n  // Bridge HTTP piloto permanece no facade (não só filtro local)\n  const facade = readOrganizacionalSource(path.join(ROOT, 'api/base44Client.js'), 'utf8');\n  assert.match(facade, /countEntitiesTouchesHttpPilot/);\n  assert.match(facade, /runHttpPilotAwareCountEntities/);\n"
      },
      {
        "before": "\ntest('resposta tardia de outro escopo é descartável via queryKey (hooks sem placeholder)', () => {\n  const all = fs.readFileSync(\n    path.join(ROOT, 'components/cadastros/hooks/useCadastrosAllCounts.jsx'),\n    'utf8',\n  );\n  const ent = fs.readFileSync(path.join(ROOT, 'components/lib/useEntityCounts.jsx'), 'utf8');\n  assert.match(all, /queryKey:\\s*\\[\"cadastros-all-counts-v5\",\\s*empresaId,\\s*groupId,\\s*grupoEmpIds,\\s*actorId,\\s*sessionKey\\]/);\n  assert.match(ent, /const queryKey = \\['entityCounts_v5',\\s*entitiesKey,\\s*groupId,\\s*empresaId,\\s*grupoEmpIdsKey,\\s*actorId,\\s*sessionKey\\];/);\n",
        "after": "\ntest('resposta tardia de outro escopo é descartável via queryKey (hooks sem placeholder)', () => {\n  const all = readOrganizacionalSource(\n    path.join(ROOT, 'components/cadastros/hooks/useCadastrosAllCounts.jsx'),\n    'utf8',\n  );\n  const ent = readOrganizacionalSource(path.join(ROOT, 'components/lib/useEntityCounts.jsx'), 'utf8');\n  assert.match(all, /queryKey:\\s*\\[\"cadastros-all-counts-v5\",\\s*empresaId,\\s*groupId,\\s*grupoEmpIds,\\s*actorId,\\s*sessionKey\\]/);\n  assert.match(ent, /const queryKey = \\['entityCounts_v5',\\s*entitiesKey,\\s*groupId,\\s*empresaId,\\s*grupoEmpIdsKey,\\s*actorId,\\s*sessionKey\\];/);\n"
      },
      {
        "before": "\ntest('falha countEntities não vira KPI via page.length / entityListSorted', () => {\n  const ent = fs.readFileSync(path.join(ROOT, 'components/lib/useEntityCounts.jsx'), 'utf8');\n  assert.doesNotMatch(ent, /entityListSorted/);\n  assert.doesNotMatch(ent, /limit:\\s*2000/);\n",
        "after": "\ntest('falha countEntities não vira KPI via page.length / entityListSorted', () => {\n  const ent = readOrganizacionalSource(path.join(ROOT, 'components/lib/useEntityCounts.jsx'), 'utf8');\n  assert.doesNotMatch(ent, /entityListSorted/);\n  assert.doesNotMatch(ent, /limit:\\s*2000/);\n"
      },
      {
        "before": "\ntest('UI Cadastros distingue erro (—) de zero; banner data-counts-unavailable', () => {\n  const page = fs.readFileSync(path.join(ROOT, 'pages/Cadastros.jsx'), 'utf8');\n  assert.match(page, /data-counts-unavailable/);\n  assert.match(page, /countsUnavailable/);\n  assert.match(page, /Contagens indisponíveis por erro de consulta/);\n\n  const badge = fs.readFileSync(path.join(ROOT, 'components/cadastros/GroupCountBadge.jsx'), 'utf8');\n  assert.match(badge, /countsUnavailable/);\n  assert.match(badge, /não é zero/);\n\n  const hook = fs.readFileSync(\n    path.join(ROOT, 'components/cadastros/hooks/useCadastrosAllCounts.jsx'),\n    'utf8',\n",
        "after": "\ntest('UI Cadastros distingue erro (—) de zero; banner data-counts-unavailable', () => {\n  const page = readOrganizacionalSource(path.join(ROOT, 'pages/Cadastros.jsx'), 'utf8');\n  assert.match(page, /data-counts-unavailable/);\n  assert.match(page, /countsUnavailable/);\n  assert.match(page, /Contagens indisponíveis por erro de consulta/);\n\n  const badge = readOrganizacionalSource(path.join(ROOT, 'components/cadastros/GroupCountBadge.jsx'), 'utf8');\n  assert.match(badge, /countsUnavailable/);\n  assert.match(badge, /não é zero/);\n\n  const hook = readOrganizacionalSource(\n    path.join(ROOT, 'components/cadastros/hooks/useCadastrosAllCounts.jsx'),\n    'utf8',\n"
      },
      {
        "before": "\ntest('Visualizador zera lastGoodData na troca de escopo (lista pós-contexto)', () => {\n  const src = fs.readFileSync(\n    path.join(ROOT, 'components/cadastros/VisualizadorUniversalEntidadeV24.jsx'),\n    'utf8',\n",
        "after": "\ntest('Visualizador zera lastGoodData na troca de escopo (lista pós-contexto)', () => {\n  const src = readOrganizacionalSource(\n    path.join(ROOT, 'components/cadastros/VisualizadorUniversalEntidadeV24.jsx'),\n    'utf8',\n"
      },
      {
        "before": "  assert.match(src, /Nenhum registro de/);\n  // remainder pin e36231b3 permanece autorizado\n  const rem = fs.readFileSync(\n    path.join(path.resolve('tests/helpers/scopeListCacheRemainder.js')),\n    'utf8',\n",
        "after": "  assert.match(src, /Nenhum registro de/);\n  // remainder pin e36231b3 permanece autorizado\n  const rem = readOrganizacionalSource(\n    path.join(path.resolve('tests/helpers/scopeListCacheRemainder.js')),\n    'utf8',\n"
      },
      {
        "before": "\ntest('Visualizador propaga countsUnavailable — total ≠ 0 fabricado; cross-page bloqueado', () => {\n  const src = fs.readFileSync(\n    path.join(ROOT, 'components/cadastros/VisualizadorUniversalEntidadeV24.jsx'),\n    'utf8',\n",
        "after": "\ntest('Visualizador propaga countsUnavailable — total ≠ 0 fabricado; cross-page bloqueado', () => {\n  const src = readOrganizacionalSource(\n    path.join(ROOT, 'components/cadastros/VisualizadorUniversalEntidadeV24.jsx'),\n    'utf8',\n"
      },
      {
        "before": "  assert.match(src, /Exclusao em lote bloqueada: contagem indisponivel/);\n  assert.doesNotMatch(src, /entityListSorted[\\s\\S]{0,80}totalCount/);\n  const rem = fs.readFileSync(\n    path.join(path.resolve('tests/helpers/scopeListCacheRemainder.js')),\n    'utf8',\n",
        "after": "  assert.match(src, /Exclusao em lote bloqueada: contagem indisponivel/);\n  assert.doesNotMatch(src, /entityListSorted[\\s\\S]{0,80}totalCount/);\n  const rem = readOrganizacionalSource(\n    path.join(path.resolve('tests/helpers/scopeListCacheRemainder.js')),\n    'utf8',\n"
      },
      {
        "before": "\ntest('Contatos comercial: bind imutável, erro≠form vazio, single-save', () => {\n  const orphan = fs.readFileSync(\n    path.join(ROOT, 'components/comercial/GerenciarContatosCliente.jsx'),\n    'utf8',\n",
        "after": "\ntest('Contatos comercial: bind imutável, erro≠form vazio, single-save', () => {\n  const orphan = readOrganizacionalSource(\n    path.join(ROOT, 'components/comercial/GerenciarContatosCliente.jsx'),\n    'utf8',\n"
      }
    ]
  },
  "tests/cliente-master-extras-preservation.test.js": {
    "baseline": "5bdbd31ddea88360f26b0c3b2ed4e388bc80981ffc1121689c06ab7489506203",
    "hunks": [
      {
        "before": "import test from 'node:test';\nimport assert from 'node:assert/strict';\n",
        "after": "import { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';\nconst readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, fs.readFileSync(file, ...args));\nimport test from 'node:test';\nimport assert from 'node:assert/strict';\n"
      },
      {
        "before": "    ['./helpers/clienteMasterExtrasCompositionManifest.json', '7b87bd95567c0b94772b3c725fc2695c6b82400576f0fe42cfe76f5ac326fedc'],\n  ]) {\n    const source = Buffer.from(fs.readFileSync(new URL(file, import.meta.url), 'utf8').replace(/\\r\\n/g, '\\n'));\n    assert.equal(createHash('sha256').update(source).digest('hex'), expected);\n    assert.notEqual(createHash('sha256').update(Buffer.concat([source, Buffer.from('FORGED')])).digest('hex'), expected);\n",
        "after": "    ['./helpers/clienteMasterExtrasCompositionManifest.json', '7b87bd95567c0b94772b3c725fc2695c6b82400576f0fe42cfe76f5ac326fedc'],\n  ]) {\n    const source = Buffer.from(readOrganizacionalSource(new URL(file, import.meta.url), 'utf8').replace(/\\r\\n/g, '\\n'));\n    assert.equal(createHash('sha256').update(source).digest('hex'), expected);\n    assert.notEqual(createHash('sha256').update(Buffer.concat([source, Buffer.from('FORGED')])).digest('hex'), expected);\n"
      },
      {
        "before": "for (const [file, entry] of Object.entries(clienteMasterExtrasComposition.entries)) {\n  test(file + ': keep-both bridge rejects every removed, repeated or modified composition hunk', () => {\n    const current = fs.readFileSync(file, 'utf8').replace(/\\r\\n/g, '\\n');\n    const previous = clienteMasterExtrasRemainder(file, current);\n    assert.equal(createHash('sha256').update(previous).digest('hex'), entry.hash);\n",
        "after": "for (const [file, entry] of Object.entries(clienteMasterExtrasComposition.entries)) {\n  test(file + ': keep-both bridge rejects every removed, repeated or modified composition hunk', () => {\n    const current = readOrganizacionalSource(file, 'utf8').replace(/\\r\\n/g, '\\n');\n    const previous = clienteMasterExtrasRemainder(file, current);\n    assert.equal(createHash('sha256').update(previous).digest('hex'), entry.hash);\n"
      },
      {
        "before": "\ntest('new extension guard retains its complete reviewed bytes', () => {\n  const source = fs.readFileSync(new URL('./helpers/clienteMasterExtrasRemainder.js', import.meta.url));\n  const expected = '5f579b16b02e980742defc3bbfe01238fa645826efc724e3ec898f3fc2a536e3';\n  assert.equal(createHash('sha256').update(source).digest('hex'), expected);\n",
        "after": "\ntest('new extension guard retains its complete reviewed bytes', () => {\n  const source = readOrganizacionalSource(new URL('./helpers/clienteMasterExtrasRemainder.js', import.meta.url));\n  const expected = '5f579b16b02e980742defc3bbfe01238fa645826efc724e3ec898f3fc2a536e3';\n  assert.equal(createHash('sha256').update(source).digest('hex'), expected);\n"
      },
      {
        "before": "for (const [file, entry] of Object.entries(clienteMasterExtraHunks)) {\n  test(file + ': entire previous source survives only the exact reviewed extensions', () => {\n    const current = fs.readFileSync(file, 'utf8').replace(/\\r\\n/g, '\\n');\n    const before = clienteMasterExtrasRemainder(file, current);\n    const composed = clienteMasterExtrasComposition.entries[file];\n",
        "after": "for (const [file, entry] of Object.entries(clienteMasterExtraHunks)) {\n  test(file + ': entire previous source survives only the exact reviewed extensions', () => {\n    const current = readOrganizacionalSource(file, 'utf8').replace(/\\r\\n/g, '\\n');\n    const before = clienteMasterExtrasRemainder(file, current);\n    const composed = clienteMasterExtrasComposition.entries[file];\n"
      },
      {
        "before": "for (const file of Object.keys(clienteMasterExtraHunks).filter(file => clienteContatosHunks[file])) {\n  test(file + ': actual composed source still rejects mutations through every historical entry point', () => {\n    const current = fs.readFileSync(file, 'utf8').replace(/\\r\\n/g, '\\n');\n    const [hunk] = (clienteMasterExtrasComposition.entries[file] ?? clienteMasterExtraHunks[file]).hunks[0];\n    const mutations = [current + '\\nconst unrelated = true;\\n', current.replace(hunk, ''), current + hunk,\n",
        "after": "for (const file of Object.keys(clienteMasterExtraHunks).filter(file => clienteContatosHunks[file])) {\n  test(file + ': actual composed source still rejects mutations through every historical entry point', () => {\n    const current = readOrganizacionalSource(file, 'utf8').replace(/\\r\\n/g, '\\n');\n    const [hunk] = (clienteMasterExtrasComposition.entries[file] ?? clienteMasterExtraHunks[file]).hunks[0];\n    const mutations = [current + '\\nconst unrelated = true;\\n', current.replace(hunk, ''), current + hunk,\n"
      }
    ]
  },
  "tests/legado-importador-consolidacao.test.js": {
    "baseline": "228a4731f372deb69ff62e9cfa21b5522c8af3f4dca6bc381e8f11415f3b619a",
    "hunks": [
      {
        "before": "import { clienteConferenciaRemainder } from './helpers/consolidation81Remainder.js';\nimport assert from 'node:assert/strict';\n",
        "after": "import { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';\nconst readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, fs.readFileSync(file, ...args));\nimport { clienteConferenciaRemainder } from './helpers/consolidation81Remainder.js';\nimport assert from 'node:assert/strict';\n"
      },
      {
        "before": "\ntest('importer consolidation preserves every remote consumer/reconciliation byte except the reviewed address export',()=>{\n  const current=fs.readFileSync(sourcePath,'utf8').replaceAll('\\r\\n','\\n');\n  assert.equal(current.split(exportLine).length,2);\n  assert.equal(current.replace(exportLine,''),readHead(sourcePath));\n",
        "after": "\ntest('importer consolidation preserves every remote consumer/reconciliation byte except the reviewed address export',()=>{\n  const current=readOrganizacionalSource(sourcePath,'utf8').replaceAll('\\r\\n','\\n');\n  assert.equal(current.split(exportLine).length,2);\n  assert.equal(current.replace(exportLine,''),readHead(sourcePath));\n"
      },
      {
        "before": "      .map(expression=>[expression.arguments[0].text,expression.getText(file)]));\n  };\n  const before=collect(readHead(path)),after=collect(fs.readFileSync(path,'utf8'));\n  assert.equal(before.size,13);assert.equal(after.size,23);\n  for(const [name,text] of before)assert.equal(after.get(name),text,name);\n",
        "after": "      .map(expression=>[expression.arguments[0].text,expression.getText(file)]));\n  };\n  const before=collect(readHead(path)),after=collect(readOrganizacionalSource(path,'utf8'));\n  assert.equal(before.size,13);assert.equal(after.size,23);\n  for(const [name,text] of before)assert.equal(after.get(name),text,name);\n"
      },
      {
        "before": "  }\n  assert.equal(permissionCalls,0);\n  assert.equal(clienteConferenciaRemainder('server/src/api/router.ts',fs.readFileSync('server/src/api/router.ts','utf8')),readHead('server/src/api/router.ts'));\n  assert.equal(clienteConferenciaRemainder('server/src/app.ts',fs.readFileSync('server/src/app.ts','utf8')).replaceAll('\\r\\n','\\n'),readHead('server/src/app.ts'));\n  // Baseline pós-045 contatos[] jsonb (#591 decisão a). Tip migrations bump; publication base e36231b3a7e546aa9fd2529abb8d5edb61d8189c permanece (2ª ref do canal).\n  assert.equal(execFileSync('git',['diff',\"cc7c71f5e913b8f0c19d90927bb94f51ba15de89\",'--','server/migrations'],{encoding:'utf8'}),'');\n",
        "after": "  }\n  assert.equal(permissionCalls,0);\n  assert.equal(clienteConferenciaRemainder('server/src/api/router.ts',readOrganizacionalSource('server/src/api/router.ts','utf8')),readHead('server/src/api/router.ts'));\n  assert.equal(clienteConferenciaRemainder('server/src/app.ts',readOrganizacionalSource('server/src/app.ts','utf8')).replaceAll('\\r\\n','\\n'),readHead('server/src/app.ts'));\n  // Baseline pós-045 contatos[] jsonb (#591 decisão a). Tip migrations bump; publication base e36231b3a7e546aa9fd2529abb8d5edb61d8189c permanece (2ª ref do canal).\n  assert.equal(execFileSync('git',['diff',\"cc7c71f5e913b8f0c19d90927bb94f51ba15de89\",'--','server/migrations'],{encoding:'utf8'}),'');\n"
      }
    ]
  }
};


// Exact Pedido read-summary evolution; historical router bytes and pins remain authoritative.
export const pedidoSummaryRouterHunk = {
  "before": "      res.json(await service.list(ctxFromReq(req), {\n        limit: req.query.limit === undefined ? undefined : Number(req.query.limit),\n        offset: req.query.offset === undefined ? undefined : Number(req.query.offset),\n        search: typeof req.query.search === 'string' ? req.query.search : undefined,\n        status: typeof req.query.status === 'string' ? req.query.status : undefined,\n        clienteEmpresaId: typeof req.query.clienteEmpresaId === 'string' ? req.query.clienteEmpresaId : undefined,\n        clienteId: typeof req.query.clienteId === 'string'\n          ? req.query.clienteId\n          : (typeof req.query.cliente_id === 'string' ? req.query.cliente_id : undefined),\n        tipoOperacao: typeof req.query.tipoOperacao === 'string' ? req.query.tipoOperacao : undefined,\n      }));\n",
  "after": "      if (req.query.incluir_resumo !== undefined) {\n        res.setHeader('Cache-Control', 'no-store');\n        if (req.authVerified !== true) throw new AppError(401, 'AUTH_REQUIRED', 'Verified session required');\n        const allowed = new Set(['limit','offset','search','status','clienteEmpresaId','clienteId','cliente_id','tipoOperacao',\n          'group_id','empresa_id','periodo_inicio','periodo_fim','excluir_cancelados','incluir_resumo']);\n        if (Object.entries(req.query).some(([key, value]) => !allowed.has(key) || typeof value !== 'string')) {\n          throw new AppError(422, 'VALIDATION_ERROR', 'Invalid order summary filters');\n        }\n        for (const key of ['limit', 'offset']) {\n          const value = req.query[key];\n          if (value !== undefined && (!/^\\d{1,9}$/.test(String(value)) || (key === 'limit' && Number(value) < 1 && !(value === '0' && !req.empresaId && req.query.incluir_resumo === 'true')))) {\n            throw new AppError(422, 'VALIDATION_ERROR', 'Invalid order summary pagination');\n          }\n        }\n        if ((req.query.group_id !== undefined && req.query.group_id !== req.groupId)\n          || (req.query.empresa_id !== undefined && req.query.empresa_id !== req.empresaId)\n          || (req.query.clienteId !== undefined && req.query.cliente_id !== undefined && req.query.clienteId !== req.query.cliente_id)) {\n          throw new AppError(422, 'VALIDATION_ERROR', 'Conflicting order summary scope or customer');\n        }\n      }\n      res.json(await service.list(ctxFromReq(req), {\n        limit: req.query.limit === undefined ? undefined : Number(req.query.limit),\n        offset: req.query.offset === undefined ? undefined : Number(req.query.offset),\n        search: typeof req.query.search === 'string' ? req.query.search : undefined,\n        status: typeof req.query.status === 'string' ? req.query.status : undefined,\n        clienteEmpresaId: typeof req.query.clienteEmpresaId === 'string' ? req.query.clienteEmpresaId : undefined,\n        clienteId: typeof req.query.clienteId === 'string'\n          ? req.query.clienteId\n          : (typeof req.query.cliente_id === 'string' ? req.query.cliente_id : undefined),\n        tipoOperacao: typeof req.query.tipoOperacao === 'string' ? req.query.tipoOperacao : undefined,\n        periodoInicio: req.query.periodo_inicio, periodoFim: req.query.periodo_fim,\n        excluirCancelados: req.query.excluir_cancelados, incluirResumo: req.query.incluir_resumo,\n      }, undefined, false, req.resolveAuthorizedPedidoEmpresas));\n"
};


export const pedidoSummaryClientHunks = [
  {
    "before": "import { readErpHttpSession } from './erpHttpSession.js';",
    "after": "import { readErpHttpSession, HTTP_CONTEXT_CHANGED } from './erpHttpSession.js';"
  },
  {
    "before": "    /** @param {{ limit?: number, offset?: number, search?: string, status?: string, clienteEmpresaId?: string, clienteId?: string, tipoOperacao?: string, signal?: AbortSignal }} [options] */\n    list({ limit = 50, offset = 0, search, status, clienteEmpresaId, clienteId, tipoOperacao, signal } = {}) {\n      return request('/api/v1/pedidos', { query: { limit, offset, search, status, clienteEmpresaId, clienteId, tipoOperacao }, signal, unwrap: false });\n    },\n",
    "after": "    /** @param {{ limit?: number, offset?: number, search?: string, status?: string, clienteEmpresaId?: string, clienteId?: string, tipoOperacao?: string, signal?: AbortSignal, incluirResumo?: boolean|'true'|'false', periodoInicio?: string, periodoFim?: string, excluirCancelados?: boolean|'true'|'false' }} [options] */\n    async list(options = {}) {\n      const invalid = () => createHttpError(422, { error: { code: 'VALIDATION_ERROR' } }, undefined);\n      if (!options || typeof options !== 'object' || Array.isArray(options)) throw invalid();\n      const allowed = new Set(['limit','offset','search','status','clienteEmpresaId','clienteId','tipoOperacao','signal',\n        'incluirResumo','periodoInicio','periodoFim','excluirCancelados']);\n      if (Object.keys(options).some(key => !allowed.has(key))) throw invalid();\n      const { limit = 50, offset = 0, search, status, clienteEmpresaId, clienteId, tipoOperacao, signal,\n        incluirResumo, periodoInicio, periodoFim, excluirCancelados } = options;\n      const report = incluirResumo === true || incluirResumo === 'true';\n      for (const value of [incluirResumo, excluirCancelados]) {\n        if (value !== undefined && ![true, false, 'true', 'false'].includes(value)) throw invalid();\n      }\n      if ((periodoInicio !== undefined || periodoFim !== undefined || excluirCancelados !== undefined) && !report) throw invalid();\n      if (report && (typeof periodoInicio !== 'string' || !periodoInicio.trim()\n        || typeof periodoFim !== 'string' || !periodoFim.trim()\n        || !Number.isInteger(limit) || limit < 0 || !Number.isInteger(offset) || offset < 0 || (limit === 0 && offset !== 0))) throw invalid();\n      const query = { limit, offset, search, status, clienteEmpresaId, clienteId, tipoOperacao,\n        incluir_resumo: incluirResumo, periodo_inicio: periodoInicio, periodo_fim: periodoFim, excluir_cancelados: excluirCancelados };\n      if (!report) return request('/api/v1/pedidos', { query, signal, unwrap: false });\n      // Reuse the existing bound-read lifecycle. Canonical context events permanently abort this read, including A->B->A.\n      const controller = new AbortController();\n      const invalidate = () => controller.abort();\n      const target = typeof window === 'undefined' ? null : window;\n      target?.addEventListener(HTTP_CONTEXT_CHANGED, invalidate);\n      signal?.addEventListener('abort', invalidate, { once: true });\n      if (signal?.aborted) invalidate();\n      try {\n        const page = await readFornecedor('/api/v1/pedidos', { query, signal: controller.signal, unwrap: false });\n        const meta = page?.meta, value = meta?.resumo;\n        const group = limit === 0;\n        if (!Array.isArray(page?.data) || !value || value.estado !== 'confirmado' || value.fonte !== 'Pedido'\n          || value.escopo !== (group ? 'grupo' : 'empresa') || value.natureza !== 'valor_de_pedidos'\n          || !Number.isSafeInteger(meta.total) || meta.total < 0 || value.quantidade !== meta.total\n          || typeof value.valor_total !== 'string' || !/^\\d{1,30}\\.\\d{6}$/.test(value.valor_total)\n          || typeof value.ticket_medio !== 'string' || !/^\\d{1,30}\\.\\d{6}$/.test(value.ticket_medio)\n          || value.periodo?.inicio !== periodoInicio || value.periodo?.fim !== periodoFim || value.periodo?.fim_exclusivo !== true\n          || value.excluir_cancelados !== (excluirCancelados === true || excluirCancelados === 'true')\n          || (group && (meta.modo !== 'somente_resumo' || meta.limit !== 0 || meta.offset !== 0 || page.data.length !== 0\n            || !Array.isArray(value.empresas) || value.empresas.length > 100 || value.consistencia !== 'snapshot_unico'))) {\n          throw createHttpError(503, { error: { code: 'PEDIDO_RESUMO_UNAVAILABLE' } }, undefined);\n        }\n        if (group) {\n          const companies = value.empresas;\n          if (new Set(companies.map(row => row?.empresa_id)).size !== companies.length\n            || companies.some(row => !row || typeof row.empresa_id !== 'string' || !row.empresa_id\n              || !Number.isSafeInteger(row.quantidade) || row.quantidade < 0\n              || typeof row.valor_total !== 'string' || !/^\\d{1,30}\\.\\d{6}$/.test(row.valor_total)\n              || typeof row.ticket_medio !== 'string' || !/^\\d{1,30}\\.\\d{6}$/.test(row.ticket_medio))\n            || companies.reduce((sum, row) => sum + row.quantidade, 0) !== meta.total\n            || companies.reduce((sum, row) => sum + BigInt(row.valor_total.replace('.', '')), 0n)\n              !== BigInt(value.valor_total.replace('.', ''))) {\n            throw createHttpError(503, { error: { code: 'PEDIDO_RESUMO_UNAVAILABLE' } }, undefined);\n          }\n        }\n        if (controller.signal.aborted) throw createHttpError(409, { error: { code: 'CONTEXT_CHANGED' } }, undefined);\n        return page;\n      } finally {\n        target?.removeEventListener(HTTP_CONTEXT_CHANGED, invalidate);\n        signal?.removeEventListener('abort', invalidate);\n      }\n    },\n"
  }
];

const supplierPageTotalHunks = [
  [
    "        assertSupplierScope();\n        const result = await fornecedorReadApi.list({ search: debouncedSearch?.trim(), limit: pageSize, offset: skip, signal });\n        if (!Array.isArray(result?.items) || typeof result.hasMore !== 'boolean'\n          || (result.total !== undefined && (!Number.isSafeInteger(result.total) || result.total < result.items.length))) {\n          throw new Error('FORNECEDOR_PAGE_INVALID');\n        }\n        return result;\n      }\n",
    "        assertSupplierScope();\n        const result = await fornecedorReadApi.list({ search: debouncedSearch?.trim(), limit: pageSize, offset: skip, signal });\n        if (!Array.isArray(result?.items) || typeof result.hasMore !== 'boolean') throw new Error('FORNECEDOR_PAGE_INVALID');\n        return result;\n      }\n"
  ],
  [
    "    enabled: !!ENTITY && contextoValido && canViewCadastro && !clienteHttpSemPiloto && (!scopedPageRead || supplierMatches) && (!tabelaPrecoHttp || Boolean(empresaId)) && search === debouncedSearch,\n  });\n  const pageTotal = (produtoHttp || tabelaPrecoHttp || fornecedorHttp) && supplierMatches && canViewCadastro && !isError ? rawItems?.total : undefined;\n  const displayedCountUnavailable = pageTotal === undefined && countsUnavailable\n    && (!fornecedorHttp || isError || (!isFetching && status !== 'pending' && supplierMatches && canViewCadastro));\n  const clientePageTotal = clienteHttpPage && supplierMatches && canViewCadastro && !isError ? rawItems?.total : undefined;\n\n",
    "    enabled: !!ENTITY && contextoValido && canViewCadastro && !clienteHttpSemPiloto && (!scopedPageRead || supplierMatches) && (!tabelaPrecoHttp || Boolean(empresaId)) && search === debouncedSearch,\n  });\n  const pageTotal = (produtoHttp || tabelaPrecoHttp) && supplierMatches && canViewCadastro && !isError ? rawItems?.total : undefined;\n  const clientePageTotal = clienteHttpPage && supplierMatches && canViewCadastro && !isError ? rawItems?.total : undefined;\n\n"
  ],
  [
    "          <Badge\n            variant=\"outline\"\n            className={\"rounded-sm font-bold tabular-nums min-w-[32px] text-center \" + (displayedCountUnavailable ? \"bg-amber-50 text-amber-800 border-amber-200\" : \"bg-blue-50 text-blue-700 border-blue-200\")}\n            title={displayedCountUnavailable ? \"Contagem indisponível (erro de consulta — não é zero)\" : undefined}\n            data-counts-unavailable={displayedCountUnavailable ? \"true\" : \"false\"}\n          >\n            {pageTotal !== undefined ? pageTotal.toLocaleString(\"pt-BR\") : displayedCountUnavailable\n              ? <span aria-label=\"Contagem indisponível\">—</span>\n              : !countKnown\n",
    "          <Badge\n            variant=\"outline\"\n            className={\"rounded-sm font-bold tabular-nums min-w-[32px] text-center \" + (countsUnavailable ? \"bg-amber-50 text-amber-800 border-amber-200\" : \"bg-blue-50 text-blue-700 border-blue-200\")}\n            title={countsUnavailable ? \"Contagem indisponível (erro de consulta — não é zero)\" : undefined}\n            data-counts-unavailable={countsUnavailable ? \"true\" : \"false\"}\n          >\n            {pageTotal !== undefined ? pageTotal.toLocaleString(\"pt-BR\") : countsUnavailable\n              ? <span aria-label=\"Contagem indisponível\">—</span>\n              : !countKnown\n"
  ],
  [
    "          {scopedPageRead && !supplierMatches ? \"aguardando contexto\" : clienteHttpPage\n            ? clientePageTotal !== undefined ? clientePageTotal + \" total\" : isError ? \"total indisponível\" : \"total …\"\n            : pageTotal !== undefined ? pageTotal + \" total\" : displayedCountUnavailable\n            ? \"total indisponível\"\n            : !countKnown\n",
    "          {scopedPageRead && !supplierMatches ? \"aguardando contexto\" : clienteHttpPage\n            ? clientePageTotal !== undefined ? clientePageTotal + \" total\" : isError ? \"total indisponível\" : \"total …\"\n            : pageTotal !== undefined ? pageTotal + \" total\" : countsUnavailable\n            ? \"total indisponível\"\n            : !countKnown\n"
  ]
];

// Only the reviewed Cliente–Empresa POST, PATCH, unblock and restore changes are projected onto its pre-#778 source.
export const clienteEmpresaPatchHunks = [
  {
    "after": "          created_by, updated_by, tabela_preco_id\n        ) VALUES (\n          $1,$2,$3,true,$4,$5,false,$6,$7,$8,$9,$10,$11,$12,$13,$14,$14,$15",
    "before": "          created_by, updated_by\n        ) VALUES (\n          $1,$2,$3,true,$4,$5,false,$6,$7,$8,$9,$10,$11,$12,$13,$14,$14"
  },
  {
    "after": "          data.imported_at ?? null,\n          actorId ?? null,\n          data.tabela_preco_id ?? null,",
    "before": "          data.imported_at ?? null,\n          actorId ?? null,"
  },
  {
    "after": "function rethrowEmpresaPreferenceError(error: unknown): never {\n  if (!(error instanceof Error) || (error as { code?: string }).code !== 'P0001') throw error;\n  if (error.message.startsWith('TABELA_PRECO_NOT_AUTHORIZED:')) {\n    throw new AppError(409, 'TABELA_PRECO_NOT_AUTHORIZED', 'Price table unavailable in company');\n  }\n  if (error.message.startsWith('CONDICAO_PAGAMENTO_NOT_AUTHORIZED:')) {\n    throw new AppError(409, 'CONDICAO_PAGAMENTO_NOT_AUTHORIZED', 'Payment condition unavailable in company');\n  }\n  throw error;\n}\n\nfunction mapClienteEmpresa(row: Record<string, unknown>): ClienteEmpresa {\n",
    "before": "function mapClienteEmpresa(row: Record<string, unknown>): ClienteEmpresa {\n"
  },
  {
    "after": "    const current = await this.getEmpresaLink(scope, clienteId, empresaId, executor);\n    if (!current) return null;\n    // PostgreSQL fires UPDATE OF even when SET assigns the previous value.\n    // Revalidate both locked preferences only on operational changes (triggers 013 and 014).\n    const operational = data.situacao_comercial !== undefined || data.habilitado_operacao !== undefined\n      || data.tabela_preco_id !== undefined || data.condicao_pagamento_id !== undefined;\n    const preferenceSql = operational ? ', tabela_preco_id=$14, condicao_pagamento_id=$15' : '';\n    const result = await client.query(\n      `UPDATE cliente_empresas SET\n        situacao_comercial=COALESCE($1,situacao_comercial), habilitado_operacao=COALESCE($2,habilitado_operacao), observacao_comercial=$3,\n        origem=$4, legacy_id=$5, legacy_code=$6, source_system=$7,\n        migration_batch=$8, imported_at=$9, updated_by=$10${preferenceSql}\n       WHERE group_id=$11 AND cliente_id=$12 AND empresa_id=$13\n       RETURNING *`,\n      [\n        data.situacao_comercial ?? null,\n        data.habilitado_operacao ?? null,\n        data.observacao_comercial === undefined\n          ? current.observacao_comercial\n          : data.observacao_comercial,\n        data.origem ?? current.origem,\n        data.legacy_id === undefined ? current.legacy_id : data.legacy_id,\n        data.legacy_code === undefined ? current.legacy_code : data.legacy_code,\n        data.source_system === undefined ? current.source_system : data.source_system,\n        data.migration_batch === undefined ? current.migration_batch : data.migration_batch,\n        data.imported_at === undefined ? current.imported_at : data.imported_at,\n        actorId ?? null,\n        scope.groupId,\n        clienteId,\n        empresaId,\n        ...(operational ? [\n          data.tabela_preco_id === undefined ? current.tabela_preco_id : data.tabela_preco_id,\n          data.condicao_pagamento_id === undefined ? current.condicao_pagamento_id : data.condicao_pagamento_id,\n        ] : []),\n      ],\n    ).catch(rethrowEmpresaPreferenceError);\n",
    "before": "    const current = await this.getEmpresaLink(scope, clienteId, empresaId, executor);\n    if (!current) return null;\n    const result = await client.query(\n      `UPDATE cliente_empresas SET\n        situacao_comercial=$1, habilitado_operacao=$2, observacao_comercial=$3,\n        tabela_preco_id=$4, condicao_pagamento_id=$5,\n        origem=$6, legacy_id=$7, legacy_code=$8, source_system=$9,\n        migration_batch=$10, imported_at=$11, updated_by=$12\n       WHERE group_id=$13 AND cliente_id=$14 AND empresa_id=$15\n       RETURNING *`,\n      [\n        data.situacao_comercial ?? current.situacao_comercial,\n        data.habilitado_operacao ?? current.habilitado_operacao,\n        data.observacao_comercial === undefined\n          ? current.observacao_comercial\n          : data.observacao_comercial,\n        data.tabela_preco_id === undefined\n          ? current.tabela_preco_id\n          : data.tabela_preco_id,\n        data.condicao_pagamento_id === undefined ? current.condicao_pagamento_id : data.condicao_pagamento_id,\n        data.origem ?? current.origem,\n        data.legacy_id === undefined ? current.legacy_id : data.legacy_id,\n        data.legacy_code === undefined ? current.legacy_code : data.legacy_code,\n        data.source_system === undefined ? current.source_system : data.source_system,\n        data.migration_batch === undefined ? current.migration_batch : data.migration_batch,\n        data.imported_at === undefined ? current.imported_at : data.imported_at,\n        actorId ?? null,\n        scope.groupId,\n        clienteId,\n        empresaId,\n      ],\n    );\n"
  },
  {
    "after": "    // Only unblock must fire the UPDATE OF triggers (013 and 014). Blocking must remain possible.\n    const preferenceSql = blocked ? '' : ', tabela_preco_id=tabela_preco_id, condicao_pagamento_id=condicao_pagamento_id';\n    const result = await (executor ?? this.db).query(\n      `UPDATE cliente_empresas SET\n        bloqueado=$1,\n        motivo_bloqueio=CASE WHEN $1 THEN $2 ELSE NULL END,\n        bloqueado_em=CASE WHEN $1 THEN timezone('utc', now()) ELSE NULL END,\n        bloqueado_por=CASE WHEN $1 THEN $3::uuid ELSE NULL END,\n        updated_by=$3${preferenceSql}\n       WHERE group_id=$4 AND cliente_id=$5 AND empresa_id=$6 AND ativo=true\n       RETURNING *`,\n      [blocked, motivo ?? null, actorId ?? null, scope.groupId, clienteId, empresaId],\n    ).catch(rethrowEmpresaPreferenceError);\n",
    "before": "    const result = await (executor ?? this.db).query(\n      `UPDATE cliente_empresas SET\n        bloqueado=$1,\n        motivo_bloqueio=CASE WHEN $1 THEN $2 ELSE NULL END,\n        bloqueado_em=CASE WHEN $1 THEN timezone('utc', now()) ELSE NULL END,\n        bloqueado_por=CASE WHEN $1 THEN $3::uuid ELSE NULL END,\n        updated_by=$3\n       WHERE group_id=$4 AND cliente_id=$5 AND empresa_id=$6 AND ativo=true\n       RETURNING *`,\n      [blocked, motivo ?? null, actorId ?? null, scope.groupId, clienteId, empresaId],\n    );\n"
  },
  {
    "after": "    // Revalidate both stored preferences via the UPDATE OF triggers (013 and 014).\n    const result = await (executor ?? this.db).query(\n      `UPDATE cliente_empresas SET\n        ativo=true, situacao_comercial='ATIVO', habilitado_operacao=true,\n        tabela_preco_id=tabela_preco_id, condicao_pagamento_id=condicao_pagamento_id, updated_by=$1\n       WHERE group_id=$2 AND cliente_id=$3 AND empresa_id=$4 AND ativo=false\n       RETURNING *`,\n      [actorId ?? null, scope.groupId, clienteId, empresaId],\n    ).catch(rethrowEmpresaPreferenceError);\n",
    "before": "    const result = await (executor ?? this.db).query(\n      `UPDATE cliente_empresas SET\n        ativo=true, situacao_comercial='ATIVO', habilitado_operacao=true,\n        updated_by=$1\n       WHERE group_id=$2 AND cliente_id=$3 AND empresa_id=$4 AND ativo=false\n       RETURNING *`,\n      [actorId ?? null, scope.groupId, clienteId, empresaId],\n    );\n"
  }
];

export function clienteEmpresaPatchRemainder(source) {
 let result = source.replace(/\r\n/g, '\n');
 for (const {after, before} of clienteEmpresaPatchHunks) {
  assert.equal(result.split(after).length, 2, 'Exact Cliente–Empresa POST, PATCH, unblock or restore hunk');
  result = result.replace(after, () => before);
 }
 return result;
}

export function organizacionalRemainder(file, source) {
 if (file === 'src/components/cadastros/VisualizadorUniversalEntidadeV24.jsx' && source.includes('const displayedCountUnavailable =')) {
  for (const [reviewed, historical] of supplierPageTotalHunks) {
   assert.equal(source.split(reviewed).length, 2, 'Exact supplier page total hunk');
   source = source.replace(reviewed, () => historical);
  }
 }
 source=cadastroKpiRemainder(file,source);
 if(file==='src/api/httpApiClient.js' && pedidoSummaryClientHunks.some(({after})=>source.replace(/\r\n/g,'\n').includes(after))) {
  const crlf=source.includes('\r\n'); source=source.replace(/\r\n/g,'\n');
  for(const {after,before} of pedidoSummaryClientHunks) {
   assert.equal(source.split(after).length,2,'Exact Pedido summary client hunk');
   source=source.replace(after,()=>before);
  }
  if(crlf) source=source.replace(/\n/g,'\r\n');
 }
 if(file==='server/src/api/router.ts' && /incluir_resumo|Invalid order summary/.test(source)) {
  const normalized=source.replace(/\r\n/g,'\n');
  assert.equal(normalized.split(pedidoSummaryRouterHunk.after).length,2,'Exact Pedido summary route hunk');
  const previous=normalized.replace(pedidoSummaryRouterHunk.after,()=>pedidoSummaryRouterHunk.before);
  source=source.includes('\r\n')?previous.replace(/\n/g,'\r\n'):previous;
 }
 source=produtoCatalogoRemainder(file,source);
 const entry=entries[file]; if(!entry) return source;
 let result=source.replace(/\r\n/g,'\n');
 if(file==='server/src/repositories/postgresClienteRepository.ts' && result.includes('  private async setActive(')){
  const reviewed="  private async setActive(scope: Scope, id: string, active: boolean, executor?: DbQueryExecutor): Promise<Cliente | null> {\n    if (!executor) return this.db.withTransaction(query => this.setActive(scope, id, active, query));\n    const current = await this.getById(scope, id, executor, { forUpdate: true });\n    if (!current) return null;\n    const result = await executor.query(\n      `UPDATE clientes SET ativo=$1, status=$2\n       WHERE group_id=$3 AND id=$4\n       RETURNING *, to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"') AS cliente_updated_at_canonical`,\n      [active, active ? 'Ativo' : 'Inativo', scope.groupId, id],\n    );\n    const row = result.rows[0] as Record<string, unknown> | undefined;\n    return row ? mapCliente(row) : null;\n  }\n\n  softDelete(scope: Scope, id: string,executor?:DbQueryExecutor) {\n    return this.setActive(scope, id, false, executor);\n  }\n\n  restore(scope: Scope, id: string,executor?:DbQueryExecutor) {\n    return this.setActive(scope, id, true, executor);\n  }\n\n";
  const historical="  softDelete(scope: Scope, id: string,executor?:DbQueryExecutor) {\n    return this.update(scope, id, { ativo: false, status: 'Inativo' },executor);\n  }\n\n  restore(scope: Scope, id: string,executor?:DbQueryExecutor) {\n    return this.update(scope, id, { ativo: true, status: 'Ativo' },executor);\n  }\n\n";
  assert.equal(result.split(reviewed).length,2,'Exact Cliente lifecycle update');
  result=result.replace(reviewed,()=>historical);
 }

 const supplierReadOnly = {
  'server/src/app.ts': [
   'const fornecedorService = (config.fornecedorHttpEnabled === true || config.fornecedorHttpReadOnly === true) && !useMemory',
   'const fornecedorService = config.fornecedorHttpEnabled === true && !useMemory',
  ],
  'server/src/api/router.ts': [
   'mountFornecedorRoutes(router, deps.fornecedorService, ctxFromReq, deps.config.fornecedorHttpReadOnly === true);',
   'mountFornecedorRoutes(router, deps.fornecedorService, ctxFromReq);',
  ],
 }[file];
 if(supplierReadOnly && result.includes(supplierReadOnly[0])){
  assert.equal(result.split(supplierReadOnly[0]).length,2,'Exact supplier read-only wiring');
  result=result.replace(...supplierReadOnly);
 }
 if(file==='src/components/cadastros/VisualizadorUniversalEntidadeV24.jsx') {
  const civilDateImport = "import { formatarDataCadastro } from './formatarDataCadastro';\n";
  const civilDateFormat = '      const data = formatarDataCadastro(value);\n      if (data) return data;';
  const historicalDateFormat = '      const d = new Date(value);\n      if (!isNaN(d.getTime())) return d.toLocaleDateString("pt-BR");';
  if (result.includes(civilDateImport) || result.includes(civilDateFormat)) {
   assert.equal(result.split(civilDateImport).length, 2, 'Exact civil date import');
   assert.equal(result.split(civilDateFormat).length, 2, 'Exact civil date formatting');
   result = result.replace(civilDateImport, '').replace(civilDateFormat, historicalDateFormat);
  }
  const supplierDetailHunks = [
   [
    "import FornecedorHttpDetalheDialog from '@/components/cadastros/fornecedor/FornecedorHttpDetalheDialog';",
    "import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';",
   ],
   [
    "      <FornecedorHttpDetalheDialog\n        open={showSupplierDetail}\n        onClose={() => setSupplierDetail(null)}\n        isPending={supplierDetailQuery.isPending}\n        isError={supplierDetailQuery.isError}\n        data={supplierDetailQuery.data}\n      />",
    "      {showSupplierDetail && (\n        <Dialog open onOpenChange={open => { if (!open) setSupplierDetail(null); }}>\n          <DialogContent>\n            <DialogHeader><DialogTitle>Fornecedor</DialogTitle></DialogHeader>\n            {supplierDetailQuery.isPending && <span>Carregando...</span>}\n            {supplierDetailQuery.isError && <p role=\"alert\">Não foi possível consultar o fornecedor.</p>}\n            {supplierDetailQuery.data && (\n              <dl className=\"grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm\">\n                {[[\"codigo\", \"Código\"], [\"nome\", \"Nome\"], [\"razao_social\", \"Razão social\"],\n                  [\"nome_fantasia\", \"Nome fantasia\"], [\"status\", \"Status\"]].map(([field, label]) => (\n                  <React.Fragment key={field}>\n                    <dt className=\"text-slate-500\">{label}</dt>\n                    <dd className=\"min-w-0 break-words\">{supplierDetailQuery.data[field] || \"—\"}</dd>\n                  </React.Fragment>\n                ))}\n              </dl>\n            )}\n          </DialogContent>\n        </Dialog>\n      )}",
   ],
  ];
  for (const [reviewed, historical] of supplierDetailHunks) {
   if (result.includes(reviewed)) {
    assert.equal(result.split(reviewed).length, 2, 'Exact FornecedorHttpDetalheDialog hunk');
    result = result.replace(reviewed, () => historical);
   }
  }
 }
 if(file==='tests/legado-importador-consolidacao.test.js') {
  const concurrentRetryProof = [
   ["test('importer consolidation preserves every remote consumer/reconciliation byte outside the reviewed address export and concurrent identity retry',()=>{", "test('importer consolidation preserves every remote consumer/reconciliation byte except the reviewed address export',()=>{"],
   ["  const retry = `    const codigoLegado = String(mapped.codigo_legado);\n    let identity = await service.findByLegacyIdentity(ctx, sourceSystem, codigoLegado);\n    const suggestion = await service.sugerirVinculo(ctx, { documento: mapped.documento });\n    if (!identity && !suggestion.sugestao) return null;\n    // The unique-document winner may commit between these two reads.\n    if (!identity && suggestion.sugestao) {\n      identity = await service.findByLegacyIdentity(ctx, sourceSystem, codigoLegado);\n    }`;\n  const previous = `    const identity = await service.findByLegacyIdentity(ctx, sourceSystem, String(mapped.codigo_legado));\n    const suggestion = await service.sugerirVinculo(ctx, { documento: mapped.documento });\n    if (!identity && !suggestion.sugestao) return null;`;\n  assert.equal(current.split(retry).length,2);\n  assert.equal(current.replace(exportLine,'').replace(retry,previous),readHead(sourcePath));", "  assert.equal(current.replace(exportLine,''),readHead(sourcePath));"],
  ];
  if(result.includes(concurrentRetryProof[0][0])){
   for(const [reviewed,historical] of concurrentRetryProof){
    assert.equal(result.split(reviewed).length,2,'Exact legacy concurrent retry proof');
    result=result.replace(reviewed,()=>historical);
   }
  }
  const approved="  // Include the reviewed 046 migration, while still rejecting any other catalogue change.\n  assert.equal(execFileSync('git',['diff','7d69e43ab','--','server/migrations'],{encoding:'utf8'}),'');\n";
  const prior=entry.hunks.at(-1).after.match(/^  \/\/ Baseline[^\n]+\n[^\n]+\n/m)[0];
  if(result.includes(approved)){
   assert.equal(result.split(approved).length,2);
   result=result.replace(approved,prior);
  }
 }
 if (file === 'tests/cursor-callback-record-state.test.js') {
  const presentationProofHunks = [
    ["import {empresaFormPresentationRemainder} from './helpers/empresaFormPresentationRemainder.js';\n", ""],
    ["// Reviewed copy and GrupoEmpresarial presentation; surrounding permission and save code remain checked.\nconst reviewedFormPresentation = {\n  ApiExterna: [\n    [\"alert('Sem permissão para salvar APIs externas.');\", \"alert('Sem permissao para salvar APIs externas.');\"],\n  ],\n  ChatbotCanal: [\n    [\"alert('Sem permissão para salvar canais de chatbot.');\", \"alert('Sem permissao para salvar canais de chatbot.');\"],\n  ],\n  ChatbotIntent: [\n    [\"alert('Sem permissão para salvar intents do chatbot.');\", \"alert('Sem permissao para salvar intents do chatbot.');\"],\n  ],\n  ConfiguracaoIntegracao: [\n    [\"alert(dadosIniciais?.id ? \\\"Sem permissão para editar integracoes.\\\" : \\\"Sem permissão para criar integracoes.\\\");\", \"alert(dadosIniciais?.id ? \\\"Sem permissao para editar integracoes.\\\" : \\\"Sem permissao para criar integracoes.\\\");\"],\n    [\"alert(\\\"Empresa obrigatória para configuração de marketplace.\\\");\", \"alert(\\\"Empresa obrigatoria para configuracao de marketplace.\\\");\"],\n    [\"alert(\\\"Nome da integração ou marketplace é obrigatório\\\");\", \"alert(\\\"Nome da integracao ou marketplace e obrigatorio\\\");\"],\n  ],\n  ConfiguracaoWhatsApp: [\n    [\"alert(dadosIniciais?.id ? \\\"Sem permissão para editar configuracao do WhatsApp.\\\" : \\\"Sem permissão para criar configuracao do WhatsApp.\\\");\", \"alert(dadosIniciais?.id ? \\\"Sem permissao para editar configuracao do WhatsApp.\\\" : \\\"Sem permissao para criar configuracao do WhatsApp.\\\");\"],\n    [\"alert(\\\"Provedor e número do WhatsApp são obrigatórios.\\\");\", \"alert(\\\"Provedor e numero do WhatsApp sao obrigatorios.\\\");\"],\n  ],\n  EventoNotificacao: [\n    [\"alert('Sem permissão para salvar eventos/notificações.');\", \"alert('Sem permissao para salvar eventos/notificacoes.');\"],\n  ],\n  GatewayPagamento: [\n    [\"alert('Sem permissão para salvar gateways de pagamento.');\", \"alert('Sem permissao para salvar gateways de pagamento.');\"],\n  ],\n  ParametroCaixaDiario: [\n    [\"alert('Sem permissão para salvar parâmetros do caixa diário.');\", \"alert('Sem permissao para salvar parametros do caixa diario.');\"],\n  ],\n  ParametroConciliacaoBancaria: [\n    [\"alert('Sem permissão para salvar parâmetros de conciliação bancária.');\", \"alert('Sem permissao para salvar parametros de conciliacao bancaria.');\"],\n  ],\n  ParametroPortalCliente: [\n    [\"alert('Sem permissão para salvar parâmetros do portal do cliente.');\", \"alert('Sem permissao para salvar parametros do portal do cliente.');\"],\n  ],\n  ParametroRecebimentoNFe: [\n    [\"alert('Sem permissão para salvar parâmetros de recebimento de NF-e.');\", \"alert('Sem permissao para salvar parametros de recebimento de NF-e.');\"],\n  ],\n  ParametroRoteirizacao: [\n    [\"alert('Sem permissão para salvar parâmetros de roteirização.');\", \"alert('Sem permissao para salvar parametros de roteirizacao.');\"],\n  ],\n  TabelaPreco: [\n    [\"alert(dadosIniciais?.id ? 'Sem permissão para editar tabela de preco.' : 'Sem permissão para criar tabela de preco.');\", \"alert(dadosIniciais?.id ? 'Sem permissao para editar tabela de preco.' : 'Sem permissao para criar tabela de preco.');\"],\n    [\"alert('Preencha os campos obrigatórios');\", \"alert('Preencha os campos obrigatorios');\"],\n  ],\n  CadastroFiscal: [\n    [\"alert(dadosIniciais?.id ? 'Sem permissão para editar cadastro fiscal.' : 'Sem permissão para criar cadastro fiscal.');\", \"alert(dadosIniciais?.id ? 'Sem permissao para editar cadastro fiscal.' : 'Sem permissao para criar cadastro fiscal.');\"],\n    [\"alert('Preencha os campos obrigatórios');\", \"alert('Preencha os campos obrigatorios');\"],\n  ],\n  GrupoEmpresarial: [\n    [\n      \"    if (!podeSalvar) {\\n      alert(dadosIniciais?.id ? \\\"Sem permissão para editar grupo empresarial.\\\" : \\\"Sem permissão para criar grupo empresarial.\\\");\\n      return;\",\n      \"    if (!podeSalvar) {\\n      alert(dadosIniciais?.id ? \\\"Sem permissao para editar grupo empresarial.\\\" : \\\"Sem permissao para criar grupo empresarial.\\\");\\n      return;\",\n    ],\n    [\n      \"    if (!podeExcluir) {\\n      alert(\\\"Sem permissão para excluir grupo empresarial.\\\");\\n      return;\",\n      \"    if (!podeExcluir) {\\n      alert(\\\"Sem permissao para excluir grupo empresarial.\\\");\\n      return;\",\n    ],\n    [\n      \"    if (!podeEditar) {\\n      alert(\\\"Sem permissão para alterar status do grupo empresarial.\\\");\\n      return;\",\n      \"    if (!podeEditar) {\\n      alert(\\\"Sem permissao para alterar status do grupo empresarial.\\\");\\n      return;\",\n    ],\n    [\n      \"      <div>\\n        <Label htmlFor=\\\"grupoempresarial-nome-do-grupo\\\">Nome do Grupo *</Label>\\n        <Input id=\\\"grupoempresarial-nome-do-grupo\\\" value={formData.nome} onChange={(e) => setFormData({ ...formData, nome: e.target.value })} placeholder=\\\"Ex.: Grupo CPA…\\\" disabled={!podeSalvar} data-permission=\\\"Cadastros.Organizacional.editar\\\" data-action=\\\"editar-nome-grupo\\\" data-sensitive />\\n      </div>\",\n      \"      <div>\\n        <Label>Nome do Grupo *</Label>\\n        <Input value={formData.nome} onChange={(e) => setFormData({ ...formData, nome: e.target.value })} placeholder=\\\"Ex: Grupo CPA\\\" disabled={!podeSalvar} data-permission=\\\"Cadastros.Organizacional.editar\\\" data-action=\\\"editar-nome-grupo\\\" data-sensitive />\\n      </div>\",\n    ],\n    [\n      \"      <div>\\n        <Label htmlFor=\\\"grupoempresarial-descricao\\\">Descrição</Label>\\n        <Textarea id=\\\"grupoempresarial-descricao\\\" value={formData.descricao || \\\"\\\"} onChange={(e) => setFormData({ ...formData, descricao: e.target.value })} placeholder=\\\"Descrição do grupo empresarial…\\\" rows={2} disabled={!podeSalvar} data-permission=\\\"Cadastros.Organizacional.editar\\\" data-action=\\\"editar-descricao-grupo\\\" data-sensitive />\\n      </div>\",\n      \"      <div>\\n        <Label>Descricao</Label>\\n        <Textarea value={formData.descricao || \\\"\\\"} onChange={(e) => setFormData({ ...formData, descricao: e.target.value })} placeholder=\\\"Descricao do grupo empresarial...\\\" rows={2} disabled={!podeSalvar} data-permission=\\\"Cadastros.Organizacional.editar\\\" data-action=\\\"editar-descricao-grupo\\\" data-sensitive />\\n      </div>\",\n    ],\n    [\n      \"        <div>\\n          <Label htmlFor=\\\"grupoempresarial-cnpj-do-grupo\\\">CNPJ do Grupo</Label>\\n          <Input id=\\\"grupoempresarial-cnpj-do-grupo\\\" value={formData.cnpj || \\\"\\\"} onChange={(e) => setFormData({ ...formData, cnpj: e.target.value })} placeholder=\\\"00.000.000/0001-00…\\\" disabled={!podeSalvar} data-permission=\\\"Cadastros.Organizacional.editar\\\" data-action=\\\"editar-cnpj-grupo\\\" data-sensitive />\\n        </div>\",\n      \"        <div>\\n          <Label>CNPJ do Grupo</Label>\\n          <Input value={formData.cnpj || \\\"\\\"} onChange={(e) => setFormData({ ...formData, cnpj: e.target.value })} placeholder=\\\"00.000.000/0001-00\\\" disabled={!podeSalvar} data-permission=\\\"Cadastros.Organizacional.editar\\\" data-action=\\\"editar-cnpj-grupo\\\" data-sensitive />\\n        </div>\",\n    ],\n    [\n      \"        <div>\\n          <Label htmlFor=\\\"grupoempresarial-inscricao-estadual\\\">Inscricao Estadual</Label>\\n          <Input id=\\\"grupoempresarial-inscricao-estadual\\\" value={formData.inscricao_estadual || ''} onChange={(e) => setFormData({ ...formData, inscricao_estadual: e.target.value })} disabled={!podeEditarIE} data-permission={isHttpBackendMode ? 'Fiscal.tabelas_fiscais.editar' : 'Cadastros.Organizacional.editar'} data-action=\\\"editar-inscricao-grupo\\\" data-sensitive />\\n        </div>\",\n      \"        <div>\\n          <Label>Inscricao Estadual</Label>\\n          <Input value={formData.inscricao_estadual || ''} onChange={(e) => setFormData({ ...formData, inscricao_estadual: e.target.value })} disabled={!podeEditarIE} data-permission={isHttpBackendMode ? 'Fiscal.tabelas_fiscais.editar' : 'Cadastros.Organizacional.editar'} data-action=\\\"editar-inscricao-grupo\\\" data-sensitive />\\n        </div>\",\n    ],\n    [\n      \"        </div>\\n        <Switch checked={formData.governanca_consolidada} onCheckedChange={(v) => setFormData({ ...formData, governanca_consolidada: v })} disabled={!podeSalvar || isHttpBackendMode} data-permission=\\\"Cadastros.GrupoEmpresarial.governanca\\\" data-action=\\\"alternar-governanca-grupo\\\" data-sensitive aria-label=\\\"Governanca Consolidada\\\" />\\n      </div>\",\n      \"        </div>\\n        <Switch checked={formData.governanca_consolidada} onCheckedChange={(v) => setFormData({ ...formData, governanca_consolidada: v })} disabled={!podeSalvar || isHttpBackendMode} data-permission=\\\"Cadastros.GrupoEmpresarial.governanca\\\" data-action=\\\"alternar-governanca-grupo\\\" data-sensitive />\\n      </div>\",\n    ],\n  ],\n  Usuario: [\n    [\"alert(dadosIniciais?.id ? 'Sem permissão para editar usuarios.' : 'Sem permissão para convidar usuarios.');\", \"alert(dadosIniciais?.id ? 'Sem permissao para editar usuarios.' : 'Sem permissao para convidar usuarios.');\"],\n  ],\n  ConfiguracaoBoletos: [\n    [\"alert(dadosIniciais?.id ? \\\"Sem permissão para editar configuracao de boletos.\\\" : \\\"Sem permissão para criar configuracao de boletos.\\\");\", \"alert(dadosIniciais?.id ? \\\"Sem permissao para editar configuracao de boletos.\\\" : \\\"Sem permissao para criar configuracao de boletos.\\\");\"],\n    [\"alert(\\\"Provedor e API Key são obrigatórios.\\\");\", \"alert(\\\"Provedor e API Key sao obrigatorios.\\\");\"],\n  ],\n  Webhook: [\n    [\"alert('Sem permissão para salvar webhooks.');\", \"alert('Sem permissao para salvar webhooks.');\"],\n  ],\n};\n\n", ""],
    ["  let source = fs.readFileSync(file, 'utf8');\n  for (const [current, previous] of reviewedFormPresentation[name] || []) {\n    assert.equal(source.split(current).length, 2, current);\n    source = source.replace(current, () => previous);\n  }\n  const after = parse(file, cadastroCodigoRegistroRemainder(file, organizacionalSourceForPath(file, source)));", "  const after = parse(file, cadastroCodigoRegistroRemainder(file, readOrganizacionalSource(file, 'utf8')));"],
    ["const reviewedPayloadFormPresentation = {\n  \"cadastros/EmpresaFormCompleto.jsx\": [\n    [\"toast.error('Seu perfil não permite editar empresas.');\", \"toast.error('Seu perfil nao permite editar empresas.');\"],\n    [\"toast.error('Seu perfil não permite criar empresas.');\", \"toast.error('Seu perfil nao permite criar empresas.');\"],\n    [\"toast.error('Preencha Razão Social e CNPJ');\", \"toast.error('Preencha Razao Social e CNPJ');\"],\n    [\"toast.error('Seu perfil não permite excluir empresas.');\", \"toast.error('Seu perfil nao permite excluir empresas.');\"],\n    [\"toast.error('Seu perfil não permite alterar status de empresas.');\", \"toast.error('Seu perfil nao permite alterar status de empresas.');\"],\n  ],\n  \"cadastros/TransportadoraForm.jsx\": [\n    [\"toast({ title: \\\"Seu perfil não permite editar transportadoras.\\\", variant: \\\"destructive\\\" });\", \"toast({ title: \\\"Seu perfil nao permite editar transportadoras.\\\", variant: \\\"destructive\\\" });\"],\n    [\"toast({ title: \\\"Seu perfil não permite criar transportadoras.\\\", variant: \\\"destructive\\\" });\", \"toast({ title: \\\"Seu perfil nao permite criar transportadoras.\\\", variant: \\\"destructive\\\" });\"],\n    [\"toast({ title: \\\"Seu perfil não permite excluir transportadoras.\\\", variant: \\\"destructive\\\" });\", \"toast({ title: \\\"Seu perfil nao permite excluir transportadoras.\\\", variant: \\\"destructive\\\" });\"],\n  ],\n  \"cadastros/ProdutoForm.jsx\": [\n    [\"toast.error(dadosIniciais?.id ? \\\"Sem permissão para editar produtos.\\\" : \\\"Sem permissão para criar produtos.\\\");\", \"toast.error(dadosIniciais?.id ? \\\"Sem permissao para editar produtos.\\\" : \\\"Sem permissao para criar produtos.\\\");\"],\n    [\"toast.error(\\\"Descrição do produto é obrigatória.\\\");\", \"toast.error(\\\"Descricao do produto e obrigatoria.\\\");\"],\n  ],\n  \"cadastros/TabelaPrecoFormCompleto.jsx\": [\n    [\"toast.error('Seu perfil não permite excluir tabelas de preço');\", \"toast.error('Seu perfil nao permite excluir tabelas de preco');\"],\n    [\"toast.error('Selecione um grupo ou empresa antes de salvar a tabela de preço');\", \"toast.error('Selecione um grupo ou empresa antes de salvar a tabela de preco');\"],\n    [\"toast.error('Seu perfil não permite salvar tabelas de preço');\", \"toast.error('Seu perfil nao permite salvar tabelas de preco');\"],\n  ],\n};\n\n", ""],
    ["    let source = fs.readFileSync(path, 'utf8');\n    if (file === 'cadastros/EmpresaForm.jsx') source = empresaFormPresentationRemainder(source);\n    for (const [current, previous] of reviewedPayloadFormPresentation[file] || []) {\n      assert.equal(source.split(current).length, 2, current);\n      source = source.replace(current, () => previous);\n    }\n    const after = parse(path, iaResponseValidationRemainder(path, organizacionalSourceForPath(path, source)));", "    const after = parse(path, iaResponseValidationRemainder(path, readOrganizacionalSource(path, 'utf8')));"],
    ["  const tree = parse(path, fs.readFileSync(path, 'utf8'));", "  const tree = parse(path, readOrganizacionalSource(path, 'utf8'));"],
  ];
  if (result.includes(presentationProofHunks[0][0])) {
   for (const [current, prior] of presentationProofHunks) {
    assert.equal(result.split(current).length, 2, 'Exact callback presentation proof hunk');
    result = result.replace(current, () => prior);
   }
  }
 }
 if(createHash('sha256').update(result).digest('hex')===entry.baseline) return result;
 for(const {before,after} of entry.hunks) {
  assert.equal(result.split(after).length,2,`Exact organizational hunk: ${file}: ${after.slice(0,80)}`);
  result=result.replace(after,before);
 }
 return result;
}
export function organizacionalSourceForPath(file, source) {
 if(typeof source!=='string') return source;
 const name=decodeURIComponent(String(file)).replaceAll('\\','/');
 const key=Object.keys(entries).find(k=>name===k||name.endsWith('/'+k));
 const legacyFields = {
  'src/components/rh/ColaboradorForm.jsx': "'Pessoas', 'Colaborador', 'codigo_vendedor_legado'",
  'src/components/cadastros/TabelaPrecoForm.jsx': "'Produtos', 'TabelaPreco', 'codigo_tabela_legado'",
  'src/components/cadastros/TabelaPrecoFormCompleto.jsx': "'Produtos', 'TabelaPreco', 'codigo_tabela_legado'",
 };
 const legacyPath = Object.keys(legacyFields).find(path => name === path || name.endsWith('/' + path));
 if (legacyPath) {
  const expression = `hasFieldPermission('Cadastros', ${legacyFields[legacyPath]}, 'editar');`;
  const reviewed = `const podeEditarCodigoLegado = ${expression}`;
  if (source.includes(reviewed)) {
   assert.equal(source.split(reviewed).length, 2);
   source = source.replace(reviewed, `const podeEditarCodigoLegado = isAdmin() || ${expression}`);
  }
 }
 if (source.includes('useIntegrationConfigScope')) {
  const integrationForm = ['ConfiguracaoBoletosForm.jsx', 'ConfiguracaoWhatsAppForm.jsx']
    .find(form => name.endsWith('/' + form));
  if (integrationForm) source = integrationConfigScopeRemainder('src/components/cadastros/' + integrationForm, source);
 }
 if (name.endsWith('/GatewayPagamentoForm.jsx') && source.includes('const podeListarEmpresas')) source = gatewayCompanyScopeRemainder(source);
 if (key === 'server/src/repositories/postgresClienteRepository.ts') source = clienteEmpresaPatchRemainder(source);
 return key?organizacionalRemainder(key,source):source;
}
