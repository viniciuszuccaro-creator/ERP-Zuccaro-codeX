import { validarSegregacaoAntesDeSalvar } from './segregacaoPerfil.js';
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

/** @param {Record<string, unknown>} perfil
 * @param {{ groupId?: unknown, empresaId?: unknown, contexto?: string }} scope
 */
export function prepararEscopoNovoPerfil(perfil, { groupId, empresaId, contexto }) {
  const grupoAtivo = normalizeIdentifier(groupId);
  const empresaAtiva = contexto === 'grupo' ? null : normalizeIdentifier(empresaId);
  if (!grupoAtivo || (contexto !== 'grupo' && !empresaAtiva)) {
    throw new Error('Selecione um contexto válido antes de criar o perfil.');
  }

  const gruposInformados = [perfil.group_id, perfil.grupo_id, perfil.grupo_empresarial_id]
    .map(normalizeIdentifier).filter(Boolean);
  const empresaInformada = normalizeIdentifier(perfil.empresa_id);
  if (gruposInformados.some((grupo) => grupo !== grupoAtivo)
    || (empresaInformada && empresaInformada !== empresaAtiva)) {
    throw new Error('O destino do perfil deve corresponder ao contexto ativo.');
  }

  return {
    ...perfil,
    group_id: grupoAtivo,
    grupo_id: grupoAtivo,
    empresa_id: empresaAtiva || null,
    conflitos_sod_detectados: validarSegregacaoAntesDeSalvar(perfil.permissoes),
  };
}
