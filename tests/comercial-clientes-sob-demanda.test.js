import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

test('Comercial only loads the client list on demand and drops a late response', async () => {
  const source = readFileSync(new URL('../src/pages/Comercial.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /queryKey:\s*\['clientes',\s*\.\.\.contextQueryKey\]/);
  const openModule = source.slice(source.indexOf('const handleModuleClick'), source.indexOf('return (\n    <ProtectedSection'));
  assert.ok(openModule.includes('openWindow('));
  assert.doesNotMatch(openModule, /loadClientes/);
  const start = source.indexOf('  const loadClientes = async () => {');
  const end = source.indexOf('  const pedidosQuery', start);
  assert.ok(start >= 0 && end > start);
  const contextVersion = {};
  const clientesScopeRef = { current: contextVersion };
  const requests = [];
  let respond;
  const loadClientes = vm.runInNewContext(source.slice(start, end) + '\nloadClientes;', {
    contextoValido: true,
    canSeeComercial: true,
    clientesScope: 'CPA',
    clientesScopeVersion: contextVersion,
    clientesScopeRef,
    queryClient: { fetchQuery: ({ queryFn }) => queryFn() },
    filterInContext: (...args) => {
      requests.push(args);
      return new Promise(resolve => { respond = resolve; });
    },
  });
  assert.equal(requests.length, 0);
  const pending = loadClientes();
  assert.deepEqual(requests.map(([name, , order, limit]) => [name, order, limit]), [
    ['Cliente', '-created_date', 100],
  ]);
  clientesScopeRef.current = {};
  respond([{ id: 'cliente-cpa' }]);
  assert.equal(await pending, null);
});

test('Comercial keeps the price table link without loading the legacy entity', () => {
  const source = readFileSync(new URL('../src/pages/Comercial.jsx', import.meta.url), 'utf8');
  const priceCard = source.match(/title: 'Tabelas de Preço',[\s\S]*?component: TabelasPrecoTab,/);
  assert.ok(priceCard, 'Comercial must keep its price table card');
  assert.doesNotMatch(source, /filterInContext\(\s*['"]TabelaPreco['"]/);
  const priceTab = readFileSync(new URL('../src/components/comercial/TabelasPrecoTab.jsx', import.meta.url), 'utf8');
  assert.match(priceTab, /<Link to=\{createPageUrl\('Cadastros'\)\}>/);
});
