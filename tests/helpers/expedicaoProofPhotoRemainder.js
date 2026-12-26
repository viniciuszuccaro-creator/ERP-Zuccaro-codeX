import assert from 'node:assert/strict';

const hunks = {
  "server/src/app.ts": [
    "  const expedicaoService = new ExpedicaoService(useMemory ? new InMemoryExpedicaoRepository() : new PostgresExpedicaoRepository(db), auditRepo, tenantGuard, rbacGuard, options.expedicaoPedidoPort, options.expedicaoEstoquePort, options.expedicaoPedidoReader ?? pedidoRepo, options.storagePort, options.malwareScanPort);\n",
    "  const expedicaoService = new ExpedicaoService(useMemory ? new InMemoryExpedicaoRepository() : new PostgresExpedicaoRepository(db), auditRepo, tenantGuard, rbacGuard, options.expedicaoPedidoPort, options.expedicaoEstoquePort, options.expedicaoPedidoReader ?? pedidoRepo);\n"
  ],
  "server/src/api/router.ts": [
    "  router.post(`${entregas}/:id/comprovante/foto/upload`, requireTenantScope, async (req, res, next) => {\n    try {\n      res.set('Cache-Control', 'no-store');\n      res.json({ data: await service.prepareProofPhotoUpload(ctxFromReq(req), req.params.id, req.body) });\n    } catch (error) { next(error); }\n  });\n  router.post(`${entregas}/:id/comprovante/foto/confirmar`, requireTenantScope, async (req, res, next) => {\n    try {\n      res.set('Cache-Control', 'no-store');\n      res.json({ data: await service.confirmProofPhotoUpload(ctxFromReq(req), req.params.id, req.body) });\n    } catch (error) { next(error); }\n  });\n",
    ""
  ]
};

export function expedicaoProofPhotoRemainder(file, source) {
  const edit = hunks[file];
  if (!edit) return source;
  const marker = file === 'server/src/app.ts'
    ? 'options.expedicaoPedidoReader ?? pedidoRepo, options.storagePort'
    : '/comprovante/foto/';
  if (!source.includes(marker)) return source;
  const eol = source.includes('\r\n') ? '\r\n' : '\n';
  const [after, before] = edit.map(value => value.replaceAll('\n', eol));
  assert.equal(source.split(after).length, 2, `${file}: exact delivery proof photo wiring`);
  return source.replace(after, () => before);
}
