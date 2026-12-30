import { inspectIntegrationConfig } from '../lib/integrationConfigurationPolicy.js';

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

export function readIntegrationFlags(rows) {
  const record = readRecord(rows);
  if (!record) return null;
  return Object.fromEntries(integrationKeys.map(key => [key, inspectIntegrationConfig(record[key], key).ativo]));
}

export function readIntegrationConfiguration(rows, key) {
  return inspectIntegrationConfig(readRecord(rows)?.[key], key);
}
