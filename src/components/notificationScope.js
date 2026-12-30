export function notificationFilter({ groupId, empresaId, scopeType }) {
  if (!groupId) return null;
  if (scopeType === 'grupo') return { group_id: groupId };
  if (scopeType === 'empresa' && empresaId) return { group_id: groupId, empresa_id: empresaId };
  return null;
}

export function visibleNotifications(rows, filter, user) {
  if (!filter || !user?.id || !user.email) return [];
  return rows.filter(row =>
    row?.group_id === filter.group_id
    && (!filter.empresa_id || row.empresa_id === filter.empresa_id)
    && !row.arquivada
    && (!row.usuario_id || row.usuario_id === user.id)
    && (!row.destinatario_email || row.destinatario_email === user.email)
  );
}
