/**
 * Política de persistência de ConfiguracaoSistema / upsertConfig.
 * Modo local explícito pode usar fallback entity; HTTP/remote não.
 */

/**
 * @param {{ localOnly?: boolean, httpMode?: boolean }} [flags]
 * @returns {boolean}
 */
export function canFallbackConfigToLocalEntity({
  localOnly = false,
  httpMode = false,
} = {}) {
  return Boolean(localOnly) && !httpMode;
}

/**
 * Seleciona um registro ordenado do mais recente, respeitando a herança do contexto.
 * @param {unknown} records
 * @param {string} chave
 * @param {{ empresaId?: string | null, grupoId?: string | null, exact?: boolean }} [options]
 */
export function selectScopedConfigRecord(records, chave, { empresaId, grupoId, exact = false } = {}) {
  const candidates = (Array.isArray(records) ? records : []).filter(record => record?.chave === chave);
  const sameScope = (record, empresa, grupo) =>
    (record.empresa_id || null) === (empresa || null) && (record.group_id || null) === (grupo || null);
  return candidates.find(record => sameScope(record, empresaId, grupoId))
    ?? (!exact && empresaId && grupoId ? candidates.find(record => sameScope(record, empresaId, null)) : null)
    ?? (!exact && grupoId ? candidates.find(record => sameScope(record, null, grupoId)) : null)
    ?? (!exact ? candidates.find(record => sameScope(record, null, null)) : null)
    ?? null;
}
