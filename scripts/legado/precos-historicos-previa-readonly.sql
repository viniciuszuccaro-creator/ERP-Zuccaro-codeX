-- Isolated HML restore only. Supply manifest_rows as a private JSON array.
-- Map the original fields to codigo_tabela, codigo_material, sequencia and
-- unidade_sigla. Include the mapped group_id, empresa_id, produto_id and
-- unidade_id. Keep the four source components as JSON strings.
-- Project TIPOALTERACAO, CONTEUDOANTERIOR and CONTEUDOATUAL as
-- tipo_alteracao, conteudo_anterior and conteudo_atual without coercion.
-- Only aggregate counts are returned, including when projected text is invalid.
\set ON_ERROR_STOP on
BEGIN READ ONLY;

WITH origem AS (
  SELECT raw, row.*
  FROM jsonb_array_elements(:'manifest_rows'::jsonb) AS source(raw)
  CROSS JOIN LATERAL jsonb_to_record(raw) AS row(
    group_id uuid, empresa_id uuid, produto_id uuid, unidade_id uuid,
    codigo_tabela text, codigo_material text, sequencia text, unidade_sigla text
  )
), chaves AS (
  SELECT *,
    count(*) OVER (PARTITION BY group_id, empresa_id, codigo_tabela, codigo_material, sequencia) AS ocorrencias,
    jsonb_typeof(raw->'codigo_tabela') = 'string'
      AND jsonb_typeof(raw->'codigo_material') = 'string'
      AND jsonb_typeof(raw->'sequencia') = 'string'
      AND jsonb_typeof(raw->'unidade_sigla') = 'string'
      AND btrim(codigo_tabela) <> '' AND btrim(codigo_material) <> ''
      AND btrim(sequencia) <> '' AND btrim(unidade_sigla) <> '' AS chave_valida
  FROM origem
), conciliacao AS (
  SELECT c.group_id, c.empresa_id, c.codigo_tabela, c.codigo_material, c.sequencia,
    COALESCE(jsonb_typeof(c.raw->'tipo_alteracao') = 'string'
      AND btrim(c.raw->>'tipo_alteracao') <> '', false) AS modalidade_valida,
    COALESCE(jsonb_typeof(c.raw->'conteudo_anterior') = 'string', false) AS anterior_valido,
    COALESCE(jsonb_typeof(c.raw->'conteudo_atual') = 'string', false) AS atual_valido,
    CASE
      WHEN c.chave_valida IS NOT TRUE THEN 'chave_invalida'
      WHEN c.ocorrencias <> 1 THEN 'chave_repetida'
      WHEN empresa.id IS NULL OR matches.total = 0 OR unidade.id IS NULL THEN 'ausente'
      WHEN matches.total > 1 THEN 'ambiguo'
      WHEN produto.id IS NULL OR produto.codigo IS DISTINCT FROM c.codigo_material
        OR produto.unidade_medida_id IS DISTINCT FROM unidade.id
        OR unidade.sigla IS DISTINCT FROM c.unidade_sigla THEN 'conflito'
      ELSE 'vinculo_unico'
    END AS estado
  FROM chaves c
  LEFT JOIN empresas empresa ON empresa.id = c.empresa_id AND empresa.group_id = c.group_id
  LEFT JOIN produtos produto ON produto.id = c.produto_id AND produto.group_id = c.group_id
    AND produto.ativo AND (produto.empresa_id IS NULL OR produto.empresa_id = c.empresa_id)
  LEFT JOIN unidades_medida unidade ON unidade.id = c.unidade_id AND unidade.group_id = c.group_id
    AND unidade.ativo AND (unidade.empresa_id IS NULL OR unidade.empresa_id = c.empresa_id)
  CROSS JOIN LATERAL (
    SELECT count(*) AS total
    FROM produtos candidato
    WHERE candidato.group_id = c.group_id AND candidato.codigo = c.codigo_material
      AND candidato.ativo AND (candidato.empresa_id IS NULL OR candidato.empresa_id = c.empresa_id)
  ) matches
)
SELECT dense_rank() OVER (ORDER BY group_id, empresa_id) AS empresa_ordem,
  count(*) AS esperados,
  count(DISTINCT (codigo_tabela, codigo_material, sequencia)) AS chaves_distintas,
  count(*) FILTER (WHERE estado = 'vinculo_unico') AS vinculados,
  count(*) FILTER (WHERE estado = 'ausente') AS ausentes,
  count(*) FILTER (WHERE estado = 'ambiguo') AS ambiguos,
  count(*) FILTER (WHERE estado = 'conflito') AS conflitos,
  count(*) FILTER (WHERE estado = 'chave_invalida') AS chaves_invalidas,
  count(*) FILTER (WHERE estado = 'chave_repetida') AS linhas_com_chave_repetida,
  count(*) FILTER (WHERE NOT modalidade_valida) AS modalidades_invalidas,
  count(*) FILTER (WHERE NOT anterior_valido) AS conteudos_anteriores_invalidos,
  count(*) FILTER (WHERE NOT atual_valido) AS conteudos_atuais_invalidos,
  count(*) FILTER (WHERE estado = 'vinculo_unico' AND modalidade_valida
    AND anterior_valido AND atual_valido) AS aptos_para_ensaio
FROM conciliacao
GROUP BY group_id, empresa_id
ORDER BY empresa_ordem;

ROLLBACK;
