import assert from 'node:assert/strict';

// Project the reviewed Price editor changes out of unrelated historical contracts.
const entries = {
  "src/components/cadastros/TabelaPrecoFormCompleto.jsx": {
    "marker": "const podeSalvarItens =",
    "hunks": [
      [
        "import React, { useState, useEffect } from \"react\";\nimport { readErpHttpSession } from '@/api/erpHttpSession';\nimport { base44, isHttpBackendMode } from \"@/api/base44Client\";\nimport { createTabelaPrecoAtomicHttp, listTabelaPrecoItensForEdit, updateTabelaPrecoAtomicHttp } from \"@/api/tabelaPrecoHttp\";\nimport { buildTabelaPrecoCreateAtomicPayload, buildTabelaPrecoUpdateAtomicPayload } from \"./tabelaPreco/tabelaPrecoHttpPolicy\";\nimport { validarPrecificacaoTabelaIA } from '@/components/lib/iaResponsePolicy';\n",
        "import React, { useState, useEffect } from \"react\";\nimport { base44, isHttpBackendMode } from \"@/api/base44Client\";\nimport { createTabelaPrecoAtomicHttp, updateTabelaPrecoAtomicHttp } from \"@/api/tabelaPrecoHttp\";\nimport { buildTabelaPrecoCreateAtomicPayload, buildTabelaPrecoUpdateAtomicPayload } from \"./tabelaPreco/tabelaPrecoHttpPolicy\";\nimport { validarPrecificacaoTabelaIA } from '@/components/lib/iaResponsePolicy';\n"
      ],
      [
        "import usePermissions from \"@/components/lib/usePermissions\";\nimport CadastroCodigoRegistroField from \"@/components/cadastros/CadastroCodigoRegistroField\";\n\nconst EMPTY_ITEMS = [];\n\n/**\n",
        "import usePermissions from \"@/components/lib/usePermissions\";\nimport CadastroCodigoRegistroField from \"@/components/cadastros/CadastroCodigoRegistroField\";\n\n/**\n"
      ],
      [
        "  const contextKey = empresaAtual?.id || groupId || \"sem-contexto\";\n  const contextoValido = contextKey !== \"sem-contexto\";\n  const tabelaPrecoHttp = isHttpBackendMode && import.meta.env.VITE_ERP_HTTP_TABELA_PRECO === 'true';\n  const getPriceScope = () => {\n    const session = readErpHttpSession();\n    return session?.groupId === groupId && session?.empresaId === empresaAtual?.id ? session : {};\n  };\n  const podeCriar = canCreate(\"Cadastros\", \"Tabela de Preco\") || canCreate(\"Cadastros\", \"TabelaPreco\") || canCreate(\"Cadastros\", null);\n  const podeEditar = canEdit(\"Cadastros\", \"Tabela de Preco\") || canEdit(\"Cadastros\", \"TabelaPreco\") || canEdit(\"Cadastros\", null);\n",
        "  const contextKey = empresaAtual?.id || groupId || \"sem-contexto\";\n  const contextoValido = contextKey !== \"sem-contexto\";\n  const podeCriar = canCreate(\"Cadastros\", \"Tabela de Preco\") || canCreate(\"Cadastros\", \"TabelaPreco\") || canCreate(\"Cadastros\", null);\n  const podeEditar = canEdit(\"Cadastros\", \"Tabela de Preco\") || canEdit(\"Cadastros\", \"TabelaPreco\") || canEdit(\"Cadastros\", null);\n"
      ],
      [
        "    descricao: tabela?.descricao || '',\n    tipo: tabela?.tipo || 'Padrão',\n    data_inicio: tabela?.vigencia_inicio || tabela?.data_inicio || new Date().toISOString().split('T')[0],\n    data_fim: tabela?.vigencia_fim || tabela?.data_fim || '',\n    ativo: tabela?.ativo !== undefined ? tabela.ativo : true,\n    empresa_id: tabela?.empresa_id || empresaAtual?.id || user?.empresa_selecionada_id || '',\n",
        "    descricao: tabela?.descricao || '',\n    tipo: tabela?.tipo || 'Padrão',\n    data_inicio: tabela?.data_inicio || new Date().toISOString().split('T')[0],\n    data_fim: tabela?.data_fim || '',\n    ativo: tabela?.ativo !== undefined ? tabela.ativo : true,\n    empresa_id: tabela?.empresa_id || empresaAtual?.id || user?.empresa_selecionada_id || '',\n"
      ],
      [
        "  const [calculando, setCalculando] = useState(false);\n  const [searchProduto, setSearchProduto] = useState('');\n  const [itensTabela, setItensTabela] = useCadastroRecordState(EMPTY_ITEMS, JSON.stringify([tabela?.id ?? null, groupId, empresaAtual?.id ?? null]));\n\n  const { data: produtos = [] } = useQuery({\n",
        "  const [calculando, setCalculando] = useState(false);\n  const [searchProduto, setSearchProduto] = useState('');\n  const [itensTabela, setItensTabela] = useCadastroRecordState([], JSON.stringify([tabela?.id ?? null, groupId, empresaAtual?.id ?? null]));\n\n  const { data: produtos = [] } = useQuery({\n"
      ],
      [
        "  });\n\n  const itensQuery = useQuery({\n    queryKey: ['tabela-preco-itens', tabela?.id, groupId, contextKey, tabelaPrecoHttp],\n    queryFn: ({ signal }) => tabelaPrecoHttp\n      ? listTabelaPrecoItensForEdit(tabela.id, { signal, getScope: getPriceScope })\n      : filterInContext('TabelaPrecoItem', { tabela_preco_id: tabela.id }, 'produto_descricao', 1000),\n    enabled: !!tabela?.id && contextoValido && (!tabelaPrecoHttp || Boolean(empresaAtual?.id)),\n  });\n  const [baseline, setBaseline] = useState(null);\n  const itensExistentes = itensQuery.data ?? EMPTY_ITEMS;\n  const podeSalvarItens = !tabelaPrecoHttp || (Boolean(empresaAtual?.id) && (\n    !tabela?.id || (itensQuery.isSuccess && !itensQuery.isFetching && baseline === itensQuery.data)\n  ));\n\n  useEffect(() => {\n    if (!itensQuery.data || (!tabelaPrecoHttp && !itensQuery.data.length)) return;\n    setItensTabela(itensQuery.data);\n    setBaseline(itensQuery.data);\n  }, [itensQuery.data, setItensTabela, tabelaPrecoHttp]);\n\n  const [filtroLote, setFiltroLote] = useState({\n",
        "  });\n\n  const { data: itensExistentes = [] } = useQuery({\n    queryKey: ['tabela-preco-itens', tabela?.id, contextKey],\n    queryFn: () => tabela?.id \n      ? filterInContext('TabelaPrecoItem', { tabela_preco_id: tabela.id }, 'produto_descricao', 1000)\n      : Promise.resolve([]),\n    enabled: !!tabela?.id && contextoValido\n  });\n\n  useEffect(() => {\n    if (itensExistentes.length > 0) {\n      setItensTabela(itensExistentes);\n    }\n  }, [itensExistentes]);\n\n  const [filtroLote, setFiltroLote] = useState({\n"
      ],
      [
        "    }\n\n    if (!podeSalvarItens) {\n      toast.error('Selecione a empresa e aguarde a leitura dos itens oficiais antes de salvar.');\n      return;\n    }\n    setSalvando(true);\n\n    try {\n      if (tabelaPrecoHttp) {\n        const saved = tabela?.id\n",
        "    }\n\n    setSalvando(true);\n\n    try {\n      const tabelaPrecoHttp = isHttpBackendMode && import.meta.env.VITE_ERP_HTTP_TABELA_PRECO === 'true';\n      if (tabelaPrecoHttp) {\n        const saved = tabela?.id\n"
      ],
      [
        "                canEditCodigoLegado: podeEditarCodigoLegado,\n              }),\n              { getScope: getPriceScope },\n            )\n          : await createTabelaPrecoAtomicHttp(\n",
        "                canEditCodigoLegado: podeEditarCodigoLegado,\n              }),\n            )\n          : await createTabelaPrecoAtomicHttp(\n"
      ],
      [
        "                canEditCodigoLegado: podeEditarCodigoLegado,\n              }),\n              { getScope: getPriceScope },\n            );\n        queryClient.invalidateQueries({ queryKey: ['tabelas-preco'] });\n        queryClient.invalidateQueries({ queryKey: ['viz-v33', 'TabelaPreco'] });\n        queryClient.invalidateQueries({ queryKey: ['tabelas-preco-itens'] });\n        queryClient.invalidateQueries({ queryKey: ['tabela-preco-itens'] });\n",
        "                canEditCodigoLegado: podeEditarCodigoLegado,\n              }),\n            );\n        queryClient.invalidateQueries({ queryKey: ['tabelas-preco'] });\n        queryClient.invalidateQueries({ queryKey: ['tabelas-preco-itens'] });\n        queryClient.invalidateQueries({ queryKey: ['tabela-preco-itens'] });\n"
      ],
      [
        "                          <div className=\"flex gap-4 mt-2 text-xs text-slate-600\">\n                            <span>Custo: <strong>R$ {(item.custo_base || 0).toFixed(2)}</strong></span>\n                            <span>Preço: <strong className=\"text-green-700\">R$ {Number(item.preco || 0).toFixed(2)}</strong></span>\n                            <span>Margem: <strong>{(item.margem_percentual || 0).toFixed(1)}%</strong></span>\n                            {item.markup_aplicado_ia && (\n",
        "                          <div className=\"flex gap-4 mt-2 text-xs text-slate-600\">\n                            <span>Custo: <strong>R$ {(item.custo_base || 0).toFixed(2)}</strong></span>\n                            <span>Preço: <strong className=\"text-green-700\">R$ {(item.preco || 0).toFixed(2)}</strong></span>\n                            <span>Margem: <strong>{(item.margem_percentual || 0).toFixed(1)}%</strong></span>\n                            {item.markup_aplicado_ia && (\n"
      ],
      [
        "                          variant=\"ghost\"\n                          onClick={() => handleRemoverItem(idx)}\n                          data-permission={tabelaPrecoHttp ? 'Cadastros.tabela_preco.gerenciar-itens' : 'Cadastros.TabelaPreco.editar'}\n                          data-group-id={tabelaPrecoHttp ? groupId : undefined}\n                          data-empresa-id={tabelaPrecoHttp ? empresaAtual?.id : undefined}\n                          data-scope-type={tabelaPrecoHttp ? 'company' : undefined}\n                          disabled={!podeSalvarItens || salvando}\n                          data-action=\"remover-item-tabela-preco\"\n                          data-sensitive\n",
        "                          variant=\"ghost\"\n                          onClick={() => handleRemoverItem(idx)}\n                          data-permission=\"Cadastros.TabelaPreco.editar\"\n                          data-action=\"remover-item-tabela-preco\"\n                          data-sensitive\n"
      ],
      [
        "                        <div className=\"flex gap-4 mt-1 text-xs\">\n                          <span>Custo: R$ {(item.custo_base || 0).toFixed(2)}</span>\n                          <span className=\"text-green-700 font-semibold\">Preço: R$ {Number(item.preco || 0).toFixed(2)}</span>\n                          <span>Margem: {(item.margem_percentual || 0).toFixed(1)}%</span>\n                        </div>\n",
        "                        <div className=\"flex gap-4 mt-1 text-xs\">\n                          <span>Custo: R$ {(item.custo_base || 0).toFixed(2)}</span>\n                          <span className=\"text-green-700 font-semibold\">Preço: R$ {(item.preco || 0).toFixed(2)}</span>\n                          <span>Margem: {(item.margem_percentual || 0).toFixed(1)}%</span>\n                        </div>\n"
      ],
      [
        "        </div>\n        <div className=\"flex gap-2\">\n          {tabela && !tabelaPrecoHttp && (\n            <>\n              <Button\n",
        "        </div>\n        <div className=\"flex gap-2\">\n          {tabela && (\n            <>\n              <Button\n"
      ],
      [
        "              type=\"button\" \n              onClick={handleSalvar}\n              disabled={salvando || !podeSalvarItens || !podeAvancar || !contextoValido || (tabela?.id ? !podeEditar : !podeCriar)}\n              className=\"bg-green-600 hover:bg-green-700 min-w-[180px]\"\n              data-permission={tabelaPrecoHttp\n                ? (tabela?.id ? 'Cadastros.tabela_preco.editar' : 'Cadastros.tabela_preco.criar')\n                : 'Cadastros.TabelaPreco.salvar'}\n              data-group-id={tabelaPrecoHttp ? groupId : undefined}\n              data-empresa-id={tabelaPrecoHttp ? empresaAtual?.id : undefined}\n              data-scope-type={tabelaPrecoHttp ? 'company' : undefined}\n              data-action=\"salvar-tabela-preco\"\n              data-sensitive\n",
        "              type=\"button\" \n              onClick={handleSalvar}\n              disabled={salvando || !podeAvancar || !contextoValido || (tabela?.id ? !podeEditar : !podeCriar)} \n              className=\"bg-green-600 hover:bg-green-700 min-w-[180px]\"\n              data-permission=\"Cadastros.TabelaPreco.salvar\"\n              data-action=\"salvar-tabela-preco\"\n              data-sensitive\n"
      ]
    ]
  },
  "src/components/cadastros/VisualizadorUniversalEntidadeV24.jsx": {
    "marker": "const tabelaPrecoEdicao =",
    "hunks": [
      [
        "import { buildOrganizacionalPatch } from '@/api/organizacionalHttp';\nimport { readErpHttpSession, HTTP_CONTEXT_CHANGED } from '@/api/erpHttpSession';\nimport { createHttpApiClient, fornecedorReadApi } from '@/api/httpApiClient';\nimport { listTabelaPrecoHttp } from '@/api/tabelaPrecoHttp';\nimport FornecedorHttpDetalheDialog from '@/components/cadastros/fornecedor/FornecedorHttpDetalheDialog';\n",
        "import { buildOrganizacionalPatch } from '@/api/organizacionalHttp';\nimport { readErpHttpSession, HTTP_CONTEXT_CHANGED } from '@/api/erpHttpSession';\nimport { fornecedorReadApi } from '@/api/httpApiClient';\nimport { listTabelaPrecoHttp } from '@/api/tabelaPrecoHttp';\nimport FornecedorHttpDetalheDialog from '@/components/cadastros/fornecedor/FornecedorHttpDetalheDialog';\n"
      ],
      [
        "  const tabelaPrecoHttp = ENTITY === \"TabelaPreco\" && isHttpBackendMode && import.meta.env.VITE_ERP_HTTP_TABELA_PRECO === 'true';\n  const canonicalRead = fornecedorHttp || produtoHttp || tabelaPrecoHttp;\n  const tabelaPrecoEdicao = tabelaPrecoHttp && import.meta.env.VITE_ERP_HTTP_TABELA_PRECO_WRITE === 'true';\n  const FormComponent = canonicalRead && !tabelaPrecoEdicao ? null : (FormComponentProp || DEFAULT_FORM_COMPONENTS[ENTITY] || null);\n  const _camposPrincipais = camposPrincipais || [];\n  const _extraColors      = extraColors || {};\n",
        "  const tabelaPrecoHttp = ENTITY === \"TabelaPreco\" && isHttpBackendMode && import.meta.env.VITE_ERP_HTTP_TABELA_PRECO === 'true';\n  const canonicalRead = fornecedorHttp || produtoHttp || tabelaPrecoHttp;\n  const FormComponent = canonicalRead ? null : (FormComponentProp || DEFAULT_FORM_COMPONENTS[ENTITY] || null);\n  const _camposPrincipais = camposPrincipais || [];\n  const _extraColors      = extraColors || {};\n"
      ],
      [
        "  const canViewCadastro = hasCadastroEntityPermission(ENTITY, \"visualizar\", permCheckers);\n  const canCreateCadastro = !produtoHttp && !tabelaPrecoHttp && hasCadastroEntityPermission(ENTITY, \"criar\", permCheckers);\n  const canDeleteCadastro = !produtoHttp && !tabelaPrecoHttp && hasCadastroEntityPermission(ENTITY, \"excluir\", permCheckers);\n  const [supplierEpoch, setSupplierEpoch] = useState(0);\n",
        "  const canViewCadastro = hasCadastroEntityPermission(ENTITY, \"visualizar\", permCheckers);\n  const canCreateCadastro = !produtoHttp && !tabelaPrecoHttp && hasCadastroEntityPermission(ENTITY, \"criar\", permCheckers);\n  const canEditCadastro = !produtoHttp && !tabelaPrecoHttp && hasCadastroEntityPermission(ENTITY, \"editar\", permCheckers);\n  const canDeleteCadastro = !produtoHttp && !tabelaPrecoHttp && hasCadastroEntityPermission(ENTITY, \"excluir\", permCheckers);\n  const [supplierEpoch, setSupplierEpoch] = useState(0);\n"
      ],
      [
        "  const supplierMatches = Boolean(supplierSession?.actorId && supplierSession.groupId === groupId &&\n    (supplierSession.empresaId || null) === empresaId);\n  const canEditCadastro = tabelaPrecoHttp\n    ? Boolean(tabelaPrecoEdicao && empresaId && supplierMatches && canViewCadastro && !permissionsLoading\n      && hasPermission(\"Cadastros\", \"tabela_preco\", \"editar\"))\n    : !produtoHttp && hasCadastroEntityPermission(ENTITY, \"editar\", permCheckers);\n  const supplierScope = JSON.stringify([supplierSession?.actorId, groupId, empresaId, supplierEpoch]);\n  const assertSupplierScope = () => {\n",
        "  const supplierMatches = Boolean(supplierSession?.actorId && supplierSession.groupId === groupId &&\n    (supplierSession.empresaId || null) === empresaId);\n  const supplierScope = JSON.stringify([supplierSession?.actorId, groupId, empresaId, supplierEpoch]);\n  const assertSupplierScope = () => {\n"
      ],
      [
        "  useEffect(() => {\n    const invalidate = () => {\n      if (!organizacionalEditor.current && !tabelaPrecoEdicao) return;\n      organizacionalEditor.current = null;\n      editRequestRef.current += 1;\n",
        "  useEffect(() => {\n    const invalidate = () => {\n      if (!organizacionalEditor.current) return;\n      organizacionalEditor.current = null;\n      editRequestRef.current += 1;\n"
      ],
      [
        "    window.addEventListener(HTTP_CONTEXT_CHANGED, invalidate);\n    return () => { window.removeEventListener(HTTP_CONTEXT_CHANGED, invalidate); invalidate(); };\n  }, [tabelaPrecoEdicao]);\n  const activeScopeRef = useRef(scopeKey);\n  const previousScopeRef = useRef(scopeKey);\n",
        "    window.addEventListener(HTTP_CONTEXT_CHANGED, invalidate);\n    return () => { window.removeEventListener(HTTP_CONTEXT_CHANGED, invalidate); invalidate(); };\n  }, []);\n  const activeScopeRef = useRef(scopeKey);\n  const previousScopeRef = useRef(scopeKey);\n"
      ],
      [
        "    setEditLoadBlocked(false);\n\n    if (ENTITY === \"TabelaPreco\" && tabelaPrecoEdicao) {\n      setIsLoadingEdit(true);\n      setShowForm(false);\n      try {\n        assertSupplierScope();\n        const api = createHttpApiClient({ getScope: () => readErpHttpSession() || {} }).tabelasPreco;\n        const full = await api.get(item.id);\n        if (!stillCurrent()) return false;\n        assertSupplierScope();\n        if (full?.id !== item.id || full.group_id !== groupId) throw new Error('TABELA_PRECO_DETAIL_INVALID');\n        setEditItem(full);\n        setFormKey(value => value + 1);\n        setShowForm(true);\n        return true;\n      } catch {\n        if (stillCurrent()) alert('Não foi possível carregar a tabela de preço no contexto atual.');\n        return false;\n      } finally {\n        if (stillCurrent()) setIsLoadingEdit(false);\n      }\n    }\n\n    // Empresa: nunca abrir com projeção da grade — lê completo antes do form (#227).\n    if (ENTITY === \"Empresa\") {\n",
        "    setEditLoadBlocked(false);\n\n    // Empresa: nunca abrir com projeção da grade — lê completo antes do form (#227).\n    if (ENTITY === \"Empresa\") {\n"
      ],
      [
        "      if (stillCurrent()) setIsLoadingEdit(false);\n    }\n  }, [ENTITY, auditCadastroEvent, canEditCadastro, contextoValido, groupId, empresaId, getInContext, contextoCanonico, scopeKey, tabelaPrecoEdicao, assertSupplierScope]);\n\n  const initialNavigation = useClienteCadastroNavigation({\n",
        "      if (stillCurrent()) setIsLoadingEdit(false);\n    }\n  }, [ENTITY, auditCadastroEvent, canEditCadastro, contextoValido, groupId, empresaId, getInContext, contextoCanonico, scopeKey]);\n\n  const initialNavigation = useClienteCadastroNavigation({\n"
      ],
      [
        "  const formProps = useMemo(\n    function() {\n      if (tabelaPrecoEdicao) return { tabela: editItem, windowMode: true, onSubmit: handleCloseForm };\n      return buildFormProps(editItem, handleCloseForm, isSelfManaged ? handleCloseForm : handlePersistSubmit, {\n        isSubmitting: isSaving,\n",
        "  const formProps = useMemo(\n    function() {\n      return buildFormProps(editItem, handleCloseForm, isSelfManaged ? handleCloseForm : handlePersistSubmit, {\n        isSubmitting: isSaving,\n"
      ],
      [
        "      });\n    },\n    [editItem, handleCloseForm, isSelfManaged, handlePersistSubmit, isSaving, isLoadingEdit, editLoadBlocked, tabelaPrecoEdicao]\n  );\n\n",
        "      });\n    },\n    [editItem, handleCloseForm, isSelfManaged, handlePersistSubmit, isSaving, isLoadingEdit, editLoadBlocked]\n  );\n\n"
      ]
    ]
  }
};

export function priceEditorRemainder(file, source) {
  const entry = Object.entries(entries).find(([path]) => String(file).endsWith(path))?.[1];
  if (!entry || !source.includes(entry.marker)) return source;
  for (const [reviewed, before] of entry.hunks) {
    assert.equal(source.split(reviewed).length, 2, 'Exact Price editor hunk');
    source = source.replace(reviewed, () => before);
  }
  return source;
}
