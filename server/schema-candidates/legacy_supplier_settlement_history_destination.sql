-- Include before window DDL in the same psql session and transaction.
\set ON_ERROR_STOP on
SELECT COALESCE((
  SELECT pg_catalog.current_database() = :'target_db'
    AND d.oid::text = :'target_database_oid'
    AND n.nspname = :'target_schema'
    AND n.oid::text = :'target_schema_oid'
    AND n.nspname NOT IN ('public', 'pg_catalog', 'information_schema')
    AND (pg_catalog.pg_control_system()).system_identifier::text = :'target_cluster_id'
    AND current_user = :'window_operator'
    AND session_user = :'window_operator'
    AND (r.rolcanlogin OR NOT :'supplier_history_require_login'::boolean)
    AND NOT r.rolsuper AND NOT r.rolbypassrls
  FROM pg_catalog.pg_database d
  CROSS JOIN pg_catalog.pg_namespace n
  CROSS JOIN pg_catalog.pg_roles r
  WHERE d.datname = pg_catalog.current_database()
    AND n.nspname = :'target_schema'
    AND r.rolname = :'loader_role'
), false) AS supplier_history_target_verified
\gset
\if :supplier_history_target_verified
\else
DO $$ BEGIN RAISE EXCEPTION 'HISTORY_HML_WINDOW_DESTINATION_REQUIRED'; END $$;
\endif
