import { provisionCompanyMembership } from '../services/accessMembershipProvisioning.js';
import { membershipScope, readAccessMembershipOverview, readAccessPermission } from '../services/accessMembershipOverview.js';
import type { Express } from 'express';
import { z } from 'zod';
import type { DbClient } from '../db/client.js';
import { permissionTreeAllows, type PermissionTree, type RbacGuard } from '../db/rbacGuard.js';
import { requireTenantScope } from '../middleware/requestContext.js';
import { PostgresAuditRepository } from '../audit/auditRepository.js';
import { AppError } from './errors.js';

const querySchema = z.object({
  after: z.string().uuid().optional(),
  limit: z.string().regex(/^\d{1,3}$/).transform(Number).pipe(z.number().int().min(1).max(100)).optional(),
});

const membershipChangeSchema = z.object({
  reason: z.string().trim().min(1).max(500),
  expectedVersion: z.string().regex(/^-?\d{1,18}(?:\.\d{1,6})?$/),
}).strict();

const grantablePermissionTree = z.object({
  Sistema: z.object({ 'Controle de Acesso': z.array(z.string()).optional() }).passthrough().optional(),
}).passthrough();

const accessSection = ['Controle de Acesso'] as const;

function isProtectedMembership(role: string, permissions: PermissionTree | null) {
  return role !== 'user' ||
    (['criar', 'editar', 'inativar', 'bloquear', 'revogar', 'restaurar'] as const)
      .some(action => permissionTreeAllows(permissions ?? {}, 'Sistema', accessSection, action));
}

