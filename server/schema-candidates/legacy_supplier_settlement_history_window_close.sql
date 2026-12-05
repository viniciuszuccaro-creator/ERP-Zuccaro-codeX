-- Run inside a pinned transaction, including when retrying after interruption.
-- Close only the privileges created by the window on the newly created table.
-- Logical reversal, when requested, must complete before closing this window.
\set supplier_history_require_login false
\ir legacy_supplier_settlement_history_destination.sql
REVOKE UPDATE (archived) ON :"target_schema".legacy_supplier_settlement_history FROM :"loader_role";
REVOKE INSERT (
  group_id, empresa_id, source_archive_sha256, source_report, source_sequence_hex,
  supplier_legacy_code, fiscal_note_number, legacy_settlement_marker,
  original_title_amount, manifest_sha256, source_snapshot
) ON :"target_schema".legacy_supplier_settlement_history FROM :"loader_role";
REVOKE SELECT ON :"target_schema".legacy_supplier_settlement_history FROM :"loader_role";
DROP POLICY IF EXISTS supplier_history_load_window ON :"target_schema".legacy_supplier_settlement_history;
