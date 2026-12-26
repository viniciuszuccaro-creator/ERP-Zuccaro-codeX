import assert from 'node:assert/strict';

const hunks = {
  'src/components/estoque/estoque-launchpad/KPIsEstoque.jsx': [{
    before: '  produtosAtivos, \n',
    after: '  produtosAtivos,\n  produtosTitulo = "Total Produtos",\n',
  }, {
    before: '>Total Produtos</CardTitle>',
    after: '>{produtosTitulo}</CardTitle>',
  }, {
    before: '<p className="text-xs text-slate-500">ativos</p>',
    after: '<p className="text-xs text-slate-500">no catálogo</p>',
  }, {
    before: '  produtosRevenda = 0,\n  produtosProducao = 0',
    after: '  produtosRevenda,\n  produtosProducao',
  }, {
    before: '{produtosRevenda}',
    after: '{produtosRevenda ?? 0}',
  }, {
    before: '{produtosProducao}',
    after: '{produtosProducao ?? 0}',
  }],
  "src/api/httpApiClient.js": [
    {
      "before": "      throw createHttpError(response.status, payload, requestId);\n    }\n    return unwrap && payload?.data !== undefined ? payload.data : payload;\n  }\n",
      "after": "      throw createHttpError(response.status, payload, requestId);\n    }\n    if (typeof window !== 'undefined' && /^(POST|PATCH|DELETE|PUT)$/.test(method) &&\n        /^\\/api\\/v1\\/(clientes|produtos|fornecedores)(?:\\/|$)/.test(path)) {\n      window.dispatchEvent(new Event('erp-cadastro-http-changed'));\n    }\n    return unwrap && payload?.data !== undefined ? payload.data : payload;\n  }\n"
    },
    {
      "before": "        return [];\n      },\n      async count(query = {}) {\n        const page = await readFilterPage(query, undefined, 1, 0, false);\n        const total = page?.meta?.total;\n        if (typeof total !== 'number' || !Number.isSafeInteger(total) || total < 0) {\n",
      "after": "        return [];\n      },\n      async count(query = {}, signal) {\n        const page = await readFilterPage(query, undefined, basePath === '/api/v1/clientes' ? 0 : 1, 0, false, signal);\n        const total = page?.meta?.total;\n        if (typeof total !== 'number' || !Number.isSafeInteger(total) || total < 0) {\n"
    },
    {
      "before": "    entities,\n    fornecedores: {\n      /** @param {{search?: string, limit?: number, offset?: number, signal?: AbortSignal}} [options] */\n      list({ search, limit, offset, signal } = {}) {\n",
      "after": "    entities,\n    fornecedores: {\n      summary(signal) {\n        return readFornecedor('/api/v1/fornecedores/resumo', { signal });\n      },\n      /** @param {{search?: string, limit?: number, offset?: number, signal?: AbortSignal}} [options] */\n      list({ search, limit, offset, signal } = {}) {\n"
    }
  ],
  "src/api/base44Client.js": [
    {
      "before": "}\n\nexport async function listHttpClientePage(payload, signal) {\n  if (!isHttpClienteListMode || !httpHybridClient) throw new Error('Cliente HTTP indisponivel');\n",
      "after": "}\n\nexport function countHttpClientes(filter, signal) {\n  if (!isHttpClienteListMode || !httpHybridClient) throw new Error('Cliente HTTP indisponivel');\n  return httpHybridClient.entities.Cliente.count(filter, signal);\n}\n\nexport async function listHttpClientePage(payload, signal) {\n  if (!isHttpClienteListMode || !httpHybridClient) throw new Error('Cliente HTTP indisponivel');\n"
    }
  ],
  "src/pages/Comercial.jsx": [
    {
      "before": "import React, { Suspense, useEffect } from \"react\";\nimport { base44 } from \"@/api/base44Client\";\nimport { useQuery, useQueryClient } from \"@tanstack/react-query\";\nimport { Users, ShoppingCart, FileText, TrendingUp, ShieldCheck, Truck, Package, AlertCircle, LayoutDashboard } from \"lucide-react\";\n",
      "after": "import React, { Suspense, useEffect } from \"react\";\nimport { base44, countHttpClientes, isHttpBackendMode } from \"@/api/base44Client\";\nimport { useQuery, useQueryClient } from \"@tanstack/react-query\";\nimport { Users, ShoppingCart, FileText, TrendingUp, ShieldCheck, Truck, Package, AlertCircle, LayoutDashboard } from \"lucide-react\";\n"
    },
    {
      "before": "import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from \"@/components/ui/resizable\";\nimport useComercialDerivedData from \"@/components/comercial/hooks/useComercialDerivedData\";\n\nconst ClientesTab = React.lazy(() => import(\"../components/comercial/ClientesTab\"));\n",
      "after": "import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from \"@/components/ui/resizable\";\nimport useComercialDerivedData from \"@/components/comercial/hooks/useComercialDerivedData\";\n\nimport { useCadastroHttpKpi } from \"@/components/lib/useCadastroHttpKpi\";\n\nconst ClientesTab = React.lazy(() => import(\"../components/comercial/ClientesTab\"));\n"
    },
    {
      "before": "  const contextoValido = Boolean(groupId && (scopeType === 'grupo' || empresaId));\n  const contextQueryKey = [scopeType, groupId, empresaId];\n  const bloqueadoSemEmpresa = !contextoValido;\n\n",
      "after": "  const contextoValido = Boolean(groupId && (scopeType === 'grupo' || empresaId));\n  const contextQueryKey = [scopeType, groupId, empresaId];\n  const clientesKpi = useCadastroHttpKpi('Cliente', {\n    enabled: isHttpBackendMode && canSeeComercial && contextoValido && !propostaIntegrada,\n    groupId, empresaId: estaNoGrupo ? null : empresaId,\n  }, async signal => {\n    const [ativos, inativos] = await Promise.all([\n      countHttpClientes({ ativo: true }, signal), countHttpClientes({ ativo: false }, signal),\n    ]);\n    return { total: ativos + inativos, ativos };\n  });\n  const bloqueadoSemEmpresa = !contextoValido;\n\n"
    },
    {
      "before": "                  <>\n                    <KPIsComercial\n                      totalClientes={null}\n                      clientesAtivos={null}\n                      totalPedidos={pedidosFiltrados.length}\n                      totalVendas={totalVendas}\n",
      "after": "                  <>\n                    <KPIsComercial\n                      totalClientes={clientesKpi.data?.total ?? clientesKpi.status}\n                      clientesAtivos={clientesKpi.data?.ativos ?? clientesKpi.status}\n                      totalPedidos={pedidosFiltrados.length}\n                      totalVendas={totalVendas}\n"
    }
  ],
  "src/pages/Compras.jsx": [
    {
      "before": "import React, { Suspense } from \"react\";\nimport { base44 } from \"@/api/base44Client\";\nimport { useQuery } from \"@tanstack/react-query\";\nimport { Building2, Users, ShoppingCart, FileText, Upload, Package } from \"lucide-react\";\n",
      "after": "import React, { Suspense } from \"react\";\nimport { base44, isHttpBackendMode } from \"@/api/base44Client\";\nimport { useQuery } from \"@tanstack/react-query\";\nimport { Building2, Users, ShoppingCart, FileText, Upload, Package } from \"lucide-react\";\n"
    },
    {
      "before": "import { Button } from \"@/components/ui/button\";\n\nconst FornecedoresTab = React.lazy(() => import(\"../components/compras/FornecedoresTab\"));\nconst OrdensCompraTab = React.lazy(() => import(\"../components/compras/OrdensCompraTab\"));\n",
      "after": "import { Button } from \"@/components/ui/button\";\n\nimport { useCadastroHttpKpi } from \"@/components/lib/useCadastroHttpKpi\";\nimport { fornecedorReadApi } from \"@/api/httpApiClient\";\n\nconst FornecedoresTab = React.lazy(() => import(\"../components/compras/FornecedoresTab\"));\nconst OrdensCompraTab = React.lazy(() => import(\"../components/compras/OrdensCompraTab\"));\n"
    },
    {
      "before": "export default function Compras() {\n  const { hasPermission, isLoading: loadingPermissions } = usePermissions();\n  const { filtrarPorContexto, getFiltroContexto, empresaAtual, grupoAtual, createInContext } = useContextoVisual();\n  const { user } = useUser();\n  const { openWindow } = useWindow();\n",
      "after": "export default function Compras() {\n  const { hasPermission, isLoading: loadingPermissions } = usePermissions();\n  const { filtrarPorContexto, getFiltroContexto, estaNoGrupo, empresaAtual, grupoAtual, createInContext } = useContextoVisual();\n  const { user } = useUser();\n  const { openWindow } = useWindow();\n"
    },
    {
      "before": "  });\n\n  const { data: totalFornecedores = 0 } = useQuery({\n    queryKey: ['fornecedores-count-compras', contextKey],\n",
      "after": "  });\n\n  const fornecedoresKpi = useCadastroHttpKpi('Fornecedor', {\n    enabled: isHttpBackendMode && contextoValido && !loadingPermissions &&\n      (hasPermission('Compras', null, 'visualizar') || hasPermission('Compras', null, 'ver')),\n    groupId, empresaId: estaNoGrupo ? null : empresaAtual?.id,\n  }, async signal => {\n    const result = await fornecedorReadApi.summary(signal);\n    if (!Number.isSafeInteger(result?.total) || !Number.isSafeInteger(result?.ativos) ||\n      result.ativos < 0 || result.total < result.ativos) throw new Error('FORNECEDOR_SUMMARY_INVALID');\n    return result;\n  });\n\n  const { data: totalFornecedores = 0 } = useQuery({\n    queryKey: ['fornecedores-count-compras', contextKey],\n"
    },
    {
      "before": "          filter: getFiltroContexto('empresa_dona_id', true)\n        });\n        return response.data?.count || fornecedores.length;\n      } catch {\n        return fornecedores.length;\n",
      "after": "          filter: getFiltroContexto('empresa_dona_id', true)\n        });\n        return response.data?.count ?? fornecedores.length;\n      } catch {\n        return fornecedores.length;\n"
    },
    {
      "before": "    staleTime: 60000,\n    retry: 1,\n    enabled: contextoValido\n  });\n\n",
      "after": "    staleTime: 60000,\n    retry: 1,\n    enabled: contextoValido && !isHttpBackendMode\n  });\n\n"
    },
    {
      "before": "        <ModuleKPIs>\n          <KPIsCompras\n            totalFornecedores={totalFornecedores}\n            fornecedoresAtivos={fornecedoresAtivos}\n            totalOrdens={ordensCompraFiltradas.length}\n            totalCompras={totalCompras}\n",
      "after": "        <ModuleKPIs>\n          <KPIsCompras\n            totalFornecedores={isHttpBackendMode ? fornecedoresKpi.data?.total ?? fornecedoresKpi.status : totalFornecedores}\n            fornecedoresAtivos={isHttpBackendMode ? fornecedoresKpi.data?.ativos ?? fornecedoresKpi.status : fornecedoresAtivos}\n            totalOrdens={ordensCompraFiltradas.length}\n            totalCompras={totalCompras}\n"
    }
  ],
  "src/pages/Estoque.jsx": [
    {
      "before": "import React, { Suspense, useState, useMemo } from \"react\";\nimport { base44 } from \"@/api/base44Client\";\nimport { useQuery } from \"@tanstack/react-query\";\nimport { Box, TrendingUp, PackageCheck, PackageMinus, PackageOpen, Clock, BarChart3, Sparkles, ArrowLeftRight, Download } from \"lucide-react\";\n",
      "after": "import { useCadastroHttpKpi } from \"@/components/lib/useCadastroHttpKpi\";\nimport React, { Suspense, useState, useMemo } from \"react\";\nimport { base44, getHttpProdutoApi, isHttpBackendMode } from \"@/api/base44Client\";\nimport { useQuery } from \"@tanstack/react-query\";\nimport { Box, TrendingUp, PackageCheck, PackageMinus, PackageOpen, Clock, BarChart3, Sparkles, ArrowLeftRight, Download } from \"lucide-react\";\n"
    },
    {
      "before": "  // Query removida - VisualizadorUniversalEntidade busca os dados\n\n  // ✅ Contagens via backend otimizado - CARREGA TUDO para cálculo correto\n  const { data: contagensTotais = { total: 0, revenda: 0, producao: 0, estoqueBaixo: 0 }, isLoading: loadingContagens, refetch: refetchContagens } = useQuery({\n    queryKey: ['produtos-contagens-dashboard', contextKey],\n    queryFn: async () => {\n",
      "after": "  // Query removida - VisualizadorUniversalEntidade busca os dados\n\n  const produtosKpi = useCadastroHttpKpi('Produto', {\n    enabled: isHttpBackendMode && canSeeEstoque && contextoValido,\n    groupId, empresaId: estaNoGrupo ? null : empresaAtual?.id,\n  }, async signal => {\n    const page = await getHttpProdutoApi().listCatalogPage({ limit: 1, offset: 0, signal });\n    const total = page?.meta?.total;\n    if (!Number.isSafeInteger(total) || total < 0) throw new Error('PRODUTO_TOTAL_INVALID');\n    return total;\n  });\n\n  // ✅ Contagens via backend otimizado - CARREGA TUDO para cálculo correto\n  const { data: contagensTotais = { total: 0, revenda: 0, producao: 0, estoqueBaixo: 0 }, refetch: refetchContagens } = useQuery({\n    queryKey: ['produtos-contagens-dashboard', contextKey],\n    queryFn: async () => {\n"
    },
    {
      "before": "    refetchOnWindowFocus: false,\n    refetchInterval: false,\n    enabled: canSeeEstoque && contextoValido\n  });\n\n",
      "after": "    refetchOnWindowFocus: false,\n    refetchInterval: false,\n    enabled: !isHttpBackendMode && canSeeEstoque && contextoValido\n  });\n\n"
    },
    {
      "before": "  React.useEffect(() => {\n    const unsubscribe = base44.entities.Produto.subscribe(() => {\n      if (contextoValido) refetchContagens();\n    });\n    return unsubscribe;\n",
      "after": "  React.useEffect(() => {\n    const unsubscribe = base44.entities.Produto.subscribe(() => {\n      if (!isHttpBackendMode && contextoValido) refetchContagens();\n    });\n    return unsubscribe;\n"
    },
    {
      "before": "        <ModuleKPIs>\n          <KPIsEstoque\n            produtosAtivos={contagensTotais.total}\n            produtosBaixoEstoque={contagensTotais.estoqueBaixo}\n            totalReservado={totalReservado}\n            estoqueDisponivel={estoqueDisponivel}\n            produtosRevenda={contagensTotais.revenda}\n            produtosProducao={contagensTotais.producao}\n          />\n        </ModuleKPIs>\n",
      "after": "        <ModuleKPIs>\n          <KPIsEstoque\n            produtosTitulo={isHttpBackendMode ? \"Produtos ativos\" : \"Total Produtos\"}\n            produtosAtivos={isHttpBackendMode ? produtosKpi.data ?? produtosKpi.status : contagensTotais.total}\n            produtosBaixoEstoque={isHttpBackendMode ? \"—\" : contagensTotais.estoqueBaixo}\n            totalReservado={totalReservado}\n            estoqueDisponivel={estoqueDisponivel}\n            produtosRevenda={isHttpBackendMode ? \"—\" : contagensTotais.revenda}\n            produtosProducao={isHttpBackendMode ? \"—\" : contagensTotais.producao}\n          />\n        </ModuleKPIs>\n"
    }
  ]
};

