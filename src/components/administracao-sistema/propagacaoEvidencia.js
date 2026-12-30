export function summarizePropagation(records, { groupId, empresaId, scopeType }) {
  const rows = records.filter(record =>
    groupId && record?.group_id === groupId
    && (scopeType === 'grupo' || (scopeType === 'empresa' && empresaId && record.empresa_id === empresaId))
    && record.entidade === 'PropagacaoAutomatica'
    && record.tipo_auditoria === 'sincronizacao'
  );
  const success = rows.filter(row => row.dados_novos?.sucesso === true).length;
  const errors = rows.filter(row => row.dados_novos?.sucesso === false).length;
  const confirmed = success + errors;
  return {
    rows,
    success,
    errors,
    unknown: rows.length - confirmed,
    rate: confirmed ? Math.round(success * 100 / confirmed) : null,
  };
}
