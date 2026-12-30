import { isPortalClienteIdentificado } from '../lib/portalClientePolicy.js';

export function portalOrdersScope(cliente, actorId) {
  const clienteId = cliente?.id;
  const groupId = cliente?.group_id;
  const empresaId = cliente?.empresa_id;
  if (![actorId, clienteId, groupId, empresaId].every(isPortalClienteIdentificado)) return null;
  return { cliente_id: clienteId, group_id: groupId, empresa_id: empresaId };
}

export function selectPortalScopeRows(rows, scope) {
  if (!scope) return [];
  if (!Array.isArray(rows)) throw new Error('Resposta de pedidos do portal inválida');
  return rows.filter(row => row?.cliente_id === scope.cliente_id
    && row.group_id === scope.group_id && row.empresa_id === scope.empresa_id);
}

export function selectPortalTracking(deliveries, deliveryId) {
  if (deliveryId) return deliveries.filter(delivery => delivery.id === deliveryId);
  return deliveries.filter(delivery =>
    !['Entregue', 'Cancelado', 'Aguardando Separação'].includes(delivery.status)
  );
}
