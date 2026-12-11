-- Before use, verify the application receipt proves both indexes were created
-- by this DDL. Keep the route disabled and revoke SELECT separately.
-- Set search_path to the recorded application schema.
-- Run with psql --single-transaction and ON_ERROR_STOP=1.
SET LOCAL lock_timeout = '5s';
SET LOCAL row_security = off;

DO $$
BEGIN
  EXECUTE format('LOCK TABLE %I.ajustes_historicos_preco IN ACCESS EXCLUSIVE MODE', current_schema());
  IF EXISTS (SELECT FROM ajustes_historicos_preco) THEN
    RAISE EXCEPTION 'HISTORICO_PRECO_RETORNO_TABELA_COM_DADOS';
  END IF;
END
$$;

DROP TABLE ajustes_historicos_preco RESTRICT;
DROP INDEX uq_produtos_id_group_scope, uq_unidades_medida_id_group_scope RESTRICT;
