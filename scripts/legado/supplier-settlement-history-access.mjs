const identifier = /^[a-z_][a-z0-9_]{0,62}$/;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const sha256 = /^[a-f0-9]{64}$/;
const policy = 'supplier_history_batch_access';
const insertColumns = [
  'group_id', 'empresa_id', 'source_archive_sha256', 'source_report', 'source_sequence_hex',
  'supplier_legacy_code', 'fiscal_note_number', 'legacy_settlement_marker', 'original_title_amount',
  'manifest_sha256', 'source_snapshot',
];

// SQL de ensaio para uma tabela nova. Executar junto à definição canônica em transação.
export function renderSupplierHistoryAccess({ schema, role, groupId, empresaIds, manifestSha256 }) {
  if (!identifier.test(schema) || ['public', 'pg_catalog', 'information_schema'].includes(schema)
      || !identifier.test(role) || role === 'public' || !uuid.test(groupId)
      || !Array.isArray(empresaIds) || !empresaIds.length || !empresaIds.every(id => uuid.test(id))
      || !sha256.test(manifestSha256)) {
    throw new Error('HISTORY_ACCESS_SCOPE_INVALID');
  }
  const table = `"${schema}".legacy_supplier_settlement_history`;
  const scope = `group_id = '${groupId}'::uuid
    AND empresa_id IN (${[...new Set(empresaIds)].sort().map(id => `'${id}'::uuid`).join(', ')})
    AND group_id::text = pg_catalog.current_setting('app.group_id', true)
    AND empresa_id::text = pg_catalog.current_setting('app.empresa_id', true)
    AND manifest_sha256 = '${manifestSha256}'`;
  const columns = insertColumns.join(', ');
  return {
    open: `
CREATE POLICY ${policy}_read ON ${table} FOR SELECT TO "${role}" USING (${scope});
CREATE POLICY ${policy}_insert ON ${table} FOR INSERT TO "${role}" WITH CHECK (${scope} AND NOT archived);
CREATE POLICY ${policy}_archive ON ${table} FOR UPDATE TO "${role}" USING (${scope} AND NOT archived)
  WITH CHECK (${scope} AND archived);
GRANT SELECT (${columns}, archived), INSERT (${columns}), UPDATE (archived) ON ${table} TO "${role}";
`.trim(),
    close: `
DROP POLICY ${policy}_archive ON ${table};
DROP POLICY ${policy}_insert ON ${table};
DROP POLICY ${policy}_read ON ${table};
REVOKE SELECT (${columns}, archived), INSERT (${columns}), UPDATE (archived) ON ${table} FROM "${role}";
`.trim(),
  };
}
