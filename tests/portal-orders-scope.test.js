import test from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { portalOrdersScope, selectPortalScopeRows, selectPortalTracking } from '../src/components/portal/portalOrdersScope.js';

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
  assert.deepEqual(selectPortalScopeRows(rows, scope).map(row => row.id), ['own']);
  assert.deepEqual(selectPortalScopeRows(rows, null), []);
  assert.throws(() => selectPortalScopeRows({ data: rows }, scope), /inválida/);
});

test('shared Portal query isolates cache by actor and sends only the linked scope', async () => {
  const source = fs.readFileSync('src/components/portal/usePortalOrders.js', 'utf8')
    .replace(/^import .*;$/gm, '').replace('export function', 'function');
  const build = new Function('useQuery', 'base44', 'useUser', 'portalOrdersScope', 'selectPortalScopeRows',
    source + '\nreturn usePortalOrders;');
  const filters = [], keys = [];
  for (const user of [{ id: 'actor-one' }, { id: 'actor-two' }, null]) {
    let options;
    const usePortalOrders = build(
      config => { options = config; return { data: [] }; },
      { entities: { Pedido: { filter: async scope => {
        filters.push(scope);
        return [{ ...scope, id: 'visible' }, { ...scope, id: 'hidden', pode_ver_no_portal: false }, { ...scope, id: 'missing', pode_ver_no_portal: undefined }];
      } } } },
      () => ({ user }),
      portalOrdersScope,
      selectPortalScopeRows,
    );
    usePortalOrders(customer);
    keys.push(options.queryKey);
    assert.equal(options.enabled, Boolean(user));
    const rows = await options.queryFn();
    assert.deepEqual(rows.map(row => row.id), user ? ['visible'] : []);
  }
  assert.notDeepEqual(keys[0], keys[1]);
  assert.deepEqual(filters, Array(2).fill({ cliente_id: 'customer', group_id: 'group', empresa_id: 'company', pode_ver_no_portal: true }));
});

test('Pedidos and tracking share the same scoped deliveries query', async () => {
  const source = fs.readFileSync('src/components/portal/usePortalDeliveries.js', 'utf8')
    .replace(/^import .*;$/gm, '').replace('export function', 'function');
  const build = new Function('useQuery', 'base44', 'useUser', 'portalOrdersScope', 'selectPortalScopeRows',
    source + '\nreturn usePortalDeliveries;');
  const scope = portalOrdersScope(customer, 'actor');
  const calls = [], keys = [];
  const base44 = { entities: { Entrega: { filter: async (...args) => {
    calls.push(args);
    return [{ ...scope, id: 'matching' }, { ...scope, empresa_id: 'other', id: 'outside' }];
  } } } };
  for (const [user, refreshInterval] of [[null, false], [{ id: 'actor' }, false], [{ id: 'actor' }, 30000]]) {
    let options;
    const usePortalDeliveries = build(config => { options = config; return {}; },
      base44, () => ({ user }), portalOrdersScope, selectPortalScopeRows);
    usePortalDeliveries(customer, { refreshInterval });
    assert.equal(options.enabled, Boolean(user));
    assert.equal(options.refetchInterval, refreshInterval);
    keys.push(options.queryKey);
    assert.deepEqual((await options.queryFn()).map(row => row.id), user ? ['matching'] : []);
  }
  assert.deepEqual(keys[1], keys[2]);
  assert.notDeepEqual(keys[0], keys[1]);
  assert.deepEqual(calls, [[scope, '-data_previsao', 50], [scope, '-data_previsao', 50]]);
});

test('Rastrear selects the linked delivery within the Portal and removes selection when requested', () => {
  const portal = fs.readFileSync('src/pages/PortalCliente.jsx', 'utf8');
  const handler = portal.match(/const abrirRastreamento = (\(id\) => \{[\s\S]*?\n  \});/)[1];
  const changes = [];
  const open = new Function('searchParams', 'setSearchParams', `return (${handler});`)(
    new URLSearchParams({ tab: 'meus-pedidos', entrega: 'old', filtro: 'existing' }),
    params => changes.push(Object.fromEntries(params)),
  );
  open('delivery-one');
  open(null);
  assert.deepEqual(changes, [
    { tab: 'rastreamento', entrega: 'delivery-one', filtro: 'existing' },
    { tab: 'rastreamento', filtro: 'existing' },
  ]);
});

test('a tracking URL can only select one of the deliveries already visible in scope', () => {
  const deliveries = [
    { id: 'active', status: 'Em Trânsito' },
    { id: 'finished', status: 'Entregue' },
    { id: 'cancelled', status: 'Cancelado' },
  ];
  assert.deepEqual(selectPortalTracking(deliveries, 'finished'), [deliveries[1]]);
  assert.deepEqual(selectPortalTracking(deliveries, 'outside-scope'), []);
  assert.deepEqual(selectPortalTracking(deliveries, null), [deliveries[0]]);
});
