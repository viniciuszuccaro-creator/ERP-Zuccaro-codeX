import { z } from 'zod';
import { AppError } from '../api/errors.js';
import { PostgresAuditRepository } from '../audit/auditRepository.js';
import type { RequestContext } from '../audit/types.js';
import type { DbClient } from '../db/client.js';
import type { RbacGuard } from '../db/rbacGuard.js';

const commandSchema = z.object({
  sourceId: z.string().uuid(),
  destinationId: z.string().uuid(),
  expectedVersion: z.string().regex(/^-?\d{1,18}(?:\.\d{1,6})?$/),
  reason: z.string().trim().min(1).max(500),
}).strict();

export async function provisionCompanyMembership(
  db: DbClient,
  rbac: RbacGuard,
  ctx: RequestContext,
  verifiedSession: boolean,
  input: unknown,
) {
  if (!verifiedSession || !ctx.actorId) {
    throw new AppError(401, 'AUTH_REQUIRED', 'Verified session required');
  }
  if (ctx.scopeType !== 'grupo' || !ctx.groupId || ctx.empresaId) {
    throw new AppError(403, 'GROUP_SCOPE_REQUIRED', 'Group scope required');
  }
  const command = commandSchema.safeParse(input);
  if (!command.success) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Invalid membership provisioning request');
  }
  const { sourceId, destinationId, expectedVersion, reason } = command.data;
  const section = ['Controle de Acesso'] as const;

  return db.withTransaction(async executor => {
    const assertProvisioningAllowed = async () => {
      await rbac.assertAllowed(ctx, 'Sistema', section, 'visualizar', { allowGlobalWildcard: false, executor });
      await rbac.assertAllowed(ctx, 'Sistema', section, 'criar', { allowGlobalWildcard: false, executor });
    };
    await assertProvisioningAllowed();

    const { rows: [source] } = await executor.query<{ version: string }>(
      `SELECT extract(epoch FROM p.updated_at)::text AS version
       FROM profiles p
       JOIN empresas source_company ON source_company.id = p.empresa_id
         AND source_company.group_id = p.group_id AND source_company.status = 'Ativa'
       JOIN empresas destination ON destination.id = $3 AND destination.group_id = p.group_id
         AND destination.status = 'Ativa' AND destination.id <> source_company.id
       WHERE p.id = $1 AND p.group_id = $2 AND p.ativo AND p.role = 'user'
         AND p.auth_user_id IS NOT NULL
         AND NOT EXISTS (
           SELECT 1 FROM profiles g
           WHERE g.auth_user_id = p.auth_user_id AND g.group_id = p.group_id AND g.empresa_id IS NULL
         )
       FOR UPDATE OF p
       FOR SHARE OF source_company, destination`,
      [sourceId, ctx.groupId, destinationId],
    );
    if (!source) {
      throw new AppError(404, 'MEMBERSHIP_NOT_ELIGIBLE', 'Eligible membership and destination required');
    }
    if (source.version !== expectedVersion) {
      throw new AppError(409, 'MEMBERSHIP_VERSION_CONFLICT', 'Membership changed since it was read');
    }

    // The scoped unique index alone cannot enforce ownership of the canonical email.
    const { rows: [schema] } = await executor.query<{ ready: boolean }>(
      `SELECT EXISTS (
         SELECT 1 FROM pg_catalog.pg_constraint
         WHERE conrelid = 'profiles'::regclass
           AND confrelid = to_regclass('profile_identities')
           AND conname = 'profiles_identity_email_fk'
           AND contype = 'f' AND convalidated
       ) AS ready`,
    );
    if (schema?.ready !== true) {
      throw new AppError(503, 'MEMBERSHIP_SCHEMA_NOT_READY', 'Membership schema is not ready');
    }

    const { rows: [created] } = await executor.query<{ id: string }>(
      `INSERT INTO profiles (auth_user_id, email, full_name, role, ativo, group_id, empresa_id, permissoes)
       SELECT auth_user_id, email, full_name, 'user', true, group_id, $2, '{}'::jsonb
       FROM profiles WHERE id = $1
       ON CONFLICT (auth_user_id, group_id, empresa_id) WHERE auth_user_id IS NOT NULL DO NOTHING
       RETURNING id`,
      [sourceId, destinationId],
    );
    if (!created) {
      throw new AppError(409, 'MEMBERSHIP_ALREADY_EXISTS', 'Destination already has a membership');
    }

    await new PostgresAuditRepository(db).append({
      ...ctx,
      empresaId: destinationId,
      entity: 'VinculoAcesso',
      entityId: created.id,
      action: 'create',
      afterData: { source_profile_id: sourceId, reason },
    }, executor);
    await assertProvisioningAllowed();
    return created;
  });
}