const pedidosComercial = [
  {
    "before": "    pedidosExternosPendentes,\n    totalVendas,\n    ticketMedio,\n    pedidosPendentesAprovacao,",
    "after": "    pedidosExternosPendentes,\n    pedidosPendentesAprovacao,"
  },
  {
    "before": "                      totalPedidos={pedidosFiltrados.length}\n                      totalVendas={totalVendas}\n                      ticketMedio={ticketMedio}",
    "after": "                      groupId={groupId}\n                      empresaId={estaNoGrupo ? null : empresaId}\n                      scopeType={scopeType}\n                      hasPermission={hasPermission}\n                      loadingPermissions={loadingPermissions}"
  }
];

const pedidoBaixas = [
  "    /** @param {string} id @param {{parcela: number, limite?: number, cursor?: string|null, signal?: AbortSignal}} options */",
  "    consultarBaixas(id, { parcela, limite, cursor, signal }) {",
  "      return request(`/api/v1/pedidos/${encodeURIComponent(id)}/titulos/baixas`, { query: { parcela, limite, cursor }, signal });",
  "    },",
  "    /** @param {string} id @param {{parcela: number, evento: string, valor: string, motivo: string}} body @param {{signal?: AbortSignal}} [options] */",
  "    estornarBaixa(id, body, { signal } = {}) {",
  "      return request(`/api/v1/pedidos/${encodeURIComponent(id)}/titulos/estorno`, { method: 'POST', body, signal });",
  "    },",
];

