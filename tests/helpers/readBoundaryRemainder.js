import assert from 'node:assert/strict';

const scalarFunction = "/** @param {unknown} value */\nexport function displayScalar(value) {\n  return typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value)) ? value : null;\n}\n";
const userBefore = "      const err = new Error('Authentication required');\n      err.status = 401;\n      err.authType = 'auth_required';";
const userAfter = "      const err = Object.assign(new Error('Authentication required'), { status: 401, authType: 'auth_required' });";
export const readBoundaryHunks = {
  'src/lib/utils.js': [[scalarFunction, '', 1]],
  'src/components/chatbot/ChatbotFilaEspera.jsx': [
    ["import { displayScalar } from '@/lib/utils';\n", '', 1],
    ...['cliente_nome', 'prioridade', 'canal', 'status', 'sentimento_geral'].map(field => [`displayScalar(conversa.${field})`, `conversa.${field}`, 1]),
  ],
  'src/pages/OrcamentoSite.jsx': [
    ['import { displayScalar } from "@/lib/utils";\n', '', 1],
    ['displayScalar(p.descricao)', 'p.descricao', 1],
    ['displayScalar(p.codigo) || displayScalar(p.slug_site) || ""', 'p.codigo || p.slug_site || ""', 1],
  ],
  'src/components/lib/UserContext.jsx': [[userAfter, userBefore, 2]],
  'src/components/comercial/CentralCliente360Panel.jsx': [
    ["import { invalidatePedidoAfterWrite } from './pedidoCache.js';\n", "", 1],
    ["        invalidate:()=>Promise.all([\n          queryClient.invalidateQueries({queryKey:['cliente-central-360',groupId,empresaId,actorId,clienteId,sessionKey],refetchType:isCrmConversionScopeCurrent(openedScope,renderedScope.current,readErpHttpSession())?'active':'none'}),\n          invalidatePedidoAfterWrite(queryClient,openedScope,readErpHttpSession()),\n        ])});", "        invalidate:()=>queryClient.invalidateQueries({queryKey:['cliente-central-360',groupId,empresaId,actorId,clienteId,sessionKey]})});", 1],
    // Entrada de pedido limitada à Central. Mantém o hash anterior do restante.
    ['  viaCentralVendas = false,\n', '', 1],
    ["    if(kind==='pedido'&&!canCreatePedido)return;\n", '', 1],
    ['const canCreatePedido=viaCentralVendas&&', 'const canCreatePedido=', 1],
    [
      "          {/* Fail-closed UI: Cadastro só monta com permissão editar (≠ só disabled). */}\n          {cadastroAllowed ? (\n            <Button type=\"button\" size=\"sm\" variant=\"outline\" onClick={openCadastro}\n              disabled={Boolean(openingRecord.cliente)}\n              title=\"Editar cadastro do cliente\" data-permission=\"Cadastros.Cliente.editar\" data-action=\"central360-abrir-cadastro-cliente\">\n              <Building2 className=\"mr-2 h-4 w-4\" />{openingRecord.cliente ? ' Abrindo…' : ' Cadastro'}\n            </Button>\n          ) : null}",
      "          <Button type=\"button\" size=\"sm\" variant=\"outline\" onClick={openCadastro}\n            disabled={!cadastroAllowed || Boolean(openingRecord.cliente)}\n            title=\"Editar cadastro do cliente\" data-permission=\"Cadastros.Cliente.editar\" data-action=\"central360-abrir-cadastro-cliente\">\n            <Building2 className=\"mr-2 h-4 w-4\" /> Cadastro\n          </Button>",
      1,
    ],
    ['  isHttpApiError,\n  readHttpErrorBodyCode,\n', '', 1],
    ['const status = isHttpApiError(query.error) ? query.error.status : undefined;', 'const status = query.error?.status;', 1],
    ['const code = isHttpApiError(query.error) ? query.error.code || readHttpErrorBodyCode(query.error.body) : undefined;', 'const code = query.error?.code || query.error?.body?.error?.code;', 1],
    ["import ObraClienteHttpPanel from '@/components/comercial/obras/ObraClienteHttpPanel';\n", '', 1],
    ['  const [showObrasManager, setShowObrasManager] = useState(false);\n', '', 1],
    ['    setShowObrasManager(false);\n', '', 1],
    [
      "        {!permissionsLoading && hasPermission('Cadastros', 'obra', 'visualizar') ? (\n"
        + '          <div className="space-y-2">\n'
        + '            <div className="flex justify-end">\n'
        + '              <Button\n'
        + '                type="button"\n'
        + '                size="sm"\n'
        + '                variant="outline"\n'
        + '                data-action="central360-gerenciar-obras"\n'
        + '                onClick={() => setShowObrasManager((prev) => !prev)}\n'
        + '              >\n'
        + '                <HardHat className="mr-1.5 h-3.5 w-3.5" />\n'
        + "                {showObrasManager ? 'Ocultar Gestão de Obras' : 'Gerenciar Obras'}\n"
        + '              </Button>\n'
        + '            </div>\n'
        + '            {showObrasManager ? (\n'
        + '              <ObraClienteHttpPanel\n'
        + '                clienteId={clienteId}\n'
        + "                groupId={groupId || ''}\n"
        + "                empresaId={empresaId || ''}\n"
        + "                userId={actorId || ''}\n"
        + '                locaisCliente={Array.isArray(blocks.locais?.data) ? blocks.locais.data : []}\n'
        + "                empresasDisponiveis={(Array.isArray(blocks.empresas?.data) ? blocks.empresas.data : []).map((e) => ({ id: e.empresa_id, nome_fantasia: e.nome_fantasia || e.razao_social || e.empresa_id?.slice(0, 8) }))}\n"
        + "                canCreate={!permissionsLoading && hasPermission('Cadastros', 'obra', 'criar')}\n"
        + "                canEdit={!permissionsLoading && hasPermission('Cadastros', 'obra', 'editar')}\n"
        + "                canLinkEmpresa={!permissionsLoading && hasPermission('Cadastros', 'obra', 'vincular-empresa')}\n"
        + '                onChanged={() => {\n'
        + '                  queryClient.invalidateQueries({\n'
        + "                    queryKey: ['cliente-central-360', groupId, empresaId, actorId, clienteId, sessionKey],\n"
        + '                  });\n'
        + '                }}\n'
        + '              />\n'
        + '            ) : null}\n'
        + '          </div>\n'
        + '        ) : null}\n',
      '',
      1,
    ],
  ],
  'src/components/comercial/centralCliente360Pagination.js': [
    [' * @template {Record<string, number>} T\n * @param {T} limits', ' * @param {Record<string, number>} limits', 1],
    [' * @returns {{[K in keyof T]: number} & Record<string, number>}\n', '', 1],
  ],
  'src/components/lib/useOrigemPedido.jsx': [['gcTime: 10 * 60 * 1000, // 10 minutos', 'cacheTime: 10 * 60 * 1000, // 10 minutos', 1]],
  // Recuperação #401: remontar WidgetFechamentoPedidos no Dashboard (RBAC Comercial).
  'src/pages/Dashboard.jsx': [
    [
      'const WidgetFechamentoPedidos = React.lazy(() => import("@/components/comercial/WidgetFechamentoPedidos"));\n',
      '',
      1,
    ],
    [
      '          {/* Fechamento de pedidos — recurso existente reconectado ao Dashboard */}\n' +
        '          {canSeeComercial && (\n' +
        '            <ErrorBoundary fallback={<div className="text-sm text-slate-500 p-3">Widget de fechamento indisponível.</div>}>\n' +
        '              <Suspense fallback={<div className="h-24 rounded-md bg-slate-100 animate-pulse" />}>\n' +
        '                <WidgetFechamentoPedidos empresaId={empresaAtual?.id || null} />\n' +
        '              </Suspense>\n' +
        '            </ErrorBoundary>\n' +
        '          )}\n\n',
      '',
      1,
    ],
  ],
};
// Reviewed Site quote permissions from PR #1317.
const quoteRbacHunks = [
  ["import OrcamentoAutomaticoIA from \"@/components/site/OrcamentoAutomaticoIA\";\nimport usePermissions from \"@/components/lib/usePermissions\";\nimport ProtectedSection from \"@/components/security/ProtectedSection\";\nimport {\n", "import OrcamentoAutomaticoIA from \"@/components/site/OrcamentoAutomaticoIA\";\nimport {\n"],
  ["  const queryClient = useQueryClient();\n  const { hasPermission, isLoading: loadingPermissions } = usePermissions();\n  const { empresaAtual, grupoAtual, filterInContext, createInContext } = useContextoVisual();\n  const canView = !loadingPermissions && (\n    hasPermission(\"Comercial\", \"orcamento\", \"visualizar\")\n    || hasPermission(\"Comercial\", \"pedido\", \"visualizar\")\n    || hasPermission(\"Comercial\", null, \"visualizar\")\n  );\n  const canCreate = !loadingPermissions && (\n    hasPermission(\"Comercial\", \"orcamento\", \"criar\")\n    || hasPermission(\"Comercial\", \"pedido\", \"criar\")\n    || hasPermission(\"Comercial\", null, \"criar\")\n  );\n\n", "  const queryClient = useQueryClient();\n  const { empresaAtual, grupoAtual, filterInContext, createInContext } = useContextoVisual();\n\n"],
  ["    queryFn: async () => filterInContext(\"TabelaPreco\", {}, undefined, 50),\n    enabled: !!empresaAtual?.id && canView,\n    staleTime: 60000,\n", "    queryFn: async () => filterInContext(\"TabelaPreco\", {}, undefined, 50),\n    enabled: !!empresaAtual?.id,\n    staleTime: 60000,\n"],
  ["    },\n    enabled: !!empresaAtual?.id && canView && (tabelaId === \"auto\" ? tabelas?.length > 0 : !!tabelaId),\n    staleTime: 60000,\n", "    },\n    enabled: !!empresaAtual?.id && (tabelaId === \"auto\" ? tabelas?.length > 0 : !!tabelaId),\n    staleTime: 60000,\n"],
  ["    },\n    enabled: !!empresaAtual?.id && canView,\n    staleTime: 30000,\n", "    },\n    enabled: !!empresaAtual?.id,\n    staleTime: 30000,\n"],
  ["    },\n    enabled: !!empresaAtual?.id && canView,\n    staleTime: 120000,\n", "    },\n    enabled: !!empresaAtual?.id,\n    staleTime: 120000,\n"],
  ["    mutationFn: async () => {\n      if (!canCreate) {\n        throw new Error(\"Sem permissão para criar orçamento ou pedido pelo site.\");\n      }\n      assertSiteCheckout({\n", "    mutationFn: async () => {\n      assertSiteCheckout({\n"],
  ["  return (\n    <ProtectedSection module=\"Comercial\" action=\"visualizar\">\n    <div className=\"w-full h-full min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 lg:p-6\" data-permission=\"Comercial.orcamento.visualizar\">\n      <div className=\"max-w-7xl mx-auto space-y-4\">\n", "  return (\n    <div className=\"w-full h-full min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 lg:p-6\">\n      <div className=\"max-w-7xl mx-auto space-y-4\">\n"],
  ["                </div>\n                <Button\n                  disabled={!canCreate || !cartItems.length || checkoutMutation.isPending}\n                  data-permission=\"Comercial.orcamento.criar\"\n                  onClick={() => checkoutMutation.mutate()}\n                  className=\"w-full bg-emerald-600 hover:bg-emerald-700\"\n                >\n                  <CreditCard className=\"w-4 h-4 mr-2\"/> Finalizar Checkout\n", "                </div>\n                <Button disabled={!cartItems.length || checkoutMutation.isPending} onClick={() => checkoutMutation.mutate()} className=\"w-full bg-emerald-600 hover:bg-emerald-700\">\n                  <CreditCard className=\"w-4 h-4 mr-2\"/> Finalizar Checkout\n"],
  ["    </div>\n    </ProtectedSection>\n  );\n", "    </div>\n  );\n"]
];

export function readBoundaryRemainder(file, text) {
  const hunks = readBoundaryHunks[file];
  if (!hunks) return text;
  let source = text.replace(/\r\n/g, '\n');
  if (file === 'src/pages/OrcamentoSite.jsx' && source.includes('const canCreate = !loadingPermissions')) {
    for (const [current, previous] of quoteRbacHunks) {
      assert.equal(source.split(current).length, 2, 'Exact quote permission edit');
      source = source.replace(current, () => previous);
    }
  }

  for (const [current, previous, count] of hunks) {
    assert.equal(source.split(current).length - 1, count, `${file}: exact read boundary hunk`);
    source = source.split(current).join(previous);
  }
  if (file === 'src/components/lib/useOrigemPedido.jsx') {
    assert.ok(source.endsWith('export default useOrigemPedido;\n'), 'one final LF at existing export');
    source = source.slice(0, -1);
  }
  return source;
}
