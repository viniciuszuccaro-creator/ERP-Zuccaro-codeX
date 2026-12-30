const integrationKeys = [
  'integracao_nfe', 'integracao_boletos', 'integracao_whatsapp',
  'integracao_marketplaces', 'integracao_bancos',
];

export function readIntegrationFlags(rows) {
  if (!Array.isArray(rows)) throw new Error('Resposta inválida das integrações.');
  if (rows.length === 0) return null;
  const record = rows[0];
  if (!record?.id) throw new Error('Registro de integrações inválido.');

  return Object.fromEntries(integrationKeys.map(key => {
    const config = record[key];
    if (config != null && (typeof config !== 'object' || Array.isArray(config)
      || (config.ativo != null && typeof config.ativo !== 'boolean'))) {
      throw new Error('Estado de integração inválido.');
    }
    return [key, config?.ativo ?? null];
  }));
}
