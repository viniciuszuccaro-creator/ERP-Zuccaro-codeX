import { normalizeIdentifier } from './contextoMultiempresaPolicy.js';

const hasText = value => typeof value === 'string' && value.trim().length > 0;

export function inspectIntegrationConfig(config, key) {
  if (config != null && (typeof config !== 'object' || Array.isArray(config)
    || (config.ativo != null && typeof config.ativo !== 'boolean'))) {
    throw new Error('Estado de integração inválido.');
  }
  const ativo = config?.ativo ?? null;
  return {
    ativo,
    configurado: ativo === true && hasText(config.api_key)
      && (key !== 'integracao_whatsapp' || hasText(config.instance_id)),
    provedor: hasText(config?.provedor) ? config.provedor.trim() : null,
  };
}

export function readOwnedIntegrationRecord(rows, empresaId, groupId) {
  if (!Array.isArray(rows)) throw new Error('Resposta inválida das integrações.');
  if (rows.length === 0) return null;
  const record = rows[0];
  if (!record?.id || normalizeIdentifier(record.empresa_id) !== empresaId
    || normalizeIdentifier(record.group_id) !== groupId) {
    throw new Error('Registro de integração fora do contexto autorizado.');
  }
  return record;
}
