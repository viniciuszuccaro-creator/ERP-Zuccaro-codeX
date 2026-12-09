import type { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { AppError } from './errors.js';
import type { RequestContext } from '../audit/types.js';
import { requireTenantScope } from '../middleware/requestContext.js';
import type { FornecedorService } from '../services/fornecedorService.js';

const idSchema = z.string().uuid();
const listSchema = z.object({
  search: z.string().trim().max(100).default(''),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).max(100000).default(0),
});
const reversalSchema = z.object({
  expectedRevision: z.number().int().positive().safe(),
  source: z.string().trim().min(1).max(80),
  batch: z.string().uuid(),
  expectedFingerprint: z.string().regex(/^[a-f0-9]{64}$/),
}).strict();

// Import and operational editing use separate contracts.
export function mountFornecedorRoutes(router: Router, service: FornecedorService | null | undefined,
  context: (req: Request) => RequestContext, readOnly: boolean) {
  const run = (fn: (s: FornecedorService, req: Request, res: Response) => Promise<void>, write = false) =>
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        res.setHeader('Cache-Control', 'no-store');
        if (req.authVerified !== true) throw new AppError(401, 'AUTH_REQUIRED', 'Verified session required');
        if (!service) throw new AppError(503, 'FORNECEDOR_HTTP_DISABLED', 'Supplier HTTP requires explicit activation and database');
        if (write && readOnly) throw new AppError(403, 'FORNECEDOR_HTTP_READ_ONLY', 'Supplier HTTP is read-only');
        await fn(service, req, res);
      } catch (error) { next(error); }
    };
  router.post('/api/v1/fornecedores/importar', requireTenantScope, run(async (s, req, res) => {
    const result = await s.importar(context(req), req.body);
    res.status(result.reutilizado ? 200 : 201).json({ data: result });
  }, true));
  router.get('/api/v1/fornecedores', requireTenantScope, run(async (s, req, res) => {
    const filters = listSchema.safeParse(req.query);
    if (!filters.success) throw new AppError(422, 'VALIDATION_ERROR', 'Invalid supplier filters');
    res.json({ data: await s.list(context(req), filters.data) });
  }));
  router.get('/api/v1/fornecedores/resumo', requireTenantScope, run(async (s, req, res) => {
    res.json({ data: await s.count(context(req)) });
  }));
  router.get('/api/v1/fornecedores/:id', requireTenantScope, run(async (s, req, res) => {
    const id = idSchema.safeParse(req.params.id);
    if (!id.success) throw new AppError(422, 'VALIDATION_ERROR', 'Invalid supplier identity');
    res.json({ data: await s.get(context(req), id.data) });
  }));
  router.patch('/api/v1/fornecedores/:id', requireTenantScope, run(async (s, req, res) => {
    res.json({ data: await s.update(context(req), req.params.id, req.body) });
  }, true));
  router.post('/api/v1/fornecedores/:id/reverter', requireTenantScope, run(async (s, req, res) => {
    const id = idSchema.safeParse(req.params.id), body = reversalSchema.safeParse(req.body);
    if (!id.success || !body.success) throw new AppError(422, 'VALIDATION_ERROR', 'Invalid supplier reversal');
    const p = body.data;
    res.json({ data: await s.softDelete(context(req), id.data, p.expectedRevision, p.source, p.batch, p.expectedFingerprint) });
  }, true));
}
