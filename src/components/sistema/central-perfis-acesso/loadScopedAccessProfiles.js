import { base44 } from "@/api/base44Client";
import { perfilNoEscopo } from "./rbacScopeUtils";

/** @returns {Promise<Array<Record<string, any> & { id: string }>>} */
export async function loadScopedAccessProfiles({ contexto, grupoAtivoId, empresaAtivaId, empresasGrupoIds }) {
  if (!grupoAtivoId || (contexto !== "grupo" && !empresaAtivaId)) return [];

  const rows = await base44.entities.PerfilAcesso.filter({
    $or: [{ group_id: grupoAtivoId }, { grupo_id: grupoAtivoId }],
  }, "-updated_date", 500);
  if (!Array.isArray(rows)) throw new Error("Resposta inválida ao consultar perfis de acesso.");

  return rows.flatMap(perfil => typeof perfil?.id === "string"
    && perfilNoEscopo({ perfil, contexto, grupoAtivoId, empresaAtivaId, empresasGrupoIds })
    ? [{ ...perfil, id: perfil.id }]
    : []);
}
