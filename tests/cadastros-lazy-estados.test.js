import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

import {
  resolveCadastroTileState,
  resolveCadastroListGateState,
  cadastroTileButtonText,
  cadastroTileBodyHint,
  cadastroTileAriaLabel,
} from '../src/components/cadastros/cadastrosSearchFilter.js';
import {
  openCadastroEntityWindow,
  beginCadastroOpenTiming,
  completeCadastroOpenTiming,
  recordCadastroOpenTiming,
  resetCadastroOpenTiming,
} from '../src/components/cadastros/openCadastroWindow.js';

test('resolveCadastroTileState: carregando tem prioridade e não vira sem_permissao', () => {
  assert.equal(resolveCadastroTileState({
    contextoCarregando: true,
    contextoValido: false,
    permitido: false,
  }), 'carregando');
  assert.equal(resolveCadastroTileState({
    contextoCarregando: false,
    contextoValido: false,
    permitido: true,
  }), 'sem_contexto');
  assert.equal(resolveCadastroTileState({
    contextoCarregando: false,
    contextoValido: true,
    permitido: false,
  }), 'sem_permissao');
  assert.equal(resolveCadastroTileState({
    contextoCarregando: false,
    contextoValido: true,
    permitido: true,
  }), 'liberado');
});

test('textos/aria do tile distinguem carregando, contexto e permissão', () => {
  assert.equal(cadastroTileButtonText('carregando'), 'Carregando…');
  assert.equal(cadastroTileButtonText('liberado'), 'Abrir');
  assert.match(cadastroTileBodyHint('carregando'), /sincronização/i);
  assert.match(cadastroTileBodyHint('sem_contexto'), /Selecione grupo/i);
  assert.match(cadastroTileBodyHint('sem_permissao'), /Sem permissão/i);
  assert.match(cadastroTileAriaLabel('Clientes', 'carregando'), /aguardando contexto/i);
  assert.match(cadastroTileAriaLabel('Clientes', 'liberado'), /abrir cadastro/i);
});

test('resolveCadastroListGateState: idle ≠ sem_permissao ≠ vazio ≠ erro', () => {
  assert.equal(resolveCadastroListGateState({}), 'idle');
  assert.equal(resolveCadastroListGateState({
    activated: true,
    contextoValido: false,
    permitido: true,
  }), 'sem_contexto');
  assert.equal(resolveCadastroListGateState({
    activated: true,
    contextoValido: true,
    permitido: false,
    isLoading: true,
  }), 'carregando');
  assert.equal(resolveCadastroListGateState({
    activated: true,
    contextoValido: true,
    permitido: false,
  }), 'sem_permissao');
  assert.equal(resolveCadastroListGateState({
    activated: true,
    contextoValido: true,
    permitido: true,
    isLoading: true,
  }), 'carregando');
  assert.equal(resolveCadastroListGateState({
    activated: true,
    contextoValido: true,
    permitido: true,
    isError: true,
  }), 'erro');
  assert.equal(resolveCadastroListGateState({
    activated: true,
    contextoValido: true,
    permitido: true,
    itemCount: 0,
  }), 'vazio');
  assert.equal(resolveCadastroListGateState({
    activated: true,
    contextoValido: true,
    permitido: true,
    itemCount: 3,
  }), 'ok');
});

test('openTiming: mede latência de abertura, não intervalo entre cliques', async () => {
  resetCadastroOpenTiming();
  const key = 'Cadastros.Marca.visualizador';

  const begunFirst = beginCadastroOpenTiming(key);
  assert.equal(begunFirst.kind, 'primeira');
  await new Promise((r) => setTimeout(r, 25));
  const first = completeCadastroOpenTiming(key, begunFirst);
  assert.equal(first.openCount, 1);
  assert.ok(first.openTimingMs >= 20, `primeira latência esperada >=20ms, veio ${first.openTimingMs}`);

  // Espera longa entre cliques NÃO deve entrar no openTimingMs da reabertura.
  await new Promise((r) => setTimeout(r, 40));

  let capturedProps = null;
  let capturedOptions = null;
  openCadastroEntityWindow((c, props, options) => {
    // Simula custo de criar/reusar a janela (incluido na latência).
    const start = Date.now();
    while (Date.now() - start < 15) { /* busy */ }
    capturedProps = props;
    capturedOptions = options;
    return 'w';
  }, {
    component: 'X',
    entityName: 'Marca',
    title: 'Marcas',
    props: { nomeEntidade: 'Marca' },
  });
  assert.equal(capturedProps.openTimingKind, 'reabertura');
  assert.equal(capturedProps.openCount, 2);
  assert.equal(capturedOptions.uniqueKey, key);
  assert.equal(capturedOptions.refreshPropsOnReuse, true,
    'sem refreshPropsOnReuse a barra HML ficaria com primeira/ms da 1a abertura');
  // Após o retorno de openWindow, o mesmo objeto de props recebe a latência medida.
  assert.ok(capturedProps.openTimingMs >= 10, `reabertura latência >=10ms, veio ${capturedProps.openTimingMs}`);
  assert.ok(capturedProps.openTimingMs < 40, `não deve incluir os 40ms entre cliques, veio ${capturedProps.openTimingMs}`);

  // Contrato WindowManager: reuso aplica props novas só com refreshPropsOnReuse.
  const firstProps = { openTimingKind: 'primeira', openTimingMs: 99, openCount: 1 };
  const reuseWithout = { ...firstProps };
  const reuseWith = capturedOptions.refreshPropsOnReuse ? { ...capturedProps } : reuseWithout;
  assert.equal(reuseWith.openTimingKind, 'reabertura');
  assert.notEqual(reuseWith.openTimingMs, firstProps.openTimingMs);

  const unit = recordCadastroOpenTiming('Cadastros.Unit.visualizador');
  assert.equal(unit.kind, 'primeira');
  assert.ok(unit.openTimingMs >= 0);
  resetCadastroOpenTiming();
});

