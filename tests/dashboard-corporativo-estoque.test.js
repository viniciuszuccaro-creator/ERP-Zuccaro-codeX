import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('../src/pages/DashboardCorporativo.jsx', import.meta.url), 'utf8');
const expression = source.match(/const estoqueCompleto = ([^;]+);/)?.[1];
assert.ok(expression, 'A completude deve ser verificada antes de exibir totais');
const complete = new Function('produtos', 'carregandoProdutos', 'erroProdutos', 'isHttpBackendMode', `return ${expression};`);

test('Estoque corporativo omite totais quando a consulta chega ao limite', () => {
  assert.equal(complete(Array(9998), false, false), true);
  assert.equal(complete(Array(9999), false, false), false);
  assert.equal(complete(Array(10000), false, false), false);
  assert.equal(complete([], true, false), false);
  assert.equal(complete([], false, true), false);
  assert.equal(complete([], false, false), true);
  assert.equal(complete([], false, false, true), false);
  assert.equal(complete(Array(9998), false, false, true), false);
  assert.equal((source.match(/estoqueCompleto \?/g) ?? []).length, 4);
});

test('Lista de Produtos só é requisitada no legado, em Grupo ou Empresa', async () => {
  const { QueryClient, QueryObserver } = await import('@tanstack/react-query');
  const key = source.indexOf("queryKey: ['produtos-dashboard'");
  const start = source.lastIndexOf('useQuery(', key);
  const end = source.indexOf('  });', key);
  assert.ok(start >= 0 && key > start && end > key);
  const configure = new Function('isHttpBackendMode', 'estaNoGrupo', 'grupoAtual', 'base44',
    'const useQuery = options => options; return ' + source.slice(start, end + 5));

  for (const grupo of [true, false]) {
    const requests = [];
    const Produto = {
      filter: async (...args) => { requests.push(['filter', ...args]); return []; },
      list: async (...args) => { requests.push(['list', ...args]); return []; },
    };
    const client = new QueryClient();
    const options = http => configure(http, grupo, { id: 'grupo' }, { entities: { Produto } });
    const observer = new QueryObserver(client, options(true));
    const unsubscribe = observer.subscribe(() => {});
    try {
      assert.deepEqual(requests, [], 'HTTP não deve iniciar a consulta legada de 9.999 produtos');
      observer.setOptions(options(false));
      assert.deepEqual(requests, [grupo
        ? ['filter', { group_id: 'grupo' }, '-created_date', 9999]
        : ['list', '-created_date', 9999]]);
    } finally {
      unsubscribe();
      client.clear();
    }
  }
});
