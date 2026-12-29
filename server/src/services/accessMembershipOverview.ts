import type { TenantScope } from '../audit/types.js';
import type { DbQueryExecutor } from '../db/client.js';

export const readAccessPermission = 'Sistema.Controle de Acesso.visualizar';

export const membershipScope = `group_id = $1
  AND ($2::uuid IS NULL OR empresa_id IS NULL OR empresa_id = $2)`;

export async function readAccessMembershipOverview(executor: DbQueryExecutor, { groupId, empresaId = null }: TenantScope) {
  const summary = (await executor.query<{
    ativos: number;
    inativos: number;
    administradoresAtivos: number;
  }>(
    `SELECT count(*) FILTER (WHERE ativo IS TRUE)::int AS ativos,
            count(*) FILTER (WHERE ativo IS FALSE)::int AS inativos,
            count(*) FILTER (WHERE ativo IS TRUE AND role = 'admin')::int AS "administradoresAtivos"
     FROM profiles
     WHERE ${membershipScope}`,
    [groupId, empresaId],
  )).rows[0];
  const activity = (await executor.query<{
    inativacoes: number;
    reativacoes: number;
    concessoesLeitura: number;
    revogacoesLeitura: number;
  }>(
    `SELECT count(*) FILTER (WHERE action = 'inactivate')::int AS inativacoes,
            count(*) FILTER (WHERE action = 'restore')::int AS reativacoes,
            count(*) FILTER (WHERE action = 'link' AND after_data->>'permission' = $3
              AND after_data->'granted' = 'true'::jsonb)::int AS "concessoesLeitura",
            count(*) FILTER (WHERE action = 'update' AND after_data->>'permission' = $3
              AND after_data->'granted' = 'false'::jsonb)::int AS "revogacoesLeitura"
     FROM audit_logs
     WHERE entity = 'VinculoAcesso' AND group_id = $1
       AND ($2::uuid IS NULL OR empresa_id = $2)
       AND action IN ('inactivate', 'restore', 'link', 'update')
       AND created_at >= now() - interval '720 hours'
       AND created_at <= now()`,
    [groupId, empresaId, readAccessPermission],
  )).rows[0];
  return { summary, activity: { ...activity, days: 30 } };
}
