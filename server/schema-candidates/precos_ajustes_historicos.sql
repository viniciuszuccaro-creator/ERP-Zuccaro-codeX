-- Set search_path to the intended application schema before applying this candidate.
-- Verify every referenced table resolves in that schema before creating anything.
-- Apply with psql --single-transaction and ON_ERROR_STOP=1. Record the index names in the receipt.
SET LOCAL lock_timeout = '5s';
DO $$
DECLARE
  target_schema name := current_schema();
  relation_name text;
BEGIN
  FOREACH relation_name IN ARRAY ARRAY['empresas', 'produtos', 'unidades_medida'] LOOP
    IF to_regclass(format('%I.%I', target_schema, relation_name)) IS NULL
      OR to_regclass(relation_name) IS DISTINCT FROM to_regclass(format('%I.%I', target_schema, relation_name)) THEN
      RAISE EXCEPTION 'HISTORICO_PRECO_SCHEMA_INCONSISTENTE';
    END IF;
  END LOOP;
END
$$;

-- Historical event identity is independent from the operational price tables.
CREATE UNIQUE INDEX uq_produtos_id_group_scope
  ON produtos(id, group_id);
CREATE UNIQUE INDEX uq_unidades_medida_id_group_scope
  ON unidades_medida(id, group_id);

CREATE TABLE ajustes_historicos_preco (
  group_id UUID NOT NULL,
  empresa_id UUID NOT NULL,
  origem TEXT NOT NULL CHECK (btrim(origem) <> ''),
  chave_legada TEXT NOT NULL CHECK (btrim(chave_legada) <> ''),
  produto_id UUID NOT NULL,
  unidade_medida_id UUID NOT NULL,
  tipo_alteracao TEXT,
  conteudo_anterior TEXT,
  conteudo_atual TEXT,
  PRIMARY KEY (group_id, empresa_id, origem, chave_legada),
  FOREIGN KEY (empresa_id, group_id) REFERENCES empresas(id, group_id),
  FOREIGN KEY (produto_id, group_id) REFERENCES produtos(id, group_id),
  FOREIGN KEY (unidade_medida_id, group_id) REFERENCES unidades_medida(id, group_id)
);

ALTER TABLE ajustes_historicos_preco ENABLE ROW LEVEL SECURITY;
ALTER TABLE ajustes_historicos_preco FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE ajustes_historicos_preco FROM PUBLIC;

CREATE POLICY ajustes_historicos_preco_leitura ON ajustes_historicos_preco FOR SELECT
  USING (
    group_id = NULLIF(current_setting('app.group_id', true), '')::uuid
    AND empresa_id = NULLIF(current_setting('app.empresa_id', true), '')::uuid
  );
