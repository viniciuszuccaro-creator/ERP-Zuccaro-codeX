import assert from 'node:assert/strict';

const hunks = {
  "src/api/httpApiClient.js": ["    prepararFoto(id, payload, { signal } = /** @type {{signal?: AbortSignal}} */ ({})) {\n      return request(`/api/v1/entregas/${encodeURIComponent(id)}/comprovante/foto/upload`, { method: 'POST', body: payload, signal });\n    },\n    confirmarFoto(id, payload, { signal } = /** @type {{signal?: AbortSignal}} */ ({})) {\n      return request(`/api/v1/entregas/${encodeURIComponent(id)}/comprovante/foto/confirmar`, { method: 'POST', body: payload, signal });\n    },\n    reabrirFoto(id) {\n      return request(`/api/v1/entregas/${encodeURIComponent(id)}/comprovante/foto`);\n    },\n", ""],
  "server/src/app.ts": [
    "  const expedicaoService = new ExpedicaoService(useMemory ? new InMemoryExpedicaoRepository() : new PostgresExpedicaoRepository(db), auditRepo, tenantGuard, rbacGuard, options.expedicaoPedidoPort, options.expedicaoEstoquePort, options.expedicaoPedidoReader ?? pedidoRepo, options.storagePort, options.malwareScanPort);\n",
    "  const expedicaoService = new ExpedicaoService(useMemory ? new InMemoryExpedicaoRepository() : new PostgresExpedicaoRepository(db), auditRepo, tenantGuard, rbacGuard, options.expedicaoPedidoPort, options.expedicaoEstoquePort, options.expedicaoPedidoReader ?? pedidoRepo);\n"
  ],
  "server/src/api/router.ts": [
    "  router.post(`${entregas}/:id/comprovante/foto/upload`, requireTenantScope, async (req, res, next) => {\n    try {\n      res.set('Cache-Control', 'no-store');\n      res.json({ data: await service.prepareProofPhotoUpload(ctxFromReq(req), req.params.id, req.body) });\n    } catch (error) { next(error); }\n  });\n  router.post(`${entregas}/:id/comprovante/foto/confirmar`, requireTenantScope, async (req, res, next) => {\n    try {\n      res.set('Cache-Control', 'no-store');\n      res.json({ data: await service.confirmProofPhotoUpload(ctxFromReq(req), req.params.id, req.body) });\n    } catch (error) { next(error); }\n  });\n",
    ""
  ]
};

const wiredStorage = "  const expedicaoPhotoStorage = config.expedicaoPhotoStorage\n    ? new SupabaseStorageAdapter(config.expedicaoPhotoStorage)\n    : undefined;\n  const expedicaoService = new ExpedicaoService(useMemory ? new InMemoryExpedicaoRepository() : new PostgresExpedicaoRepository(db), auditRepo, tenantGuard, rbacGuard, options.expedicaoPedidoPort, options.expedicaoEstoquePort, options.expedicaoPedidoReader ?? pedidoRepo,\n    options.storagePort ?? expedicaoPhotoStorage, options.malwareScanPort ?? expedicaoPhotoStorage);\n";
const injectedStorage = "  const expedicaoService = new ExpedicaoService(useMemory ? new InMemoryExpedicaoRepository() : new PostgresExpedicaoRepository(db), auditRepo, tenantGuard, rbacGuard, options.expedicaoPedidoPort, options.expedicaoEstoquePort, options.expedicaoPedidoReader ?? pedidoRepo, options.storagePort, options.malwareScanPort);\n";
const storageImport = "import { SupabaseStorageAdapter } from './services/supabaseStorageAdapter.js';\n";

const readPhotoRoute = "  router.get(`${entregas}/:id/comprovante/foto`, requireTenantScope, async (req, res, next) => {\n    try {\n      res.set('Cache-Control', 'no-store');\n      res.json({ data: await service.readProofPhoto(ctxFromReq(req), req.params.id) });\n    } catch (error) { next(error); }\n  });\n";

export function expedicaoProofPhotoRemainder(file, source) {
  const edit = hunks[file];
  if (!edit) return source;
  const marker = file === 'server/src/app.ts'
    ? 'options.expedicaoPedidoReader ?? pedidoRepo, options.storagePort'
    : '/comprovante/foto/';
  if (!source.includes(marker) && !(file === 'server/src/app.ts' && source.includes('const expedicaoPhotoStorage ='))) return source;
  const eol = source.includes('\r\n') ? '\r\n' : '\n';
  if (file === 'server/src/app.ts' && source.includes('const expedicaoPhotoStorage =')) {
    const wiring = wiredStorage.replaceAll('\n', eol);
    const imported = storageImport.replaceAll('\n', eol);
    assert.equal(source.split(wiring).length, 2);
    assert.equal(source.split(imported).length, 2);
    source = source.replace(wiring, () => injectedStorage.replaceAll('\n', eol)).replace(imported, '');
  }
  if (file === 'server/src/api/router.ts' && source.includes('service.readProofPhoto(')) {
    const route = readPhotoRoute.replaceAll('\n', eol);
    assert.equal(source.split(route).length, 2, `${file}: exact delivery photo read route`);
    source = source.replace(route, '');
  }
  const [after, before] = edit.map(value => value.replaceAll('\n', eol));
  assert.equal(source.split(after).length, 2, `${file}: exact delivery proof photo wiring`);
  return source.replace(after, () => before);
}