export function mountAccessMembershipRoutes(app: Express, db: DbClient, rbac: RbacGuard, provisioningEnabled = false) {
  if (provisioningEnabled) {
    app.post('/api/v1/gestao-acessos/vinculos', requireTenantScope, async (req, res, next) => {
      res.setHeader('Cache-Control', 'no-store, private');
      try {
        const membership = await provisionCompanyMembership(db, rbac, {
          requestId: req.requestId,
          groupId: req.groupId as string,
          empresaId: req.empresaId,
          scopeType: req.scopeType,
          actorId: req.actorId,
        }, req.authVerified === true, req.body);
        res.status(201).json({ data: membership });
      } catch (error) {
        next(error instanceof AppError ? error
          : new AppError(503, 'MEMBERSHIP_PROVISIONING_UNAVAILABLE', 'Membership provisioning unavailable'));
      }
    });
  }

  app.get('/api/v1/gestao-acessos/vinculos', requireTenantScope, async (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, private');
    try {
      if (req.authVerified !== true || !req.actorId) {
        throw new AppError(401, 'AUTH_REQUIRED', 'Verified session required');
      }

      const pagination = querySchema.safeParse(req.query);
      if (!pagination.success) {
        throw new AppError(422, 'VALIDATION_ERROR', 'Invalid membership pagination');
      }

      const groupId = req.groupId as string;
      const empresaId = req.empresaId ?? null;
      const page = await db.withTransaction(async (executor) => {
        await rbac.assertAllowed({
          requestId: req.requestId,
          groupId,
          empresaId,
          actorId: req.actorId,
          scopeType: req.scopeType,
        }, 'Sistema', accessSection, 'visualizar', { executor });

        const limit = pagination.data.limit ?? 50;
        const { rows } = await executor.query<{ id: string; empresa_id: string | null; role: string; ativo: boolean; permissoes: PermissionTree | null; version: string; reativacao_comprovada: boolean | null; concessao_comprovada: boolean | null }>(
          `SELECT id, group_id, empresa_id, full_name, role, ativo, permissoes,
                  extract(epoch FROM p.updated_at)::text AS version,
                  CASE WHEN ativo IS FALSE AND empresa_id = $2 THEN (
                    SELECT a.action = 'inactivate'
                      AND a.after_data->>'version' = extract(epoch FROM p.updated_at)::text
                    FROM audit_logs a
                    WHERE a.entity = 'VinculoAcesso' AND a.entity_id = p.id::text
                      AND a.group_id = p.group_id AND a.empresa_id = p.empresa_id
                    ORDER BY a.created_at DESC, a.id DESC
                    LIMIT 1
                  ) ELSE false END AS reativacao_comprovada,
                  CASE WHEN ativo IS TRUE AND empresa_id = $2 THEN (
                    SELECT a.action = 'link'
                      AND a.after_data->>'version' = extract(epoch FROM p.updated_at)::text
                    FROM audit_logs a
                    WHERE a.entity = 'VinculoAcesso' AND a.entity_id = p.id::text
                      AND a.group_id = p.group_id AND a.empresa_id = p.empresa_id
                      AND a.after_data->>'permission' = $5
                    ORDER BY a.created_at DESC, a.id DESC
                    LIMIT 1
                  ) ELSE false END AS concessao_comprovada
           FROM profiles p
           WHERE ${membershipScope}
             AND ($3::uuid IS NULL OR id > $3)
           ORDER BY id
           LIMIT $4`,
          [groupId, empresaId, pagination.data.after ?? null, limit + 1, readAccessPermission],
        );

        const overview = pagination.data.after ? {} : await readAccessMembershipOverview(executor, { groupId, empresaId });
        const data = rows.slice(0, limit).map(({ permissoes, reativacao_comprovada, concessao_comprovada, ...membership }) => {
          const elegivel = Boolean(empresaId && membership.empresa_id === empresaId &&
            membership.id !== req.actorId && !isProtectedMembership(membership.role, permissoes));
          const podeAlterarLeitura = elegivel && membership.ativo === true
            && grantablePermissionTree.safeParse(permissoes ?? {}).success;
          const temLeitura = permissionTreeAllows(permissoes ?? {}, 'Sistema', accessSection, 'visualizar');
          return {
            ...membership,
            elegivelParaConcederLeitura: podeAlterarLeitura && !temLeitura,
            elegivelParaRevogarLeitura: podeAlterarLeitura && temLeitura && concessao_comprovada === true,
            elegivelParaInativacao: elegivel && membership.ativo === true,
            elegivelParaReativacao: elegivel && membership.ativo === false && reativacao_comprovada === true,
            temPermissaoEditarAcessos: membership.ativo === true && permissoes !== null
              && permissionTreeAllows(permissoes, 'Sistema', accessSection, 'editar'),
          };
        });
        return {
          data,
          meta: {
            nextCursor: rows.length > limit ? data[limit - 1].id : null,
            ...overview,
          },
        };
      }, { readOnlySnapshot: true });
      res.json(page);
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/v1/gestao-acessos/vinculos/:id/historico', requireTenantScope, async (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, private');
    try {
      if (req.authVerified !== true || !req.actorId) {
        throw new AppError(401, 'AUTH_REQUIRED', 'Verified session required');
      }
      const id = z.string().uuid().safeParse(req.params.id);
      if (!id.success) throw new AppError(422, 'VALIDATION_ERROR', 'Invalid membership identifier');

      const groupId = req.groupId as string;
      const empresaId = req.empresaId ?? null;
      const limit = 50;
      const history = await db.withTransaction(async executor => {
        await rbac.assertAllowed({
          requestId: req.requestId, groupId, empresaId, actorId: req.actorId, scopeType: req.scopeType,
        }, 'Sistema', accessSection, 'visualizar', { executor });
        const { rows } = await executor.query(
          `SELECT id, actor_id, group_id, empresa_id, action, created_at, after_data->>'reason' AS reason
           FROM audit_logs
           WHERE entity = 'VinculoAcesso' AND entity_id = $1
             AND group_id = $2
             AND ($3::uuid IS NULL OR empresa_id = $3)
           ORDER BY created_at DESC, id DESC
           LIMIT $4`,
          [id.data.toLowerCase(), groupId, empresaId, limit + 1],
        );
        return { data: rows.slice(0, limit), meta: { membershipId: id.data.toLowerCase(), hasMore: rows.length > limit } };
      }, { readOnlySnapshot: true });
      res.json(history);
    } catch (error) {
      next(error);
    }
  });

  const audit = new PostgresAuditRepository(db);
  for (const [route, active, permission, action] of [
    ['inativacao', false, 'inativar', 'inactivate'],
    ['reativacao', true, 'restaurar', 'restore'],
  ] as const) {
    app.post(`/api/v1/gestao-acessos/vinculos/:id/${route}`, requireTenantScope, async (req, res, next) => {
      res.setHeader('Cache-Control', 'no-store, private');
      try {
        const { actorId, empresaId } = req;
        if (req.authVerified !== true || !actorId) {
          throw new AppError(401, 'AUTH_REQUIRED', 'Verified session required');
        }
        if (!empresaId || req.scopeType !== 'empresa') {
          throw new AppError(403, 'COMPANY_SCOPE_REQUIRED', 'Company scope required');
        }
        const id = z.string().uuid().safeParse(req.params.id);
        const command = membershipChangeSchema.safeParse(req.body);
        if (!id.success || !command.success) {
          throw new AppError(422, 'VALIDATION_ERROR', 'Invalid membership status change request');
        }

        const ctx = { requestId: req.requestId, groupId: req.groupId as string,
          empresaId, actorId, scopeType: req.scopeType };
        await db.withTransaction(async (executor) => {
          await rbac.assertAllowed(ctx, 'Sistema', accessSection, permission, { executor });
          if (id.data.toLowerCase() === actorId.toLowerCase()) {
            throw new AppError(403, 'MEMBERSHIP_PROTECTED', 'Membership is protected');
          }

          const { rows: [target] } = await executor.query<{
            role: string; ativo: boolean; permissoes: PermissionTree | null; version: string;
          }>(
            `SELECT role, ativo, permissoes, extract(epoch FROM updated_at)::text AS version FROM profiles
             WHERE id = $1 AND group_id = $2 AND empresa_id = $3
             FOR UPDATE`,
            [id.data, ctx.groupId, empresaId],
          );
          if (!target) throw new AppError(404, 'MEMBERSHIP_NOT_FOUND', 'Membership not found');
          if (isProtectedMembership(target.role, target.permissoes)) {
            throw new AppError(403, 'MEMBERSHIP_PROTECTED', 'Membership is protected');
          }
          if (target.ativo === active) return;
          if (target.version !== command.data.expectedVersion) {
            throw new AppError(409, 'MEMBERSHIP_VERSION_CONFLICT', 'Membership changed since it was read');
          }
          const membershipId = id.data.toLowerCase();
          if (active) {
            const { rows: [lastChange] } = await executor.query<{ action: string; version: string | null }>(
              `SELECT action, after_data->>'version' AS version FROM audit_logs
               WHERE entity = 'VinculoAcesso' AND entity_id = $1 AND group_id = $2 AND empresa_id = $3
               ORDER BY created_at DESC, id DESC
               LIMIT 1`,
              [membershipId, ctx.groupId, empresaId],
            );
            if (lastChange?.action !== 'inactivate' || lastChange.version !== target.version) {
              throw new AppError(409, 'MEMBERSHIP_RESTORE_CONFLICT', 'Matching inactivation record required');
            }
          }

          const { rows: [updated] } = await executor.query<{ version: string }>(
            `UPDATE profiles SET ativo = $4, updated_at = clock_timestamp()
             WHERE id = $1 AND group_id = $2 AND empresa_id = $3
             RETURNING extract(epoch FROM updated_at)::text AS version`,
            [membershipId, ctx.groupId, empresaId, active],
          );
          await audit.append({
            ...ctx,
            entity: 'VinculoAcesso',
            entityId: membershipId,
            action,
            beforeData: { ativo: target.ativo },
            afterData: { ativo: active, reason: command.data.reason, version: updated.version },
          }, executor);
          await rbac.assertAllowed(ctx, 'Sistema', accessSection, permission, { executor });
        });

        res.status(204).end();
      } catch (error) {
        next(error instanceof AppError ? error
          : new AppError(503, 'MEMBERSHIP_STATUS_CHANGE_UNAVAILABLE', 'Membership status change unavailable'));
      }
    });
  }

  for (const [route, grant, authorization] of [
    ['concessao-leitura', true, 'criar'],
    ['revogacao-leitura', false, 'revogar'],
  ] as const) {
    app.post(`/api/v1/gestao-acessos/vinculos/:id/${route}`, requireTenantScope, async (req, res, next) => {
      res.setHeader('Cache-Control', 'no-store, private');
      try {
        const { actorId, empresaId } = req;
        if (req.authVerified !== true || !actorId) {
          throw new AppError(401, 'AUTH_REQUIRED', 'Verified session required');
        }
        if (!empresaId || req.scopeType !== 'empresa') {
          throw new AppError(403, 'COMPANY_SCOPE_REQUIRED', 'Company scope required');
        }
        const id = z.string().uuid().transform(value => value.toLowerCase()).safeParse(req.params.id);
        const command = membershipChangeSchema.safeParse(req.body);
        if (!id.success || !command.success) {
          throw new AppError(422, 'VALIDATION_ERROR', 'Invalid access permission change request');
        }

        const ctx = { requestId: req.requestId, groupId: req.groupId as string, empresaId, actorId, scopeType: req.scopeType };
        await db.withTransaction(async executor => {
          const authorize = async () => {
            await rbac.assertAllowed(ctx, 'Sistema', accessSection, 'visualizar', { executor });
            await rbac.assertAllowed(ctx, 'Sistema', accessSection, authorization, { executor });
          };
          await authorize();
          if (id.data === actorId.toLowerCase()) {
            throw new AppError(403, 'MEMBERSHIP_PROTECTED', 'Membership is protected');
          }

          const { rows: [target] } = await executor.query<{
            role: string; ativo: boolean; permissoes: PermissionTree | null; version: string;
          }>(
            `SELECT role, ativo, permissoes, extract(epoch FROM updated_at)::text AS version FROM profiles
             WHERE id = $1 AND group_id = $2 AND empresa_id = $3
             FOR UPDATE`,
            [id.data, ctx.groupId, empresaId],
          );
          if (!target) throw new AppError(404, 'MEMBERSHIP_NOT_FOUND', 'Membership not found');
          if (target.ativo !== true || isProtectedMembership(target.role, target.permissoes)) {
            throw new AppError(403, 'MEMBERSHIP_PROTECTED', 'Membership is protected');
          }

          const parsedTree = grantablePermissionTree.safeParse(target.permissoes ?? {});
          if (!parsedTree.success) {
            throw new AppError(409, 'MEMBERSHIP_PERMISSION_CONFLICT', 'Unsupported current permission structure');
          }
          const hasRead = permissionTreeAllows(parsedTree.data, 'Sistema', accessSection, 'visualizar');
          if (hasRead === grant) return;
          if (target.version !== command.data.expectedVersion) {
            throw new AppError(409, 'MEMBERSHIP_VERSION_CONFLICT', 'Membership changed since it was read');
          }

          const permission = readAccessPermission;
          if (!grant) {
            const { rows: [lastChange] } = await executor.query<{ action: string; version: string | null }>(
              `SELECT action, after_data->>'version' AS version FROM audit_logs
               WHERE entity = 'VinculoAcesso' AND entity_id = $1 AND group_id = $2 AND empresa_id = $3
                 AND after_data->>'permission' = $4
               ORDER BY created_at DESC, id DESC LIMIT 1`,
              [id.data, ctx.groupId, empresaId, permission],
            );
            if (lastChange?.action !== 'link' || lastChange.version !== target.version) {
              throw new AppError(409, 'MEMBERSHIP_GRANT_CONFLICT', 'Matching access grant record required');
            }
          }

          const previousActions = parsedTree.data.Sistema?.['Controle de Acesso'] ?? [];
          const permissionTree = {
            ...parsedTree.data,
            Sistema: { ...parsedTree.data.Sistema, 'Controle de Acesso': grant ? [...previousActions, 'visualizar']
              : previousActions.filter(action => action !== 'visualizar') },
          };
          const { rows: [updated] } = await executor.query<{ version: string }>(
            `UPDATE profiles SET permissoes = $4::jsonb, updated_at = clock_timestamp()
             WHERE id = $1 AND group_id = $2 AND empresa_id = $3
             RETURNING extract(epoch FROM updated_at)::text AS version`,
            [id.data, ctx.groupId, empresaId, JSON.stringify(permissionTree)],
          );
          await audit.append({
            ...ctx, entity: 'VinculoAcesso', entityId: id.data, action: grant ? 'link' : 'update',
            beforeData: { permission, granted: hasRead },
            afterData: { permission, granted: grant, reason: command.data.reason, version: updated.version },
          }, executor);
          await authorize();
        });
        res.status(204).end();
      } catch (error) {
        next(error instanceof AppError ? error
          : new AppError(503, 'MEMBERSHIP_PERMISSION_CHANGE_UNAVAILABLE', 'Membership permission change unavailable'));
      }
    });
  }
}
