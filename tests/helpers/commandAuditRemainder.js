import assert from 'node:assert/strict';
import {backupCapabilityRemainder} from './backupCapabilityRemainder.js';
import {financialFileCommandRemainder} from './financialFileCommandRemainder.js';

export const commandAuditHunks={
 'src/components/expedicao/financeiro/ConfigFinanceiroLogistica.jsx':[
  [
    "  const effectiveEmpresaId = empresaId || empresaAtual?.id || null;\n  const effectiveGroupId = groupIdProp || grupoAtual?.id || empresaAtual?.group_id || null;\n  // Fail-closed multiempresa: config financeira exige grupo e empresa (não OR).\n  const contextoValido = Boolean(effectiveGroupId && effectiveEmpresaId);",
    "  const effectiveEmpresaId = empresaId || empresaAtual?.id || null;\n  const effectiveGroupId = groupIdProp || grupoAtual?.id || empresaAtual?.group_id || null;\n  const contextoValido = Boolean(effectiveGroupId || effectiveEmpresaId);",
  ],
  [
    "{!contextoValido ? \"Selecione Grupo e Empresa (ambos) para configurar financeiro logistico.\" : \"Seu perfil nao tem permissao para alterar esta configuracao.\"}",
    "{!contextoValido ? \"Selecione grupo/empresa para configurar financeiro logistico.\" : \"Seu perfil nao tem permissao para alterar esta configuracao.\"}",
  ]
 ],
 'src/components/estoque/RequisicoesAlmoxarifadoTab.jsx':[
  ["  const { empresaAtual, grupoAtual, createInContext, updateInContext } = useContextoVisual();\n  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;","  const { empresaAtual, grupoAtual, contexto, createInContext, updateInContext } = useContextoVisual();"],
  ["  const contextoValido = Boolean(empresaAtual?.id || grupoAtual?.id)\n    && typeof groupId === 'string' && groupId.trim().length > 0\n    && [grupoAtual?.id, empresaAtual?.group_id, empresaAtual?.grupo_id]\n      .filter(value => value != null).every(value => value === groupId);","  const contextoValido = Boolean(empresaAtual?.id || grupoAtual?.id);"],
  ['          group_id: groupId,','          group_id: contexto?.group_id,'],
  ['        group_id: groupId,\n        grupo_id: groupId,','        group_id: grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || contexto?.group_id || null,\n        grupo_id: grupoAtual?.id || empresaAtual?.grupo_id || empresaAtual?.group_id || contexto?.group_id || null,'],
 ],
 'src/components/fiscal/ImportarXMLNFe.jsx':[
  ['  /** @param {{acao: string, sucesso?: boolean, motivo?: string | null, dados?: Record<string, unknown>}} options */\n',''],
  ['        group_id: groupId || null,\n        grupo_id: groupId || null,\n        empresa_id: empresaSelecionadaId || null,','        group_id: groupId || dados.group_id || null,\n        grupo_id: groupId || dados.group_id || null,\n        empresa_id: empresaSelecionadaId || dados.empresa_id || null,'],
  ["console.error('Falha ao auditar importacao XML NF-e.');","console.error('Falha ao auditar importacao XML NF-e:', error);"],
 ],
 'src/components/financeiro/GestaoRemessaRetorno.jsx':[
  ['  /** @param {{acao: string, entidade?: string, registroId?: string | null, descricao: string,\n   * dadosAnteriores?: unknown, dadosNovos?: unknown, sucesso?: boolean}} options */\n',''],
  ["console.warn('Falha ao auditar CNAB.');","console.warn('Falha ao auditar CNAB:', error);"],
 ],
 'src/components/crm/OportunidadesLista.jsx':[
  ["    mutationFn: async (/** @type {unknown} */ data) => {\n      assertWrite(\"criar\");\n      if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Dados da oportunidade invalidos.');","    mutationFn: async (data) => {\n      assertWrite(\"criar\");"],
 ],
 'src/components/comercial/PedidosEntregaTab.jsx':[
  ['                contextoValido={contextoValido}\n                canView={canView}\n                onAudit={auditEntrega}\n',''],
  ['import React, { useState, useMemo, useEffect } from "react";','import React, { useState, useMemo } from "react";'],
  [
    `import { saoPauloCivilToday } from "./centralEntregasResumo";\n\nconst PEDIDO_ENTREGA_STATUS_ATIVOS = [\n  'Aprovado',\n  'Pronto para Faturar',\n  'Faturado',\n  'Em Expedição',\n  'Em Trânsito',\n];\n\nexport function extractPedidoEntregaDataCivil(pedido, entrega = null) {\n  const raw = entrega?.data_entrega_solicitada\n    || entrega?.data_solicitada\n    || entrega?.data_prevista\n    || pedido?.data_entrega_solicitada\n    || pedido?.data_prevista_entrega\n    || null;\n  if (!raw) return null;\n  const str = String(raw).trim();\n  const civilMatch = /^(\\d{4}-\\d{2}-\\d{2})$/.exec(str);\n  if (civilMatch) return civilMatch[1];\n  const parsed = new Date(str);\n  if (Number.isNaN(parsed.getTime())) return null;\n  return saoPauloCivilToday(parsed);\n}\n\nexport function resolveEntregasCandidatas(pedido, entregas = [], dataSolicitada = "", empresaId = null) {\n  if (!pedido?.id) return [];\n  const linked = (Array.isArray(entregas) ? entregas : []).filter((e) => {\n    if (!e || e.pedido_id !== pedido.id) return false;\n    if (empresaId && e.empresa_id && e.empresa_id !== empresaId) return false;\n    return true;\n  });\n  if (dataSolicitada) {\n    return linked.filter((e) => extractPedidoEntregaDataCivil(pedido, e) === dataSolicitada);\n  }\n  return linked;\n}\n\nexport function resolveEntregaDoDia(pedido, entregas = [], dataSolicitada = "", empresaId = null) {\n  const candidatas = resolveEntregasCandidatas(pedido, entregas, dataSolicitada, empresaId);\n  return candidatas.length === 1 ? candidatas[0] : null;\n}\n\nexport function filterPedidosEntregaPorDia({\n  pedidos = [],\n  entregas = [],\n  empresaId = null,\n  dataSolicitada = "",\n} = {}) {\n  const entregasByPedido = new Map();\n  (Array.isArray(entregas) ? entregas : []).forEach((e) => {\n    if (!e?.pedido_id) return;\n    if (empresaId && e.empresa_id && e.empresa_id !== empresaId) return;\n    const list = entregasByPedido.get(e.pedido_id);\n    if (list) list.push(e);\n    else entregasByPedido.set(e.pedido_id, [e]);\n  });\n  return (Array.isArray(pedidos) ? pedidos : []).filter((p) => {\n    if (!p) return false;\n    if (p.tipo_frete !== 'CIF' && p.tipo_frete !== 'FOB') return false;\n    if (!PEDIDO_ENTREGA_STATUS_ATIVOS.includes(p.status)) return false;\n    if (empresaId && p.empresa_id && p.empresa_id !== empresaId) return false;\n    if (empresaId && !p.empresa_id) return false;\n    if (dataSolicitada) {\n      const linked = entregasByPedido.get(p.id) || [];\n      if (linked.length > 0) {\n        return linked.some((e) => extractPedidoEntregaDataCivil(p, e) === dataSolicitada);\n      }\n      return extractPedidoEntregaDataCivil(p, null) === dataSolicitada;\n    }\n    return true;\n  });\n}\n`,
    '',
  ],
  ['export default function PedidosEntregaTab({ windowMode = false, empresaId = null, groupId = null, dataSolicitada = "" }) {','export default function PedidosEntregaTab({ windowMode = false }) {'],
  ['  const [statusFiltro, setStatusFiltro] = useState("todos");\n  const [dataFiltro, setDataFiltro] = useState(dataSolicitada || "");','  const [statusFiltro, setStatusFiltro] = useState("todos");'],
  ['  useEffect(() => {\n    setDataFiltro(dataSolicitada || "");\n  }, [dataSolicitada]);\n\n',''],
  ['  const effectiveEmpresaId = empresaId || empresaAtual?.id || null;\n  const effectiveGroupId = groupId || grupoAtual?.id || empresaAtual?.group_id || null;','  const effectiveEmpresaId = empresaAtual?.id || null;\n  const effectiveGroupId = grupoAtual?.id || empresaAtual?.group_id || null;'],
  [
    `  const pedidosParaEntrega = useMemo(() => {\n    return filterPedidosEntregaPorDia({\n      pedidos,\n      entregas,\n      empresaId: effectiveEmpresaId,\n      dataSolicitada: dataFiltro,\n    });\n  }, [pedidos, entregas, effectiveEmpresaId, dataFiltro]);`,
    `  const pedidosParaEntrega = useMemo(() => {\n    return pedidos.filter(p => \n      (p.tipo_frete === 'CIF' || p.tipo_frete === 'FOB') &&\n      ['Aprovado', 'Pronto para Faturar', 'Faturado', 'Em Expedição', 'Em Trânsito'].includes(p.status)\n    );\n  }, [pedidos]);`,
  ],
  [
    `      const entregasDoPedido = entregas.filter(e => e.pedido_id === pedidoAlvo.id);\n      if (!entrega?.id && entregasDoPedido.length > 1) {\n        await auditEntrega({ acao: "PedidoEntrega.alvo_ambiguo", sucesso: false, motivo: "alvo_ambiguo", detalhes: { pedido_id: pedidoAlvo.id, entregas: entregasDoPedido.length, novoStatus }, registroId: pedidoAlvo.id });\n        throw new Error("Alvo ambíguo: o pedido possui múltiplas entregas; selecione a entrega antes de atualizar.");\n      }\n      if (!window.confirm(\`Confirma alterar o status do pedido para \${novoStatus}?\`)) {\n        await auditEntrega({ acao: "PedidoEntrega.status_cancelado", sucesso: false, motivo: "confirmacao_cancelada", detalhes: { pedido_id: pedidoAlvo.id, novoStatus }, registroId: pedidoAlvo.id });\n        throw new Error("Alteracao cancelada pelo usuario.");\n      }\n      const entregaAlvo = entrega || entregasDoPedido[0];`,
    `      if (!window.confirm(\`Confirma alterar o status do pedido para \${novoStatus}?\`)) {\n        await auditEntrega({ acao: "PedidoEntrega.status_cancelado", sucesso: false, motivo: "confirmacao_cancelada", detalhes: { pedido_id: pedidoAlvo.id, novoStatus }, registroId: pedidoAlvo.id });\n        throw new Error("Alteracao cancelada pelo usuario.");\n      }\n      const entregaAlvo = entrega || entregas.find(e => e.pedido_id === pedidoAlvo.id);`,
  ],
  [
    '  const handleVerDetalhes = (pedido) => {\n    const candidatas = resolveEntregasCandidatas(pedido, entregas, dataFiltro, effectiveEmpresaId);\n    const entrega = candidatas.length === 1 ? candidatas[0] : null;\n    setEntregaSelecionada({ pedido, entrega, candidatas });',
    '  const handleVerDetalhes = (pedido) => {\n    const entrega = entregas.find(e => e.pedido_id === pedido.id);\n    setEntregaSelecionada({ pedido, entrega });',
  ],
  [
    '                    const regiao = pedido.endereco_entrega_principal?.cidade || \'Sem Região\';\n                    const entrega = resolveEntregaDoDia(pedido, entregas, dataFiltro, effectiveEmpresaId);',
    '                    const regiao = pedido.endereco_entrega_principal?.cidade || \'Sem Região\';\n                    const entrega = entregas.find(e => e.pedido_id === pedido.id);',
  ],
  [
    `                  {(entregaSelecionada.candidatas?.length || 0) > 1 && (\n                    <div className="p-3 rounded-lg border border-amber-300 bg-amber-50 space-y-2" data-testid="entrega-candidata-selector">\n                      <p className="text-xs font-medium text-amber-900">\n                        {entregaSelecionada.entrega\n                          ? \`Entrega selecionada: \${entregaSelecionada.entrega.numero_entrega || entregaSelecionada.entrega.id}\`\n                          : \`Este pedido possui \${entregaSelecionada.candidatas.length} entregas candidatas. Selecione qual deseja atualizar:\`}\n                      </p>\n                      <div className="flex flex-wrap gap-2">\n                        {entregaSelecionada.candidatas.map((cand) => {\n                          const selecionada = entregaSelecionada.entrega?.id === cand.id;\n                          return (\n                            <Button\n                              key={cand.id}\n                              type="button"\n                              size="sm"\n                              variant={selecionada ? "default" : "outline"}\n                              data-testid={\`selecionar-entrega-\${cand.id}\`}\n                              onClick={() => setEntregaSelecionada((prev) => ({ ...prev, entrega: cand }))}\n                            >\n                              {cand.numero_entrega || cand.id} ({extractPedidoEntregaDataCivil(entregaSelecionada.pedido, cand) || "sem data"})\n                            </Button>\n                          );\n                        })}\n                      </div>\n                    </div>\n                  )}\n\n`,
    '',
  ],
  [
    `                        atualizarStatusMutation.mutate({\n                          pedidoId: entregaSelecionada.pedido.id,\n                          entrega: entregaSelecionada.entrega,\n                          novoStatus: 'Em Expedição'\n                        }, {\n                          onSuccess: () => setDetalhesOpen(false),\n                        });`,
    `                        atualizarStatusMutation.mutate({\n                          pedidoId: entregaSelecionada.pedido.id,\n                          novoStatus: 'Em Expedição'\n                        });\n                        setDetalhesOpen(false);\n                        toast.success("📦 Pedido enviado para expedição!");`,
  ],
  [
    `                        atualizarStatusMutation.mutate({\n                          pedidoId: entregaSelecionada.pedido.id,\n                          entrega: entregaSelecionada.entrega,\n                          novoStatus: 'Em Trânsito'\n                        }, {\n                          onSuccess: () => setDetalhesOpen(false),\n                        });`,
    `                        atualizarStatusMutation.mutate({\n                          pedidoId: entregaSelecionada.pedido.id,\n                          novoStatus: 'Em Trânsito'\n                        });\n                        setDetalhesOpen(false);\n                        toast.success("🚚 Pedido saiu para entrega!");`,
  ],
  ['          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">','          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">'],
  [
    `            <div className="flex items-center gap-2">\n              <Input\n                type="date"\n                value={dataFiltro}\n                onChange={(e) => setDataFiltro(e.target.value)}\n                aria-label="Filtrar entregas por data solicitada"\n                data-testid="pedidos-entrega-data-filtro"\n              />\n              {dataFiltro && (\n                <Button\n                  type="button"\n                  variant="ghost"\n                  size="sm"\n                  onClick={() => setDataFiltro("")}\n                  data-action="pedidos-entrega-limpar-data"\n                >\n                  Todas\n                </Button>\n              )}\n            </div>\n\n`,
    '',
  ],
 ],
};
export function commandAuditRemainder(file,text){
 text=backupCapabilityRemainder(file,text);
 if(!commandAuditHunks[file])return text;
 let source=financialFileCommandRemainder(file,text).replace(/\r\n/g,'\n');
 for(const [after,before] of commandAuditHunks[file]){
  assert.equal(source.split(after).length,2,file+': exactly one command/audit hunk');source=source.replace(after,before);
 }
 if(file==='src/components/fiscal/ImportarXMLNFe.jsx'){
  assert.ok(source.endsWith('\n')&&!source.endsWith('\n\n'));source=source.slice(0,-1);
 }
 return text.includes('\r\n')?source.replace(/\n/g,'\r\n'):source;
}
