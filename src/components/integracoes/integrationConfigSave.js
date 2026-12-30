export async function loadIntegrationConfig({
  groupId, empresaId, key, getAccess, filterInContext,
}) {
  const access = getAccess();
  if (!groupId || !access?.podeVisualizar) return { status: 'blocked' };

  const scope = empresaId ? { empresa_id: empresaId, group_id: groupId } : { group_id: groupId };
  const chave = `integracoes_${empresaId || groupId}`;
  const rows = await filterInContext('ConfiguracaoSistema', { chave, ...scope }, undefined, 1);
  if (!getAccess()?.podeVisualizar) return { status: 'blocked' };
  if (!Array.isArray(rows)) throw new Error('Resposta inválida ao consultar configurações.');
  const record = rows[0];
  const config = record?.[key];
  if (config == null) return { status: 'ready', config: undefined };
  if (!record?.id || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error('Configuração gravada inválida.');
  }

  return {
    status: 'ready',
    config: { ...config, id: record.id, group_id: groupId, empresa_id: empresaId },
  };
}

export async function saveIntegrationConfig({
  groupId, empresaId, key, data, activeOnly = false, getAccess, filterInContext, updateInContext, createInContext,
}) {
  if (!groupId || !getAccess()) return { status: 'context' };

  const scope = empresaId ? { empresa_id: empresaId, group_id: groupId } : { group_id: groupId };
  const chave = `integracoes_${empresaId || groupId}`;
  const existentes = await filterInContext('ConfiguracaoSistema', { chave, ...scope }, undefined, 1);
  const access = getAccess();
  if (!access) return { status: 'context' };
  if (!Array.isArray(existentes)) throw new Error('Resposta inválida ao consultar configurações.');

  const operacao = existentes.length > 0 ? 'editar' : 'criar';
  if (!(operacao === 'editar' ? access.podeEditar : access.podeCriar)) {
    return { status: 'denied', operacao };
  }

  let config = data;
  if (activeOnly) {
    const existingConfig = existentes[0]?.[key];
    if (typeof data?.ativo !== 'boolean'
      || (existingConfig != null && (typeof existingConfig !== 'object' || Array.isArray(existingConfig)))) {
      throw new Error('Configuração inválida para alternar o estado.');
    }
    config = { ...existingConfig, ativo: data.ativo };
  }

  const payload = { chave, categoria: 'Integracoes', ...scope, [key]: config };
  if (operacao === 'editar') {
    if (!existentes[0]?.id) throw new Error('Configuração existente sem identificador.');
    await updateInContext('ConfiguracaoSistema', existentes[0].id, payload);
  } else {
    await createInContext('ConfiguracaoSistema', payload);
  }
  return { status: 'saved', operacao };
}
