const integrationKeys = [
  'integracao_nfe', 'integracao_boletos', 'integracao_whatsapp',
  'integracao_marketplaces', 'integracao_bancos',
];

function readRecord(rows) {
  if (!Array.isArray(rows)) throw new Error('Resposta inválida das integrações.');
  if (rows.length === 0) return null;
  const record = rows[0];
  if (!record?.id) throw new Error('Registro de integrações inválido.');
  return record;
}

function readConfig(record, key) {
  const config = record?.[key];
  if (config != null && (typeof config !== 'object' || Array.isArray(config)
    || (config.ativo != null && typeof config.ativo !== 'boolean'))) {
    throw new Error('Estado de integração inválido.');
  }
  return config;
}

export function readIntegrationFlags(rows) {
  const record = readRecord(rows);
  if (!record) return null;
  return Object.fromEntries(integrationKeys.map(key => [key, readConfig(record, key)?.ativo ?? null]));
}

export function readIntegrationConfiguration(rows, key) {
  const config = readConfig(readRecord(rows), key);
  const hasValue = value => typeof value === 'string' && value.trim().length > 0;
  const ativo = config?.ativo ?? null;
  const configurado = ativo === true && hasValue(config.api_key)
    && (key !== 'integracao_whatsapp' || hasValue(config.instance_id));
  return {
    ativo,
    configurado,
    provedor: hasValue(config?.provedor) ? config.provedor.trim() : null,
  };
}
