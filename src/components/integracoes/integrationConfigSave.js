export async function saveIntegrationConfig({
  groupId, empresaId, key, data, getAccess, filterInContext, updateInContext, createInContext,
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

  const payload = { chave, categoria: 'Integracoes', ...scope, [key]: data };
  if (operacao === 'editar') {
    if (!existentes[0]?.id) throw new Error('Configuração existente sem identificador.');
    await updateInContext('ConfiguracaoSistema', existentes[0].id, payload);
  } else {
    await createInContext('ConfiguracaoSistema', payload);
  }
  return { status: 'saved', operacao };
}
