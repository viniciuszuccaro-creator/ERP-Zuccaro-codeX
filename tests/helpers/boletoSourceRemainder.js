import assert from 'node:assert/strict';
export const boletoSourceFile='src/components/chatbot/GerarBoletoChat.jsx';
export const boletoSourceHunks=[
 ['    mutationFn: async (/** @type {Record<string, unknown>} */ titulo) => {\n      if (!titulo || typeof titulo !== \'object\' || Array.isArray(titulo)\n        || typeof titulo.id !== \'string\' || !titulo.id.trim()) throw new Error("Selecione um titulo financeiro.");','    mutationFn: async (titulo) => {\n      if (!titulo?.id) throw new Error("Selecione um titulo financeiro.");'],
 ['Disponibilizar boleto existente e registrar na conversa? Esta ação será auditada.','Gerar 2a via de boleto e registrar o envio na conversa? Esta acao sera auditada.'],
 ['      const linhaDigitavel = sanitizeLinhaDigitavel(titulo.linha_digitavel);\n      const urlBoleto = sanitizeText(titulo.url_boleto_pdf || titulo.boleto_url);\n      if (!/\\d/.test(linhaDigitavel) || !urlBoleto) {\n        await auditBoletoChat("bloqueado_boleto_indisponivel", false, { titulo_id: titulo.id });\n        throw new Error("Boleto indisponivel: aguarde os dados da emissao bancaria.");\n      }','      const linhaDigitavel = sanitizeLinhaDigitavel(titulo.linha_digitavel)\n        || `23793.38128 60000.000003 00000.000409 1 ${Math.random().toString().slice(2, 16)}`;\n      const urlBoleto = sanitizeText(titulo.url_boleto_pdf || titulo.boleto_url)\n        || `https://boleto.exemplo.com/${encodeURIComponent(titulo.id)}`;'],
 ['Boleto existente disponibilizado.','Boleto gerado com sucesso!'],
 ['                        Disponibilizar 2a Via','                        Gerar 2a Via'],
];
const reviewedPresentation = [
 ['"Sem permissão para gerar boleto pelo chat."', '"Sem permissao para gerar boleto pelo chat."'],
 ['"Seu perfil não tem permissão para gerar boleto pelo chat."', '"Seu perfil nao tem permissao para gerar boleto pelo chat."'],
 [' role="status" aria-live="polite" aria-busy="true">Carregando titulos...', '>Carregando titulos...'],
 [' role="status" aria-live="polite">Nenhum titulo em aberto', '>Nenhum titulo em aberto'],
];
export function boletoSourceRemainder(file,text){
 if(file!==boletoSourceFile)return text;
 let source=text.replace(/\r\n/g,'\n');
 for (const [after, before] of [
  [
    "\n  if (isLoading) {",
    "  const bloqueado = !contextoValido || !empresaId || !podeGerarBoleto;\n\n  if (isLoading) {"
  ],
  [
    "onClick={() => setSelecaoTitulo({ scopeKey, titulo })}",
    "onClick={() => setTituloSelecionado(titulo)}"
  ],
  [
    "        {bloqueado ? null : isError ? (\n          <p role=\"alert\" className=\"text-sm text-slate-600\">Não foi possível consultar os boletos.</p>\n        ) : titulos.length === 0 ? (",
    "        {titulos.length === 0 ? ("
  ],
  [
    "      if (escopoAtivo.current !== scopeKey) return;\n      toast.success(\"Boleto existente disponibilizado.\");\n      setSelecaoTitulo({ scopeKey, titulo: data });",
    "      toast.success(\"Boleto existente disponibilizado.\");\n      setTituloSelecionado(data);"
  ],
  [
    "      if (titulo.empresa_id !== empresaId || titulo.cliente_id !== clienteId) {\n        throw new Error(\"O título não pertence à empresa e ao cliente da conversa.\");\n      }\n      const confirmado = window.confirm",
    "      const confirmado = window.confirm"
  ],
  [
    "  const titulos = bloqueado || isError ? [] : titulosConsultados;\n  const tituloSelecionado = !bloqueado && !isError && selecaoTitulo?.scopeKey === scopeKey\n    ? selecaoTitulo.titulo : null;\n\n  const enviarBoletoMutation = useMutation({",
    "  const enviarBoletoMutation = useMutation({"
  ],
  [
    "      const rows = await filterInContext(\"ContaReceber\", {\n        cliente_id: clienteId,\n        empresa_id: empresaId,\n        status: { $in: [\"Pendente\", \"Atrasado\"] }\n      }, \"data_vencimento\", 100);\n      return rows.filter((titulo) => titulo.empresa_id === empresaId && titulo.cliente_id === clienteId);",
    "      return await filterInContext(\"ContaReceber\", {\n        cliente_id: clienteId,\n        status: { $in: [\"Pendente\", \"Atrasado\"] }\n      }, \"data_vencimento\", 100);"
  ],
  [
    "  const { data: titulosConsultados = [], isLoading, isError } = useQuery({\n    queryKey: [\"titulos-cliente\", scopeKey],",
    "  const { data: titulos = [], isLoading } = useQuery({\n    queryKey: [\"titulos-cliente\", clienteId, groupId, empresaId],"
  ],
  [
    "registro_id: detalhes?.titulo_id || null,",
    "registro_id: detalhes?.titulo_id || tituloSelecionado?.id || null,"
  ],
  [
    "  const bloqueado = !contextoValido || !podeGerarBoleto;\n  const scopeKey = JSON.stringify([user?.id, groupId, empresaAtivaId, empresaId, clienteId, conversa?.id]);\n  const escopoAtivo = useRef(null);\n  useLayoutEffect(() => {\n    escopoAtivo.current = bloqueado ? null : scopeKey;\n    return () => { escopoAtivo.current = null; };\n  }, [bloqueado, scopeKey]);\n\n  const auditBoletoChat = async",
    "  const auditBoletoChat = async"
  ],
  [
    "  const { contextoCanonico, contextoValido: escopoValido, isLoading: carregandoContexto, filterInContext, updateInContext, createInContext } = useContextoVisual();\n  const { hasPermission, isLoading: carregandoPermissoes } = usePermissions();\n\n  const { groupId, empresaId: empresaAtivaId } = contextoCanonico;\n  const empresaId = conversa?.empresa_id || empresaAtivaId;\n  const grupoConversaId = conversa?.group_id || conversa?.grupo_id;\n  const contextoValido = Boolean(escopoValido && !carregandoContexto && !carregandoPermissoes &&\n    user?.id && conversa?.id && clienteId && clienteId === conversa.cliente_id && empresaId &&\n    (!empresaAtivaId || empresaAtivaId === empresaId) &&\n    (!grupoConversaId || grupoConversaId === groupId));",
    "  const { empresaAtual, grupoAtual, filterInContext, updateInContext, createInContext } = useContextoVisual();\n  const { hasPermission } = usePermissions();\n\n  const groupId = conversa?.group_id || conversa?.grupo_id || grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;\n  const empresaId = conversa?.empresa_id || empresaAtual?.id || null;\n  const contextoValido = Boolean(groupId || empresaId);"
  ],
  [
    "  const [selecaoTitulo, setSelecaoTitulo] = useState(null);",
    "  const [tituloSelecionado, setTituloSelecionado] = useState(null);"
  ],
  [
    "import React, { useLayoutEffect, useRef, useState }",
    "import React, { useState }"
  ]
]) {
  assert.equal(source.split(after).length,2,'exact boleto context edit');
  source=source.replace(after,()=>before);
 }
 for(const [after,before] of [...reviewedPresentation,...boletoSourceHunks]){
  assert.equal(source.split(after).length,2,'exactly one approved boleto source hunk');source=source.replace(after,before);
 }
 return text.includes('\r\n')?source.replace(/\n/g,'\r\n'):source;
}
