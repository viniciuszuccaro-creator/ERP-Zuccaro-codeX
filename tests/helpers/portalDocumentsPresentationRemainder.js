import assert from 'node:assert/strict';

const reviewedPresentation = [
    ['Sessão do portal alterada.', 'Sessao do portal alterada.'],
    ['Sessão do portal indisponível.', 'Sessao do portal indisponivel.'],
    ['Visualização da fatura bloqueada.', 'Visualizacao da fatura bloqueada.'],
    ['Usuário sem vínculo de cliente no portal.', 'Usuario sem vinculo de cliente no portal.'],
    [' aria-label="Abas de documentos do cliente"', ''],
    [' role="status" aria-live="polite" aria-busy="true">Carregando documentos do portal...', '>Carregando documentos do portal...'],
    [' role="status" aria-live="polite" aria-busy="true">Carregando notas fiscais...', '>Carregando notas fiscais...'],
    [' role="status" aria-live="polite" aria-busy="true">Carregando boletos...', '>Carregando boletos...'],
    [' role="status" aria-live="polite">Nenhuma nota fiscal encontrada', '>Nenhuma nota fiscal encontrada'],
    [' role="status" aria-live="polite">Nenhum boleto encontrado', '>Nenhum boleto encontrado'],
    ['w-5 h-5" aria-hidden />', 'w-5 h-5" />'],
    ['type="search"\n            autoComplete="off"\n            spellCheck={false}\n            aria-label="Buscar documentos do portal"\n            placeholder="Buscar documentos…"', 'placeholder="Buscar documentos..."'],
    ['\n            data-action="portal-documentos-busca"', ''],
    ['Código PIX copiado', 'Codigo PIX copiado'],
    ['XML não disponível', 'XML nao disponivel'],
    ["'PIX não disponível.'", "'PIX nao disponivel.'"],
    ["'PIX não disponível'", "'PIX nao disponivel'"],
  ];

