export function notificationFilter({ groupId, empresaId, scopeType }) {
  if (!groupId) return null;
  if (scopeType === 'grupo') return { group_id: groupId };
  if (scopeType === 'empresa' && empresaId) return { group_id: groupId, empresa_id: empresaId };
  return null;
}

export function visibleNotifications(rows, filter, email) {
  if (!filter || !email) return [];
  return rows.filter(row =>
    row?.group_id === filter.group_id
    && (!filter.empresa_id || row.empresa_id === filter.empresa_id)
    && !row.arquivada
    && (!row.destinatario_email || row.destinatario_email === email)
  );
}
