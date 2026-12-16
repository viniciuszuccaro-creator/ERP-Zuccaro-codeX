-- Candidate for authorized execution after the historical schema is installed.
-- Supply schema_alvo, papel_api and modo (aplicar or reverter) as psql variables.
-- Reverter is valid for the exact grant recorded by a successful aplicar.
\set ON_ERROR_STOP on
BEGIN;
SELECT set_config('erp_historico.schema_alvo', :'schema_alvo', true) AS schema_configurado,
       set_config('erp_historico.papel_api', :'papel_api', true) AS papel_configurado,
       set_config('erp_historico.modo', :'modo', true) AS modo_configurado
\gset

DO $$
DECLARE
  target_schema text := current_setting('erp_historico.schema_alvo');
  api_role text := current_setting('erp_historico.papel_api');
  operation text := current_setting('erp_historico.modo');
  target_table regclass := to_regclass(format('%I.ajustes_historicos_preco', target_schema));
  target_role oid;
  direct_select boolean;
BEGIN
  IF operation NOT IN ('aplicar', 'reverter') THEN
    RAISE EXCEPTION 'HISTORICO_PRECO_MODO_INVALIDO';
  END IF;
  SELECT oid INTO target_role FROM pg_roles
  WHERE rolname = api_role AND NOT rolsuper AND NOT rolbypassrls;
  IF target_table IS NULL OR target_role IS NULL OR NOT has_schema_privilege(target_role, target_schema, 'USAGE')
    OR NOT EXISTS (SELECT 1 FROM pg_class WHERE oid = target_table AND relrowsecurity AND relforcerowsecurity)
    OR (SELECT count(*) FROM pg_policy WHERE polrelid = target_table) <> 1
    OR NOT EXISTS (SELECT 1 FROM pg_policy WHERE polrelid = target_table
      AND polcmd = 'r' AND polname = 'ajustes_historicos_preco_leitura')
    OR has_any_column_privilege(target_role, target_table, 'INSERT,UPDATE')
    OR has_table_privilege(target_role, target_table, 'DELETE,TRUNCATE,TRIGGER') THEN
    RAISE EXCEPTION 'HISTORICO_PRECO_ACESSO_INCONSISTENTE';
  END IF;

  IF operation = 'aplicar' THEN
    IF has_any_column_privilege(target_role, target_table, 'SELECT') THEN
      RAISE EXCEPTION 'HISTORICO_PRECO_ACESSO_JA_EXISTENTE';
    END IF;
    EXECUTE format('GRANT SELECT ON TABLE %I.ajustes_historicos_preco TO %I', target_schema, api_role);
    IF NOT has_table_privilege(target_role, target_table, 'SELECT')
      OR has_table_privilege(target_role, target_table, 'SELECT WITH GRANT OPTION') THEN
      RAISE EXCEPTION 'HISTORICO_PRECO_ACESSO_INCONSISTENTE';
    END IF;
  ELSE
    SELECT EXISTS (
      SELECT 1 FROM pg_class c CROSS JOIN LATERAL aclexplode(c.relacl) a
      WHERE c.oid = target_table AND a.grantee = target_role
        AND a.privilege_type = 'SELECT' AND NOT a.is_grantable
    ) INTO direct_select;
    IF NOT direct_select THEN
      RAISE EXCEPTION 'HISTORICO_PRECO_GRANT_AUSENTE';
    END IF;
    EXECUTE format('REVOKE SELECT ON TABLE %I.ajustes_historicos_preco FROM %I', target_schema, api_role);
    IF has_any_column_privilege(target_role, target_table, 'SELECT') THEN
      RAISE EXCEPTION 'HISTORICO_PRECO_ACESSO_REMANESCENTE';
    END IF;
  END IF;
END
$$;

COMMIT;
