-- Run on the same data connection and search_path used by the API runtime.
-- Returns aggregate flags only. It does not read any historical rows.
\set ON_ERROR_STOP on
BEGIN READ ONLY;

WITH destino AS (
  SELECT to_regclass(format('%I.%I', current_schema(), 'ajustes_historicos_preco')) AS relation,
    to_regclass('ajustes_historicos_preco') AS resolved_relation
)
SELECT relation IS NOT NULL AS tabela_presente_no_schema,
  COALESCE(relation = resolved_relation, false) AS resolve_no_schema,
  COALESCE(NOT (r.rolsuper OR r.rolbypassrls), false) AS papel_sem_bypass,
  COALESCE(c.relrowsecurity, false) AS rls_ativa,
  COALESCE(c.relforcerowsecurity, false) AS rls_forcada,
  COALESCE(has_table_privilege(relation, 'SELECT'), false) AS select_efetivo,
  COALESCE(has_any_column_privilege(relation, 'INSERT,UPDATE')
    OR has_table_privilege(relation, 'DELETE,TRUNCATE'), false) AS privilegio_escrita,
  (SELECT count(*) FROM pg_policy p WHERE p.polrelid = relation AND p.polcmd IN ('r', '*')) AS politicas_leitura,
  (SELECT count(*) FROM pg_policy p WHERE p.polrelid = relation AND p.polcmd IN ('a', 'w', 'd', '*')) AS politicas_escrita
FROM destino
LEFT JOIN pg_class c ON c.oid = destino.relation
LEFT JOIN pg_roles r ON r.rolname = current_user;

ROLLBACK;
