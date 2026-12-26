-- Apply only after contas_receber_pedido.sql in the same isolated schema.
DO $$
BEGIN
  IF current_schema() IS NULL OR current_schema() IN ('public','pg_catalog','information_schema')
      OR current_schemas(true) <> ARRAY[current_schema(), 'pg_catalog'::name] THEN
    RAISE EXCEPTION 'ESTORNO_SCHEMA_ISOLADO_OBRIGATORIO';
  END IF;
END $$;

CREATE TABLE contas_receber_estornos (
  pedido_id uuid,
  group_id uuid,
  empresa_id uuid,
  parcela integer,
  evento text,
  actor_id uuid NOT NULL,
  motivo text NOT NULL CHECK (motivo=btrim(motivo) AND length(motivo) BETWEEN 3 AND 500
    AND motivo !~ '[[:cntrl:]]'),
  criado_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (pedido_id,group_id,empresa_id,parcela,evento),
  FOREIGN KEY (pedido_id,group_id,empresa_id,parcela,evento) REFERENCES contas_receber_recebimentos
);
ALTER TABLE contas_receber_estornos ENABLE ROW LEVEL SECURITY;
ALTER TABLE contas_receber_estornos FORCE ROW LEVEL SECURITY;
CREATE POLICY estornos_leitura ON contas_receber_estornos FOR SELECT
  USING (group_id=NULLIF(current_setting('app.group_id',true),'')::uuid
    AND empresa_id=NULLIF(current_setting('app.empresa_id',true),'')::uuid);
CREATE POLICY estornos_registro ON contas_receber_estornos FOR INSERT
  WITH CHECK (group_id=NULLIF(current_setting('app.group_id',true),'')::uuid
    AND empresa_id=NULLIF(current_setting('app.empresa_id',true),'')::uuid);
