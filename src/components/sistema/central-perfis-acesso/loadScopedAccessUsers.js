import { base44 } from "@/api/base44Client";
import { usuarioNoEscopo } from "./rbacScopeUtils";

/** @returns {Promise<Array<Record<string, any> & { id: string, perfil_acesso_id?: string }>>} */
export async function loadScopedAccessUsers({ contexto, grupoAtivoId, empresaAtivaId, empresasGrupoIds }) {
  if (!grupoAtivoId || (contexto !== "grupo" && !empresaAtivaId)) return [];

  const empresas = contexto === "grupo" ? empresasGrupoIds : [empresaAtivaId];
  /** @type {Array<Record<string, string | { $in: string[] }>>} */
  const marcadores = [
    { group_id: grupoAtivoId },
    { grupo_id: grupoAtivoId },
    { grupo_atual_id: grupoAtivoId },
  ];
  if (empresas.length) {
    marcadores.push(
      { empresa_id: { $in: empresas } },
      { empresa_atual_id: { $in: empresas } },
    );
  }

  const rows = await base44.entities.User.filter({ $or: marcadores });
  if (!Array.isArray(rows)) throw new Error("Resposta inválida ao consultar usuários.");
  return rows.flatMap(usuario => typeof usuario?.id === "string"
    && usuarioNoEscopo({ usuario, contexto, grupoAtivoId, empresaAtivaId, empresasGrupoIds })
    ? [{ ...usuario, id: usuario.id }]
    : []);
}
