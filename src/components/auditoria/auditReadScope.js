/** Confere o escopo retornado pela consulta antes de entregar os eventos à interface. */
export async function readScopedAuditLogs(read, filtros, ordem, limite) {
  if (!filtros?.group_id) throw new Error("Grupo obrigatório para consultar auditoria.");
  const rows = await read(filtros, ordem, limite);
  if (!Array.isArray(rows)) throw new Error("Resposta de auditoria inválida.");
  const criterios = Object.entries(filtros);
  return rows.filter(row => row && criterios.every(([campo, valor]) => row[campo] === valor));
}