const scopedDocumentEdits = [
  [
    "import { useUser } from '@/components/lib/UserContext';\nimport { portalOrdersScope, selectPortalScopeRows } from './portalOrdersScope';\nimport {\n",
    "import { useUser } from '@/components/lib/UserContext';\nimport {\n"
  ],
  [
    " */\nexport default function DocumentosCliente({ clienteId: clienteIdVinculado }) {\n  const { user: sessionUser, isLoading: authLoading, error: authError } = useUser();\n",
    " */\nexport default function DocumentosCliente() {\n  const { user: sessionUser, isLoading: authLoading, error: authError } = useUser();\n"
  ],
  [
    "\n  const { data: contexto, isLoading: loadingCtx, isError: contextFailed } = useQuery({\n    queryKey: ['portal-docs-contexto', sessionUser?.id],\n",
    "\n  const { data: contexto, isLoading: loadingCtx } = useQuery({\n    queryKey: ['portal-docs-contexto', sessionUser?.id],\n"
  ],
  [
    "  const cliente = !authLoading && !authError && contexto?.user?.id === sessionUser?.id ? contexto?.cliente : null;\n  const clienteId = cliente?.id === clienteIdVinculado ? cliente?.id : null;\n  const escopoDocumentos = clienteId ? portalOrdersScope(cliente, sessionUser?.id) : null;\n\n  const { data: notasFiscais = [], isLoading: loadingNFe, isError: nfeFailed } = useQuery({\n    queryKey: ['minhas-nfes', clienteId, sessionUser?.id, escopoDocumentos],\n    enabled: !!escopoDocumentos,\n    queryFn: async () => {\n      if (!escopoDocumentos) return [];\n      const list = await base44.entities.NotaFiscal.filter({\n        cliente_fornecedor_id: clienteId,\n        group_id: escopoDocumentos.group_id,\n        empresa_id: escopoDocumentos.empresa_id,\n      }, '-data_emissao', 100);\n      if (!Array.isArray(list)) throw new Error('Resposta de notas fiscais inválida.');\n      return applyPortalReadScope({\n",
    "  const cliente = !authLoading && !authError && contexto?.user?.id === sessionUser?.id ? contexto?.cliente : null;\n  const clienteId = cliente?.id;\n\n  const { data: notasFiscais = [], isLoading: loadingNFe } = useQuery({\n    queryKey: ['minhas-nfes', clienteId, sessionUser?.id],\n    enabled: !!clienteId,\n    queryFn: async () => {\n      if (!clienteId) return [];\n      const list = await base44.entities.NotaFiscal.filter({\n        cliente_fornecedor_id: clienteId,\n      }, '-data_emissao', 100);\n      return applyPortalReadScope({\n"
  ],
  [
    "        portalClienteId: clienteId,\n        records: selectPortalScopeRows(\n          list.filter(item => item && (item.cliente_fornecedor_id == null || item.cliente_fornecedor_id === clienteId))\n            .map(item => ({ ...item, cliente_id: item.cliente_id ?? item.cliente_fornecedor_id })),\n          escopoDocumentos,\n        ),\n      });\n",
    "        portalClienteId: clienteId,\n        records: list.map((item) => ({ ...item, cliente_id: item.cliente_id || item.cliente_fornecedor_id })),\n      });\n"
  ],
  [
    "\n  const { data: contasReceber = [], isLoading: loadingBoletos, isError: boletoFailed } = useQuery({\n    queryKey: ['meus-boletos', clienteId, sessionUser?.id, escopoDocumentos],\n    enabled: !!escopoDocumentos,\n    queryFn: async () => {\n      if (!escopoDocumentos) return [];\n      const list = await base44.entities.ContaReceber.filter(escopoDocumentos, '-data_vencimento', 100);\n      return filtrarTitulosPortal(selectPortalScopeRows(list, escopoDocumentos), clienteId);\n    },\n",
    "\n  const { data: contasReceber = [], isLoading: loadingBoletos } = useQuery({\n    queryKey: ['meus-boletos', clienteId, sessionUser?.id],\n    enabled: !!clienteId,\n    queryFn: async () => {\n      if (!clienteId) return [];\n      const list = await base44.entities.ContaReceber.filter({ cliente_id: clienteId }, '-data_vencimento', 100);\n      return filtrarTitulosPortal(list, clienteId);\n    },\n"
  ],
  [
    "    onSuccess: () => {\n      qc.invalidateQueries({ queryKey: ['meus-boletos', clienteId, sessionUser?.id, escopoDocumentos] });\n      toast.success('Dados existentes disponibilizados no portal');\n",
    "    onSuccess: () => {\n      qc.invalidateQueries({ queryKey: ['meus-boletos', clienteId] });\n      toast.success('Dados existentes disponibilizados no portal');\n"
  ],
  [
    "\n  if (contextFailed) return <p role=\"alert\">Não foi possível verificar o vínculo de documentos do Portal.</p>;\n\n  if (!clienteId) {\n    return <div className=\"p-6 text-sm text-amber-700\" role=\"status\">Usuário sem vínculo de cliente no portal.</div>;\n  }\n\n  if (!escopoDocumentos) {\n    return <div className=\"p-6 text-sm text-amber-700\" role=\"status\">Documentos indisponíveis para o cliente e a empresa vinculados.</div>;\n  }\n",
    "\n  if (!clienteId) {\n    return <div className=\"p-6 text-sm text-amber-700\">Usuário sem vínculo de cliente no portal.</div>;\n  }\n"
  ],
  [
    "            <p role=\"status\" aria-live=\"polite\" aria-busy=\"true\">Carregando notas fiscais...</p>\n          ) : nfeFailed ? (\n            <p role=\"alert\">Não foi possível consultar as notas fiscais deste cliente.</p>\n          ) : (\n",
    "            <p role=\"status\" aria-live=\"polite\" aria-busy=\"true\">Carregando notas fiscais...</p>\n          ) : (\n"
  ],
  [
    "            <p role=\"status\" aria-live=\"polite\" aria-busy=\"true\">Carregando boletos...</p>\n          ) : boletoFailed ? (\n            <p role=\"alert\">Não foi possível consultar os boletos deste cliente.</p>\n          ) : (\n",
    "            <p role=\"status\" aria-live=\"polite\" aria-busy=\"true\">Carregando boletos...</p>\n          ) : (\n"
  ]
];

export function portalDocumentsPresentationRemainder(source) {
  if (source.includes('const escopoDocumentos')) {
    const newline = source.includes('\r\n') ? '\r\n' : '\n';
    for (const [after, before] of scopedDocumentEdits) {
      const hunk = after.replaceAll('\n', newline);
      assert.equal(source.split(hunk).length, 2, 'Exact Portal document scope change');
      source = source.replace(hunk, () => before.replaceAll('\n', newline));
    }
  }
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  for (const [current, previous] of reviewedPresentation) {
    const hunk = current.replaceAll('\n', newline);
    assert.equal(source.split(hunk).length, 2, current);
    source = source.replace(hunk, () => previous.replaceAll('\n', newline));
  }
  return source;
}