export function cadastroKpiRemainder(file, source) {
  if (file === 'src/api/httpApiClient.js' && /consultarBaixas\(|estornarBaixa\(/.test(source)) {
    const eol = source.includes('\r\n') ? '\r\n' : '\n';
    const exact = pedidoBaixas.join(eol) + eol;
    assert.equal(source.split(exact).length, 2, 'Exact Pedido payment and reversal methods');
    const anchor = "    baixarTitulo(id, body, { signal } = {}) { return request(`/api/v1/pedidos/${encodeURIComponent(id)}/titulos/baixa`, { method: 'POST', body, signal }); }," + eol;
    assert.ok(source.includes(anchor + exact), 'Payment methods must follow baixarTitulo');
    source = source.replace(exact, '');
  }
  if (file === 'src/pages/Comercial.jsx' && pedidosComercial.some(({ after }) => source.includes(after))) {
    for (const { before, after } of pedidosComercial) {
      assert.equal(source.split(after).length, 2, 'Exact Comercial official summary hunk');
      source = source.replace(after, () => before);
    }
  }
  const edits = hunks[file];
  if (!edits?.some(({ after }) => source.includes(after))) return source;
  for (const { before, after } of edits) {
    assert.equal(source.split(after).length, 2, 'Exact cadastro KPI hunk');
    source = source.replace(after, () => before);
  }
  return source;
}
