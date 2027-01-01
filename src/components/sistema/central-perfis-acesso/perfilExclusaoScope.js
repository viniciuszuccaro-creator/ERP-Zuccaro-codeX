import { normalizeIdentifier, recordMatchesGroupScope } from '../../lib/contextoMultiempresaPolicy.js';

/** @param {Record<string, unknown> | null | undefined} perfil
 * @param {{ groupId?: unknown, empresaId?: unknown, contexto?: string }} scope
 */
export function perfilNoContextoDeEscrita(perfil, { groupId, empresaId, contexto }) {
  if (!recordMatchesGroupScope(perfil, groupId)) return false;
  if (contexto === 'grupo') return true;
  const empresaAtiva = normalizeIdentifier(empresaId);
  return Boolean(empresaAtiva && normalizeIdentifier(perfil.empresa_id) === empresaAtiva);
}

export const perfilNoContextoDeExclusao = perfilNoContextoDeEscrita;
