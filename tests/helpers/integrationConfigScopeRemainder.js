import assert from 'node:assert/strict';

const scopeEdits = {
  "src/components/cadastros/ConfiguracaoBoletosForm.jsx": [
    [
      "import usePermissions from \"@/components/lib/usePermissions\";\nimport useIntegrationConfigScope from \"./hooks/useIntegrationConfigScope\";\nimport CadastroCodigoRegistroField from \"@/components/cadastros/CadastroCodigoRegistroField\";",
      "import usePermissions from \"@/components/lib/usePermissions\";\nimport { useContextoVisual } from \"@/components/lib/useContextoVisual\";\nimport CadastroCodigoRegistroField from \"@/components/cadastros/CadastroCodigoRegistroField\";"
    ],
    [
      "\nexport default function ConfiguracaoBoletosForm({ config, item, data, initialData, defaultValues, onSubmit, isSubmitting, windowMode = false, groupId: expectedGroupId = undefined, empresaId: expectedEmpresaId = undefined }) {\n  const dadosIniciais = item || data || initialData || defaultValues || config;\n  const { canCreate, canEdit, isLoading: permissionsLoading } = usePermissions();\n  const { groupId, empresaId, canUseScope } = useIntegrationConfigScope(dadosIniciais, expectedGroupId, expectedEmpresaId);\n  const podeCriar = canCreate(\"Cadastros\", \"ConfiguracaoBoletos\") || canCreate(\"Sistema\", \"Boletos\") || canCreate(\"Financeiro\", \"Boletos\") || canCreate(\"Cadastros\", null);\n  const podeEditar = canEdit(\"Cadastros\", \"ConfiguracaoBoletos\") || canEdit(\"Sistema\", \"Boletos\") || canEdit(\"Financeiro\", \"Boletos\") || canEdit(\"Cadastros\", null);\n  const hasSaveHandler = typeof onSubmit === \"function\";\n  const podeSalvar = hasSaveHandler && !permissionsLoading && (dadosIniciais?.id ? podeEditar : podeCriar);\n  const [formData, setFormData] = useCadastroRecordState(dadosIniciais || {",
      "\nexport default function ConfiguracaoBoletosForm({ config, item, data, initialData, defaultValues, onSubmit, isSubmitting, windowMode = false }) {\n  const dadosIniciais = item || data || initialData || defaultValues || config;\n  const { canCreate, canEdit } = usePermissions();\n  const { empresaAtual, grupoAtual, contexto } = useContextoVisual();\n  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || dadosIniciais?.group_id || null;\n  const contextoValido = Boolean(empresaAtual?.id || groupId || dadosIniciais?.empresa_id || dadosIniciais?.group_id);\n  const podeCriar = canCreate(\"Cadastros\", \"ConfiguracaoBoletos\") || canCreate(\"Sistema\", \"Boletos\") || canCreate(\"Financeiro\", \"Boletos\") || canCreate(\"Cadastros\", null);\n  const podeEditar = canEdit(\"Cadastros\", \"ConfiguracaoBoletos\") || canEdit(\"Sistema\", \"Boletos\") || canEdit(\"Financeiro\", \"Boletos\") || canEdit(\"Cadastros\", null);\n  const podeSalvar = dadosIniciais?.id ? podeEditar : podeCriar;\n  const [formData, setFormData] = useCadastroRecordState(dadosIniciais || {"
    ],
    [
      "    observacoes: \"\"\n  }, JSON.stringify([dadosIniciais?.id ?? null, dadosIniciais?.updated_at ?? dadosIniciais?.updated_date ?? null, groupId, empresaId]));\n",
      "    observacoes: \"\"\n  }, JSON.stringify([dadosIniciais?.id ?? null, dadosIniciais?.updated_at ?? dadosIniciais?.updated_date ?? null, grupoAtual?.id ?? null, empresaAtual?.id ?? null, contexto]));\n"
    ],
    [
      "    }\n    if (!canUseScope()) {\n      alert(\"O contexto da integração está indisponível. Reabra a configuração no grupo ou empresa correto.\");\n      return;",
      "    }\n    if (!contextoValido) {\n      alert(\"Selecione um grupo ou empresa antes de salvar.\");\n      return;"
    ],
    [
      "      observacoes: sanitizeText(formData.observacoes, 1000),\n      group_id: groupId,\n      empresa_id: empresaId\n    };",
      "      observacoes: sanitizeText(formData.observacoes, 1000),\n      group_id: groupId || formData.group_id,\n      empresa_id: contexto === \"empresa\" ? empresaAtual?.id : formData.empresa_id\n    };"
    ],
    [
      "\n  if (!canUseScope()) return <p role=\"status\">Reabra a configuração no grupo ou empresa correto.</p>;\n\n  const form = (\n    <form onSubmit={handleSubmit} className=\"space-y-6\">\n      {!hasSaveHandler && <p role=\"status\">Abra esta configuração pelo status da integração para salvar alterações.</p>}\n      <CadastroCodigoRegistroField\n",
      "\n  const form = (\n    <form onSubmit={handleSubmit} className=\"space-y-6\">\n      <CadastroCodigoRegistroField\n"
    ]
  ],
  "src/components/cadastros/ConfiguracaoWhatsAppForm.jsx": [
    [
      "import usePermissions from \"@/components/lib/usePermissions\";\nimport useIntegrationConfigScope from \"./hooks/useIntegrationConfigScope\";\n",
      "import usePermissions from \"@/components/lib/usePermissions\";\nimport { useContextoVisual } from \"@/components/lib/useContextoVisual\";\n"
    ],
    [
      "\nexport default function ConfiguracaoWhatsAppForm({ config, item, data, initialData, defaultValues, onSubmit, isSubmitting, windowMode = false, groupId: expectedGroupId = undefined, empresaId: expectedEmpresaId = undefined }) {\n  const dadosIniciais = item || data || initialData || defaultValues || config;\n  const { canCreate, canEdit, isLoading: permissionsLoading } = usePermissions();\n  const { groupId, empresaId, canUseScope } = useIntegrationConfigScope(dadosIniciais, expectedGroupId, expectedEmpresaId);\n  const podeCriar = canCreate(\"Cadastros\", \"ConfiguracaoWhatsApp\") || canCreate(\"Sistema\", \"WhatsApp\") || canCreate(\"Comercial\", \"WhatsApp\") || canCreate(\"Cadastros\", null);\n  const podeEditar = canEdit(\"Cadastros\", \"ConfiguracaoWhatsApp\") || canEdit(\"Sistema\", \"WhatsApp\") || canEdit(\"Comercial\", \"WhatsApp\") || canEdit(\"Cadastros\", null);\n  const hasSaveHandler = typeof onSubmit === \"function\";\n  const podeSalvar = hasSaveHandler && !permissionsLoading && (dadosIniciais?.id ? podeEditar : podeCriar);\n  const [formData, setFormData] = useCadastroRecordState(dadosIniciais || {",
      "\nexport default function ConfiguracaoWhatsAppForm({ config, item, data, initialData, defaultValues, onSubmit, isSubmitting, windowMode = false }) {\n  const dadosIniciais = item || data || initialData || defaultValues || config;\n  const { canCreate, canEdit } = usePermissions();\n  const { empresaAtual, grupoAtual, contexto } = useContextoVisual();\n  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || dadosIniciais?.group_id || null;\n  const contextoValido = Boolean(empresaAtual?.id || groupId || dadosIniciais?.empresa_id || dadosIniciais?.group_id);\n  const podeCriar = canCreate(\"Cadastros\", \"ConfiguracaoWhatsApp\") || canCreate(\"Sistema\", \"WhatsApp\") || canCreate(\"Comercial\", \"WhatsApp\") || canCreate(\"Cadastros\", null);\n  const podeEditar = canEdit(\"Cadastros\", \"ConfiguracaoWhatsApp\") || canEdit(\"Sistema\", \"WhatsApp\") || canEdit(\"Comercial\", \"WhatsApp\") || canEdit(\"Cadastros\", null);\n  const podeSalvar = dadosIniciais?.id ? podeEditar : podeCriar;\n  const [formData, setFormData] = useCadastroRecordState(dadosIniciais || {"
    ],
    [
      "    observacoes: \"\"\n  }, JSON.stringify([dadosIniciais?.id ?? null, dadosIniciais?.updated_at ?? dadosIniciais?.updated_date ?? null, groupId, empresaId]));\n",
      "    observacoes: \"\"\n  }, JSON.stringify([dadosIniciais?.id ?? null, dadosIniciais?.updated_at ?? dadosIniciais?.updated_date ?? null, grupoAtual?.id ?? null, empresaAtual?.id ?? null, contexto]));\n"
    ],
    [
      "    }\n    if (!canUseScope()) {\n      alert(\"O contexto da integração está indisponível. Reabra a configuração no grupo ou empresa correto.\");\n      return;",
      "    }\n    if (!contextoValido) {\n      alert(\"Selecione um grupo ou empresa antes de salvar.\");\n      return;"
    ],
    [
      "      observacoes: sanitizeText(formData.observacoes, 1000),\n      group_id: groupId,\n      empresa_id: empresaId\n    };",
      "      observacoes: sanitizeText(formData.observacoes, 1000),\n      group_id: groupId || formData.group_id,\n      empresa_id: contexto === \"empresa\" ? empresaAtual?.id : formData.empresa_id\n    };"
    ],
    [
      "\n  if (!canUseScope()) return <p role=\"status\">Reabra a configuração no grupo ou empresa correto.</p>;\n\n  const form = (\n    <form onSubmit={handleSubmit} className=\"space-y-6\">\n      {!hasSaveHandler && <p role=\"status\">Abra esta configuração pelo status da integração para salvar alterações.</p>}\n      <Card>\n",
      "\n  const form = (\n    <form onSubmit={handleSubmit} className=\"space-y-6\">\n      <Card>\n"
    ]
  ]
};

export function integrationConfigScopeRemainder(file, source) {
  for (const [current, previous] of scopeEdits[file] || []) {
    assert.equal(source.split(current).length, 2, 'Exact integration configuration scope change');
    source = source.replace(current, () => previous);
  }
  return source;
}
