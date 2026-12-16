import { Router } from 'express';
import { requireTenantScope } from '../middleware/requestContext.js';
import type { TabelaPrecoService } from '../services/tabelaPrecoService.js';
import { AppError } from './errors.js';

export function createPrecosHistoricosCandidate(service: TabelaPrecoService) {
  const router = Router();
  router.get('/api/v1/tabelas-preco/historico', requireTenantScope, async (req, res, next) => {
    try {
      if (Object.keys(req.query).some((key) =>
        !['limit', 'offset'].includes(key) || typeof req.query[key] !== 'string')) {
        throw new AppError(422, 'VALIDATION_ERROR', 'Unexpected history query field');
      }
      res.setHeader('Cache-Control', 'no-store, private');
      res.json(await service.listHistorico({
        requestId: req.requestId,
        groupId: req.groupId as string,
        empresaId: req.empresaId,
        actorId: req.actorId,
        actorEmail: req.actorEmail,
        scopeType: req.scopeType,
      }, {
        limit: req.query.limit === undefined ? undefined : Number(req.query.limit),
        offset: req.query.offset === undefined ? undefined : Number(req.query.offset),
      }));
    } catch (error) {
      next(error);
    }
  });
  return router;
}
