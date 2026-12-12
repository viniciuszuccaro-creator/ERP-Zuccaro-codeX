import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { persistErpHttpSession, readErpHttpSession } from '../src/api/erpHttpSession.js';
import { apresentarPedidoKpi, comercialPedidoKpi, periodoComercial } from '../src/components/comercial/comercial-launchpad/comercialPedidoKpi.js';
import { buildIsoPeriodBoundsWithOffset } from '../src/components/lib/dashboardKpiPolicy.js';
import { cadastroKpiRemainder } from './helpers/cadastroKpiRemainder.js';

const groupId = '11111111-1111-4111-8111-111111111111';
const empresaId = '22222222-2222-4222-8222-222222222222';
const actorId = '33333333-3333-4333-8333-333333333333';
const scope = { groupId, empresaId, scopeType: 'empresa' };
const params = { ...scope, http: true, generation: 0, hasPermission: (...args) =>
  args.join('.') === 'Comercial.pedido.visualizar', range: buildIsoPeriodBoundsWithOffset('mes'),
  session: { ...scope, actorId, token: 'synthetic-token' } };

for (const grupo of [false, true]) {
  test('Resumo completo do Comercial no período do Dashboard em ' + (grupo ? 'Grupo' : 'Empresa'), async t => {
    const original = globalThis.window;
    t.after(() => { if (original) globalThis.window = original; else delete globalThis.window; });
    const store = new Map([['dashboard_periodo', 'trimestre']]);
    globalThis.window = Object.assign(new EventTarget(), { localStorage: {
      getItem: k => store.get(k) ?? null, setItem: (k,v) => store.set(k,v), removeItem: k => store.delete(k),
    } });
    const context = grupo ? { groupId, empresaId: null, scopeType: 'grupo' } : scope;
    persistErpHttpSession({ ...context, actorId, accessToken: params.session.token });
    const range = periodoComercial();
    const { periodo_inicio: inicio, periodo_fim: fim } = buildIsoPeriodBoundsWithOffset('trimestre');
    const { options } = comercialPedidoKpi({ ...params, ...context, range, session: readErpHttpSession() });
    assert.ok(options.enabled);
    assert.ok(!JSON.stringify(options.queryKey).includes(params.session.token));
    const values = { quantidade: 321, valor_total: '642.000000', ticket_medio: '2.000000' };
    const resumo = { ...values, estado: 'confirmado', fonte: 'Pedido', natureza: 'valor_de_pedidos',
      escopo: context.scopeType, excluir_cancelados: true, periodo: { inicio, fim, fim_exclusivo: true },
      ...(grupo && { consistencia: 'snapshot_unico', empresas: [{ empresa_id: empresaId, ...values }] }) };
    const fetch = t.mock.method(globalThis, 'fetch', async url => {
      const q = new URL(url, 'https://example.invalid').searchParams;
      assert.equal(q.get('periodo_inicio'), inicio);
      assert.equal(q.get('periodo_fim'), fim);
      assert.equal(q.get('incluir_resumo'), 'true');
      assert.equal(q.get('excluir_cancelados'), 'true');
      assert.equal(q.get('limit'), grupo ? '0' : '1');
      return Response.json({ data: grupo ? [] : [{ total: '99.000000' }], meta: {
        total: 321, resumo, ...(grupo && { limit: 0, offset: 0, modo: 'somente_resumo' }),
      } });
    });
    const data = await options.queryFn({ signal: new AbortController().signal });
    assert.deepEqual(apresentarPedidoKpi(null, { data }), { resumo });
    assert.equal(fetch.mock.callCount(), 1);
  });
}

test('Bloqueios e erros ocultam o cache e só o resumo confirmado exibe zero', () => {
  const data = { quantidade: 0, ticket_medio: '0.000000', valor_total: '0.000000' };
  assert.deepEqual(apresentarPedidoKpi(null, { data }), { resumo: data });
  assert.equal(apresentarPedidoKpi(null, { isPending: true }).status, 'Carregando…');
  for (const patch of [{hasPermission: () => false}, {session: null}, {empresaId: groupId}, {http: false}]) {
    const { options, status } = comercialPedidoKpi({ ...params, ...patch });
    assert.equal(options.enabled, false);
    assert.deepEqual(apresentarPedidoKpi(status, { data }), { status });
  }
  for (const [status, label] of [[401,'Sem sessão'], [403,'Acesso restrito'], [409,'Contexto alterado'], [503,'Indisponível']]) {
    assert.deepEqual(apresentarPedidoKpi(null, { error: { status }, data }), { status: label });
  }
});

test('Comercial não alimenta cartões com a página e protege as duas mudanças exatas', () => {
  const file = 'src/pages/Comercial.jsx';
  const source = readFileSync(file,'utf8').replaceAll('\r\n','\n');
  assert.doesNotMatch(source, /totalPedidos=|ticketMedio=|totalVendas=/);
  const previous = cadastroKpiRemainder(file, source);
  assert.match(previous, /totalPedidos=\{pedidosFiltrados.length\}/);
  for (const fragment of ['    pedidosExternosPendentes,', '                      hasPermission={hasPermission}']) {
    assert.throws(() => cadastroKpiRemainder(file, source.replace(fragment, fragment + ' ')));
  }
});

test('gravação invalida a Empresa e seu consolidado, sem atingir outro ator, Grupo ou Empresa', async t => {
  const { QueryClient, QueryObserver } = await import('@tanstack/react-query');
  const { invalidatePedidoAfterWrite } = await import('../src/components/comercial/pedidoCache.js');
  const client = new QueryClient();
  t.after(() => client.clear());
  const key = patch => comercialPedidoKpi({ ...params, ...patch }).options.queryKey;
  const company = key({});
  const group = key({ empresaId: null, scopeType: 'grupo' });
  const page = ['pedidos-http', groupId, empresaId, actorId, 'page'];
  const untouched = [
    key({ empresaId: 'outra' }), key({ groupId: 'outro' }),
    key({ session: { ...params.session, actorId: 'outro' } }),
    ['pedidos-http',groupId,null,actorId,'outra-consulta'],
  ];
  for (const k of [company,group,page,...untouched]) client.setQueryData(k,1);
  const origin = { ...scope, actorId };
  await invalidatePedidoAfterWrite(client, origin, { ...origin, empresaId: 'outra' });
  for (const k of [company,group,page]) assert.equal(client.getQueryState(k).isInvalidated,true);
  for (const k of untouched) assert.equal(client.getQueryState(k).isInvalidated,false);

  for (const k of [company,group]) client.setQueryData(k,1);
  const observe = queryKey => new QueryObserver(client,{
    queryKey, staleTime: Infinity, queryFn: async () => 2,
  }).subscribe(() => {});
  const stopCompany = observe(company);
  const stopGroup = observe(group);
  try {
    await invalidatePedidoAfterWrite(client,origin,{ ...origin, empresaId:null,scopeType:'grupo' });
    assert.equal(client.getQueryData(group),2);
    assert.equal(client.getQueryData(company),1);
    await invalidatePedidoAfterWrite(client,origin,origin);
    assert.equal(client.getQueryData(company),2);
  } finally {
    stopCompany();
    stopGroup();
  }
});
