import type { Router } from 'express';
import { z } from 'zod';
import { AppError } from './errors.js';
import { requireTenantScope } from '../middleware/requestContext.js';
import type { IaContextualService } from '../services/iaContextualService.js';

export const accessReviewPath = '/api/v1/ia/revisao-acessos';

const emptyBody = z.object({}).strict();

export function mountIaContextualRoutes(router: Router, service: IaContextualService, accessReviewOnly = false) {
  const path = accessReviewOnly ? accessReviewPath : '/api/v1/ia/invocations';
  router.post(path, (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  }, requireTenantScope, async (req, res, next) => {
    const cancelled = new AbortController();
    const onClose = () => { if (!res.writableEnded) cancelled.abort(); };
    res.once('close', onClose);
    try {
      if (req.authVerified !== true || !req.groupId || !req.actorId) {
        throw new AppError(401, 'AUTH_REQUIRED', 'Verified Bearer session required');
      }
      if (accessReviewOnly && !emptyBody.safeParse(req.body ?? {}).success) {
        throw new AppError(422, 'IA_INPUT_INVALID', 'Access review does not accept request data');
      }

      const input = accessReviewOnly
        ? { purpose: 'acessos_revisao', group_id: req.groupId, empresa_id: req.empresaId ?? null }
        : req.body;
      const data = await service.invoke({ requestId: req.requestId, groupId: req.groupId,
        empresaId: req.empresaId, actorId: req.actorId, scopeType: req.scopeType,
      }, input, cancelled.signal);
      res.json({ data });
    } catch (error) { next(error); }
    finally { res.off('close', onClose); }
  });
}
