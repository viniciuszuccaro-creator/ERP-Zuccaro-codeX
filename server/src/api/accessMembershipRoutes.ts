import type { Express } from 'express';
import { z } from 'zod';
import type { DbClient } from '../db/client.js';
import { permissionTreeAllows, type PermissionTree, type RbacGuard } from '../db/rbacGuard.js';
import { requireTenantScope } from '../middleware/requestContext.js';
import { AppError } from './errors.js';

const querySchema = z.object({
  after: z.string().uuid().optional(),
  limit: z.string().regex(/^\d{1,3}$/).transform(Number).pipe(z.number().int().min(1).max(100)).optional(),
});

const accessSection = ['Controle de Acesso'] as const;

const membershipScope = `group_id = $1
  AND ($2::uuid IS NULL OR empresa_id IS NULL OR empresa_id = $2)`;

export function mountAccessMembershipRoutes(app: Express, db: DbClient, rbac: RbacGuard) {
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
        const { rows } = await executor.query<{ id: string; ativo: boolean; permissoes: PermissionTree | null }>(
          `SELECT id, group_id, empresa_id, full_name, role, ativo, permissoes
           FROM profiles
           WHERE ${membershipScope}
             AND ($3::uuid IS NULL OR id > $3)
           ORDER BY id
           LIMIT $4`,
          [groupId, empresaId, pagination.data.after ?? null, limit + 1],
        );

        const summary = pagination.data.after ? undefined : (await executor.query<{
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
        const data = rows.slice(0, limit).map(({ permissoes, ...membership }) => ({
          ...membership,
          temPermissaoEditarAcessos: membership.ativo === true && permissoes !== null
            && permissionTreeAllows(permissoes, 'Sistema', accessSection, 'editar'),
        }));
        return {
          data,
          meta: {
            nextCursor: rows.length > limit ? data[limit - 1].id : null,
            ...(summary && { summary }),
          },
        };
      }, { readOnlySnapshot: true });
      res.json(page);
    } catch (error) {
      next(error);
    }
  });
}
