-- Historical event identity is independent from the operational price tables.
CREATE UNIQUE INDEX IF NOT EXISTS uq_unidades_medida_id_group_scope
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