test('Blocos Cadastros usam resolveCadastroTileState e data-tile-state', async () => {
  for (const name of [
    'Bloco1Pessoas.jsx',
    'Bloco2Produtos.jsx',
    'Bloco3Financeiro.jsx',
    'Bloco4Logistica.jsx',
    'Bloco5Organizacional.jsx',
    'Bloco6Tecnologia.jsx',
  ]) {
    const src = await readFile(new URL(`../src/components/cadastros/blocks/${name}`, import.meta.url), 'utf8');
    assert.match(src, /resolveCadastroTileState/, name);
    assert.match(src, /data-tile-state/, name);
    assert.match(src, /cadastroTileButtonText/, name);
    assert.match(src, /contextoCarregando/, name);
  }
});

test('CadastrosTableUniversal só consulta após activated e distingue estados', async () => {
  const src = await readFile(new URL('../src/components/cadastros/CadastrosTableUniversal.jsx', import.meta.url), 'utf8');
  assert.match(src, /activated/);
  assert.match(src, /resolveCadastroListGateState/);
  assert.match(src, /data-list-state/);
  assert.match(src, /enabled:\s*canFetch/);
  assert.match(src, /removeQueries/);
});

test('Cadastros.jsx expõe openTiming na barra de status para aceite HML', async () => {
  const src = await readFile(new URL('../src/pages/Cadastros.jsx', import.meta.url), 'utf8');
  assert.match(src, /data-open-timing-kind/);
  assert.match(src, /data-open-timing-ms/);
  assert.match(src, /data-open-count/);
  assert.match(src, /openTimingKind/);
  assert.match(src, /janelaCadastroAtiva/);
});

test('CadastrosTableUniversal forwards the page offset through the scoped reader', async () => {
  const { runLocalEntityReadFunction } = await import('../src/api/localEntityReadApi.js');
  const table = await readFile(new URL('../src/components/cadastros/CadastrosTableUniversal.jsx', import.meta.url), 'utf8');
  const reader = await readFile(new URL('../src/components/lib/useContextoVisual.jsx', import.meta.url), 'utf8');
  const query = table.match(/queryFn: async \(\{ queryKey, signal \}\) => \{([\s\S]+?)\n\s*\},\n\s*enabled: canFetch/);
  const filter = reader.match(/const filterInContext = async[\s\S]+?(?=const getInContext = async)/);
  assert.ok(query && filter);
  const scope = { group_id: 'grupo-a', empresa_id: 'empresa-a' };
  let ids = [];
  const calls = [];
  const base44 = {
    entities: {},
    functions: {
      invoke: (name, payload) => runLocalEntityReadFunction(name, payload, {
        expandFilter: (_, scoped) => scoped,
        listEntity: async (entity, scoped, order, limit, skip) => {
          calls.push({ entity, scoped, order, limit, skip });
          return ids.slice(skip, skip + limit);
        },
      }),
    },
  };
  const filterInContext = new Function(
    'base44', 'TENANT_MASTER_ENTITIES', 'getFiltroContexto', 'buildMultiempresaReadFilter', 'normalizeSortField', 'setLastSort',
    filter[0] + 'return filterInContext;',
  )(base44, [], () => scope, ({ rest }) => ({ ...rest, ...scope }), (_, field) => field, () => {});
  const queryClient = { cancelQueries: async () => {}, setQueriesData: () => {} };
  const pageScopeKey = ['Produto', 'cadastros-table'];
  const loadPage = new Function('filterInContext', 'currentPage', 'requestSeq', 'signal', 'entityName', 'searchFilter', 'sortField', 'pageSize', 'queryClient', 'pageScopeKey', 'queryKey', 'return (async () => {' + query[1] + '})();');
  const load = (page) => loadPage(filterInContext, page, { current: 0 }, undefined, 'Produto', { ativo: true }, '-updated_date', 20, queryClient, pageScopeKey, [...pageScopeKey, page]);
  for (const total of [0, 20, 25, 40]) {
    ids = Array.from({ length: total }, (_, index) => index + 1);
    assert.deepEqual(await load(1), { items: ids.slice(0, 20), hasNext: total > 20 });
    if (total > 20) {
      assert.deepEqual(await load(2), { items: ids.slice(20, 40), hasNext: false });
      assert.deepEqual(await load(1), { items: ids.slice(0, 20), hasNext: true });
    }
  }
  assert.deepEqual(calls.map(({ skip }) => skip), [0, 0, 0, 20, 0, 0, 20, 0]);
  for (const { scoped, order, limit } of calls) {
    assert.deepEqual(scoped, { ativo: true, ...scope });
    assert.equal(order, '-updated_date');
    assert.equal(limit, 21);
  }
});
