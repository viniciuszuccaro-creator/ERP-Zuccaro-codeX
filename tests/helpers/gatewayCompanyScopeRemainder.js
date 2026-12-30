import assert from 'node:assert/strict';

const gatewayScopeEdits = [
  [
    "import useCadastroRecordState from './useCadastroRecordState';\nimport React from \"react\";\nimport { Card, CardContent, CardHeader, CardTitle } from \"@/components/ui/card\";",
    "import useCadastroRecordState from './useCadastroRecordState';\nimport React, { useState, useEffect } from \"react\";\nimport { Card, CardContent, CardHeader, CardTitle } from \"@/components/ui/card\";"
  ],
  [
    "import usePermissions from \"@/components/lib/usePermissions\";\nimport { useUser } from \"@/components/lib/UserContext\";\nimport useCadastroFormScopeGuard from \"./hooks/useCadastroFormScopeGuard\";\nimport { normalizeIdentifier, recordMatchesGroupScope } from \"@/components/lib/contextoMultiempresaPolicy\";\n\nexport default function GatewayPagamentoForm({ gateway, windowMode = false, onSubmit }) {\n  const { empresaAtual, contextoCanonico, contextoValido: contextoConfirmado, isLoading: contextLoading, filterInContext } = useContextoVisual();\n  const { user } = useUser();\n  const { canCreate, canEdit, isLoading: permissionsLoading } = usePermissions();\n  const { groupId, empresaId, scopeType } = contextoCanonico;\n  const gatewayGroup = normalizeIdentifier(gateway?.group_id || gateway?.grupo_id);\n  const gatewayEmpresa = normalizeIdentifier(gateway?.empresa_id);\n  const { isCurrent } = useCadastroFormScopeGuard(contextoConfirmado && !contextLoading ? groupId : null, empresaId);\n  const contextoValido = contextoConfirmado && !contextLoading && Boolean(user?.id)\n    && (!gatewayGroup || gatewayGroup === groupId)\n    && (!empresaId || !gatewayEmpresa || gatewayEmpresa === empresaId)\n    && isCurrent();\n  const podeCriar = canCreate(\"Cadastros\", \"GatewayPagamento\") || canCreate(\"Financeiro\", \"GatewayPagamento\") || canCreate(\"Cadastros\", null);\n  const podeEditar = canEdit(\"Cadastros\", \"GatewayPagamento\") || canEdit(\"Financeiro\", \"GatewayPagamento\") || canEdit(\"Cadastros\", null);\n  const podeSalvar = typeof onSubmit === \"function\" && !permissionsLoading && (gateway?.id ? podeEditar : podeCriar);\n  const currentActor = React.useRef(null);\n  currentActor.current = user?.id;\n  const isActorCurrent = () => Boolean(user?.id) && currentActor.current === user.id;\n  const podeListarEmpresas = contextoValido && podeSalvar && scopeType === \"grupo\";\n  const consultaEmpresas = useQuery({\n    queryKey: ['empresas-gateway-pagamento', user?.id, groupId, empresaId],\n    queryFn: async () => {\n      if (!podeListarEmpresas || !isActorCurrent() || !isCurrent()) return [];\n      const results = await filterInContext('Empresa', {}, 'nome_fantasia', 500);\n      if (!isActorCurrent() || !isCurrent()) return [];\n      if (!Array.isArray(results)) throw new Error(\"Resposta inválida das empresas.\");\n      return results.filter(row => row?.id && recordMatchesGroupScope(row, groupId));\n    },\n    enabled: podeListarEmpresas,\n  });",
    "import usePermissions from \"@/components/lib/usePermissions\";\n\nexport default function GatewayPagamentoForm({ gateway, windowMode = false, onSubmit }) {\n  const { empresaAtual, grupoAtual, contexto, filterInContext } = useContextoVisual();\n  const { canCreate, canEdit } = usePermissions();\n  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || gateway?.group_id || null;\n  const contextoValido = Boolean(groupId || empresaAtual?.id || gateway?.empresa_id);\n  const podeCriar = canCreate(\"Cadastros\", \"GatewayPagamento\") || canCreate(\"Financeiro\", \"GatewayPagamento\") || canCreate(\"Cadastros\", null);\n  const podeEditar = canEdit(\"Cadastros\", \"GatewayPagamento\") || canEdit(\"Financeiro\", \"GatewayPagamento\") || canEdit(\"Cadastros\", null);\n  const podeSalvar = gateway?.id ? podeEditar : podeCriar;\n  const { data: empresas = [] } = useQuery({\n    queryKey: ['empresas-gateway-pagamento', groupId, empresaAtual?.id],\n    queryFn: () => filterInContext('Empresa', {}, 'nome_fantasia', 500),\n    enabled: contextoValido,\n  });"
  ],
  [
    "    prioridade: 1\n  }, JSON.stringify([gateway?.id ?? null, gateway?.updated_at ?? gateway?.updated_date ?? null, user?.id ?? null, groupId, empresaId, scopeType]));\n\n  const tiposSelecionados = formData.tipos_pagamento_suportados || [\"PIX\", \"Boleto\"];\n  const empresas = scopeType === \"empresa\"\n    ? (empresaAtual?.id === empresaId ? [empresaAtual] : [])\n    : (consultaEmpresas.isSuccess ? consultaEmpresas.data : []);\n  const empresaSelecionada = empresaId || (gateway?.id && gatewayEmpresa) || formData.empresa_id || \"\";\n  const empresaAutorizada = empresas.some(empresa => empresa.id === empresaSelecionada);\n",
    "    prioridade: 1\n  }, JSON.stringify([gateway?.id ?? null, gateway?.updated_at ?? gateway?.updated_date ?? null, grupoAtual?.id ?? null, empresaAtual?.id ?? null, contexto]));\n\n  const [tiposSelecionados, setTiposSelecionados] = useState(\n    formData.tipos_pagamento_suportados || [\"PIX\", \"Boleto\"]\n  );\n"
  ],
  [
    "    e.preventDefault();\n    if (!contextoValido || !isActorCurrent() || !isCurrent()) {\n      alert('Selecione um grupo ou empresa antes de salvar.');",
    "    e.preventDefault();\n    if (!contextoValido) {\n      alert('Selecione um grupo ou empresa antes de salvar.');"
  ],
  [
    "    }\n    if (!empresaAutorizada) {\n      alert(\"Selecione uma empresa autorizada antes de salvar.\");\n      return;\n    }\n    onSubmit?.({",
    "    }\n    onSubmit?.({"
  ],
  [
    "      tipos_pagamento_suportados: tiposSelecionados,\n      group_id: groupId,\n      empresa_id: empresaSelecionada,\n    });",
    "      tipos_pagamento_suportados: tiposSelecionados,\n      group_id: groupId || formData.group_id,\n      empresa_id: contexto === \"empresa\" ? empresaAtual?.id : formData.empresa_id,\n    });"
  ],
  [
    "\n  if (!contextoValido || (gatewayEmpresa && scopeType === \"grupo\" && consultaEmpresas.isSuccess && !empresaAutorizada)) {\n    return <p role=\"status\">Reabra o gateway no contexto autorizado.</p>;\n  }\n\n  return (",
    "\n  return ("
  ],
  [
    "                <Select\n                  value={empresaSelecionada}\n                  disabled={scopeType === \"empresa\" || Boolean(gateway?.id && gatewayEmpresa) || !podeSalvar || !consultaEmpresas.isSuccess}\n                  onValueChange={(v) => setFormData({ ...formData, empresa_id: v })}",
    "                <Select\n                  value={formData.empresa_id || ''}\n                  onValueChange={(v) => setFormData({ ...formData, empresa_id: v })}"
  ],
  [
    "                </Select>\n                {podeListarEmpresas && consultaEmpresas.isError && (\n                  <div className=\"mt-2 space-y-1\">\n                    <p role=\"alert\">Não foi possível carregar as empresas.</p>\n                    <Button type=\"button\" variant=\"outline\" disabled={consultaEmpresas.isFetching}\n                      onClick={() => { void consultaEmpresas.refetch(); }}>Tentar novamente</Button>\n                  </div>\n                )}\n              </div>",
    "                </Select>\n              </div>"
  ],
  [
    "                        checked={tiposSelecionados.includes(tipo)}\n                        onCheckedChange={(checked) => setFormData(previous => {\n                          const tipos = previous.tipos_pagamento_suportados || [\"PIX\", \"Boleto\"];\n                          return {\n                            ...previous,\n                            tipos_pagamento_suportados: checked === true\n                              ? [...new Set([...tipos, tipo])]\n                              : tipos.filter(value => value !== tipo),\n                          };\n                        })}\n                        aria-label={tipo} />\n                      <label className=\"text-sm\">{tipo}</label>",
    "                        checked={tiposSelecionados.includes(tipo)}\n                        onCheckedChange={(checked) => {\n                          if (checked) {\n                            setTiposSelecionados([...tiposSelecionados, tipo]);\n                          } else {\n                            setTiposSelecionados(tiposSelecionados.filter(t => t !== tipo));\n                          }\n                        }}\n                        aria-label=\"Gateway Ativo\" />\n                      <label className=\"text-sm\">{tipo}</label>"
  ],
  [
    "          <div className=\"flex justify-end gap-3\">\n            <Button type=\"submit\" className=\"bg-blue-600 hover:bg-blue-700\" disabled={!contextoValido || !podeSalvar || !empresaAutorizada} data-permission=\"Cadastros.GatewayPagamento.salvar\" data-action=\"salvar-gateway-pagamento\" data-sensitive>\n              <CreditCard className=\"w-4 h-4 mr-2\" />\n",
    "          <div className=\"flex justify-end gap-3\">\n            <Button type=\"submit\" className=\"bg-blue-600 hover:bg-blue-700\" disabled={!contextoValido || !podeSalvar} data-permission=\"Cadastros.GatewayPagamento.salvar\" data-action=\"salvar-gateway-pagamento\" data-sensitive>\n              <CreditCard className=\"w-4 h-4 mr-2\" />\n"
  ]
];

export function gatewayCompanyScopeRemainder(source) {
  for (const [current, previous] of gatewayScopeEdits) {
    assert.equal(source.split(current).length, 2, 'Exact gateway company scope change');
    source = source.replace(current, () => previous);
  }
  return source;
}
