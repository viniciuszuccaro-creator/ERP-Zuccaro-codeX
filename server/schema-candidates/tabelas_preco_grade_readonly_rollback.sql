-- Reverse only the exact grants and policies introduced by the approved delta.
BEGIN;
DROP POLICY tabelas_preco_grade_select ON :"schema".tabelas_preco;
DROP POLICY tabelas_preco_empresas_grade_select ON :"schema".tabela_preco_empresas;
REVOKE SELECT ON :"schema".tabelas_preco, :"schema".tabela_preco_empresas FROM :"runtime_role";
COMMIT;
