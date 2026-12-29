import { usuarioNoEscopo } from "../../sistema/central-perfis-acesso/rbacScopeUtils.js";

export { normalizeEmpresaIds } from "../../sistema/central-perfis-acesso/rbacScopeUtils.js";

/**
 * @param {{ contexto?: string, empresaAtual?: { id?: string, group_id?: string, grupo_id?: string },
 *   grupoAtual?: { id?: string }, empresasDoGrupo?: Array<{ id: string }> }} [context]
 */
export function getAccessScope({ contexto, empresaAtual, grupoAtual, empresasDoGrupo = [] } = {}) {
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = contexto === "grupo" ? null : empresaAtual?.id || null;
  const empresasIds = empresasDoGrupo.map((empresa) => empresa.id).filter(Boolean);
  const scopeKey = contexto === "grupo" ? (groupId || "sem-grupo") : (empresaId || groupId || "sem-contexto");

  return {
    groupId,
    empresaId,
    empresasIds,
    scopeKey,
    contextoValido: contexto === "grupo" ? !!groupId : !!empresaId,
  };
}

export function isUserInAccessScope(user, scope, contexto, empresaAtual) {
  return scope.contextoValido && usuarioNoEscopo({
    usuario: user,
    contexto,
    grupoAtivoId: scope.groupId,
    empresaAtivaId: empresaAtual?.id,
    empresasGrupoIds: scope.empresasIds,
  });
}

export function buildAccessAudit({ operador, scope, empresaAtual, acao, entidade, registroId, descricao, dadosAnteriores, dadosNovos }) {
  return {
    usuario: operador?.full_name || operador?.email || "Usuário",
    usuario_id: operador?.id || null,
    empresa_id: scope?.empresaId || null,
    group_id: scope?.groupId || null,
    empresa_nome: empresaAtual?.nome_fantasia || empresaAtual?.razao_social || null,
    acao,
    modulo: "Controle de Acesso",
    tipo_auditoria: "seguranca",
    entidade,
    registro_id: registroId || null,
    descricao,
    dados_anteriores: dadosAnteriores || null,
    dados_novos: dadosNovos || null,
    sucesso: true,
    data_hora: new Date().toISOString(),
  };
}
