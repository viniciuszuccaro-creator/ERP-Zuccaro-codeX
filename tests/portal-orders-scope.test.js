import test from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { portalOrdersScope, selectPortalOrders } from '../src/components/portal/portalOrdersScope.js';

const customer = { id: 'customer', group_id: 'group', empresa_id: 'company' };

test('Portal purchases require a signed-in actor and the full linked-customer scope', () => {
  for (const record of [{ ...customer, id: null }, { ...customer, group_id: '' }, { ...customer, empresa_id: [] }]) {
    assert.equal(portalOrdersScope(record, 'actor'), null);
  }
  assert.equal(portalOrdersScope(customer, null), null);
  assert.deepEqual(portalOrdersScope(customer, 'actor'), { cliente_id: 'customer', group_id: 'group', empresa_id: 'company' });
});

test('Portal purchases render only rows matching client, group and company', () => {
  const scope = portalOrdersScope(customer, 'actor');
  const rows = [
    { ...scope, id: 'own' }, { ...scope, cliente_id: 'other' }, { ...scope, group_id: 'other' },
    { ...scope, empresa_id: 'other' }, { ...scope, empresa_id: null }, null,
  ];
  assert.deepEqual(selectPortalOrders(rows, scope).map(row => row.id), ['own']);
  assert.deepEqual(selectPortalOrders(rows, null), []);
  assert.throws(() => selectPortalOrders({ data: rows }, scope), /inválida/);
});

test('shared Portal query isolates cache by actor and sends only the linked scope', async () => {
  const source = fs.readFileSync('src/components/portal/usePortalOrders.js', 'utf8')
    .replace(/^import .*;$/gm, '').replace('export function', 'function');
  const build = new Function('useQuery', 'base44', 'useUser', 'portalOrdersScope', 'selectPortalOrders',
    source + '\nreturn usePortalOrders;');
  const filters = [], keys = [];
  for (const user of [{ id: 'actor-one' }, { id: 'actor-two' }, null]) {
    let options;
    const usePortalOrders = build(
      config => { options = config; return { data: [] }; },
      { entities: { Pedido: { filter: async scope => { filters.push(scope); return []; } } } },
      () => ({ user }),
      portalOrdersScope,
      selectPortalOrders,
    );
    usePortalOrders(customer);
    keys.push(options.queryKey);
    assert.equal(options.enabled, Boolean(user));
    await options.queryFn();
  }
  assert.notDeepEqual(keys[0], keys[1]);
  assert.deepEqual(filters, Array(2).fill({ cliente_id: 'customer', group_id: 'group', empresa_id: 'company' }));
});
