-- Candidate for the grid only. Use pinned schema and runtime role in a clone first.
-- Preconditions: neither table has SELECT for the role, both force RLS, and
-- there is no SELECT/ALL policy. Deployment and rollback are separate decisions.
BEGIN;

GRANT SELECT ON :"schema".tabelas_preco, :"schema".tabela_preco_empresas TO :"runtime_role";

CREATE POLICY tabelas_preco_empresas_grade_select
 ON :"schema".tabela_preco_empresas FOR SELECT TO :"runtime_role"
 USING (
   group_id = NULLIF(current_setting('app.group_id', true), '')::uuid
   AND empresa_id = NULLIF(current_setting('app.empresa_id', true), '')::uuid
   AND ativo
 );

CREATE POLICY tabelas_preco_grade_select
 ON :"schema".tabelas_preco FOR SELECT TO :"runtime_role"
 USING (
   group_id = NULLIF(current_setting('app.group_id', true), '')::uuid
   AND ativo
   AND EXISTS (
     SELECT 1
     FROM :"schema".tabela_preco_empresas AS vinculo
     WHERE vinculo.group_id = tabelas_preco.group_id
       AND vinculo.tabela_preco_id = tabelas_preco.id
       AND vinculo.empresa_id = NULLIF(current_setting('app.empresa_id', true), '')::uuid
       AND vinculo.ativo
   )
 );

COMMIT;
