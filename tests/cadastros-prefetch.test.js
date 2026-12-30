import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

test('prefetch skips Cadastros Gerais after an Empresa switch', async () => {
  const source = readFileSync(new URL('../src/components/lib/usePrefetchModuleData.jsx', import.meta.url), 'utf8')
    .replace(/^import .*;$/gm, '')
    .replace('export function usePrefetchModuleData', 'function usePrefetchModuleData')
    .replace('export default usePrefetchModuleData;', 'usePrefetchModuleData;');
  let empresaId = 'CPA';
  let canReadProducts = false;
  const requests = [];
  const pending = [];
  const usePrefetchModuleData = vm.runInNewContext(source, {
    useCallback: fn => fn,
    useContextoVisual: () => ({ contextoValido: true, contextoCanonico: { groupId: 'grupo-cpa', empresaId, scopeType: 'empresa' } }),
    usePermissions: () => ({
      user: { id: 'actor' },
      hasPermission: (module, section, action) => canReadProducts && module === 'Estoque' && section === 'Produtos' && action === 'visualizar',
    }),
    useQueryClient: () => ({
      getQueryState: () => undefined,
      prefetchQuery: ({ queryFn, queryKey }) => { assert.equal(queryKey.at(-2), 'actor'); pending.push(queryFn()); },
    }),
    base44: { functions: { invoke: async (method, params) => {
      requests.push({ method, ...params });
      return { data: [] };
    } } },
  });

  usePrefetchModuleData().prefetch('Cadastros Gerais');
  empresaId = '3Z';
  const { prefetch } = usePrefetchModuleData();
  prefetch('Cadastros Gerais');
  await Promise.all(pending);
  assert.deepEqual(requests, []);

  prefetch('Estoque e Almoxarifado');
  await Promise.all(pending);
  assert.deepEqual(requests, []);

  canReadProducts = true;
  prefetch('Estoque e Almoxarifado');
  await Promise.all(pending);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].entityName, 'Produto');
  assert.equal(requests[0].filter.empresa_id, '3Z');
  assert.equal(requests[0].filter.group_id, 'grupo-cpa');
});
