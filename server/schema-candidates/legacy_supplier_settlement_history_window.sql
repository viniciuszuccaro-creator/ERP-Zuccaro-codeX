-- Run only inside the caller's pinned and reviewed transaction.
-- psql variables must come from the verified manifest and destination receipt.
\set supplier_history_require_login true
\ir legacy_supplier_settlement_history_destination.sql
CREATE POLICY supplier_history_load_window ON :"target_schema".legacy_supplier_settlement_history
  TO :"loader_role"
  USING (
    group_id = :'group_id'::uuid
    AND group_id = nullif(current_setting('app.group_id', true), '')::uuid
    AND empresa_id IN (:'company_a'::uuid, :'company_b'::uuid)
    AND empresa_id = nullif(current_setting('app.empresa_id', true), '')::uuid
    AND manifest_sha256 = :'manifest_sha'
  );

GRANT SELECT ON :"target_schema".legacy_supplier_settlement_history TO :"loader_role";
GRANT INSERT (
  group_id, empresa_id, source_archive_sha256, source_report, source_sequence_hex,
  supplier_legacy_code, fiscal_note_number, legacy_settlement_marker,
  original_title_amount, manifest_sha256, source_snapshot
) ON :"target_schema".legacy_supplier_settlement_history TO :"loader_role";
GRANT UPDATE (archived) ON :"target_schema".legacy_supplier_settlement_history TO :"loader_role";
