import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { central360SessionKey, createHttpApiClient, isHttpApiError } from '../src/api/httpApiClient.js';
import { primitiveUiBoundaryRemainder } from './helpers/primitiveUiBoundaryRemainder.js';

const file = 'src/pages/DashboardCorporativo.jsx';
const read = path => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
const page = read(file);
const hook = read('src/components/lib/useCadastroHttpKpi.js');
const policy = page.slice(page.indexOf('  const estadoClientesHttp'), page.indexOf('  const clientesAtivos ='));
const gate = (patch = {}) => {
  const args = { carregandoPermissoes: false, podeVerResumo: true, isHttpClienteListMode: true,
    resumoNoContexto: true, empresaFiltrada: false, hasPermission: (...parts) =>
      parts.join('.') === 'Cadastros.cliente.visualizar', ...patch };
  return new Function(...Object.keys(args), policy + 'return estadoClientesHttp;')(...Object.values(args));
};

// Executa o cartão, o hook e o SDK reais. Simula apenas o ciclo de renderização e o transporte HTTP.
function fixture() {
  let session = { token: 'synthetic-token', actorId: 'actor', groupId: 'group' };
  let query, result = {};
  const calls = [];
  let response = () => Response.json({ data: [], meta: { total: 15972 } });
  const client = createHttpApiClient({ getScope: () => session, fetchImpl: async url => {
    calls.push(new URL(url, 'https://example.invalid'));
    return response();
  } });
  const env = { useState: () => [0], useEffect: () => {}, readErpHttpSession: () => session,
    useQuery: options => { query = options; return result; }, central360SessionKey, isHttpApiError,
    countHttpClientes: (filter, signal) => client.entities.Cliente.count(filter, signal) };
  const component = page.slice(page.indexOf('function ClientesAtivosGrupo('), page.indexOf('export default function'));
  const useKpi = hook.slice(hook.indexOf('function useCadastroHttpKpi('), hook.indexOf('export async function'));
  const render = new Function(...Object.keys(env), useKpi + component + 'return ClientesAtivosGrupo;')(...Object.values(env));
  const draw = () => render({ groupId: 'group' });
  return {
    calls, draw,
    change: () => { session = { ...session, groupId: 'other' }; },
    async fetch(reply = response) {
      response = reply;
      draw();
      assert.equal(query.enabled, true);
      try { result = { data: await query.queryFn({ signal: new AbortController().signal }) }; }
      catch (error) { result = { ...result, error }; }
      return draw();
    },
  };
}

test('Grupo lê 15.972 ativos sem linhas e preserva zero confirmado', async () => {
  assert.equal(gate(), null);
  assert.match(page, /queryKey: \['clientes-dashboard', grupoAtual\?\.id\],\s+enabled: !isHttpBackendMode/);
  const ui = fixture();
  assert.equal(ui.draw(), 'Carregando');
  assert.equal(await ui.fetch(), 15972);
  assert.equal(ui.calls.length, 1);
  assert.equal(ui.calls[0].pathname, '/api/v1/clientes');
  assert.deepEqual(Object.fromEntries(ui.calls[0].searchParams), { limit: '0', ativo: 'true' });
  assert.equal(await ui.fetch(() => Response.json({ data: [], meta: { total: 0 } })), 0);
});

test('Página de 200 registros só alimenta o cartão legado', () => {
  const code = page.slice(page.indexOf('  const clientesAtivos ='), page.indexOf('  const usaContagemProdutos'));
  const readList = new Function('clientes','isHttpBackendMode','empresaSelecionada',
    'const erroClientes = false;' + code + 'return clientesAtivos;');
  const list = Array(200).fill({ status: 'Ativo', empresa_id: 'CPA' });
  assert.equal(readList(list, true, 'todas'), null);
  assert.equal(readList(list, false, 'todas'), 200);
  assert.equal(readList(list, false, '3Z'), 0);
  assert.equal(readList(Array(9999), false, 'todas'), null);
});

test('Filial, falta de permissão e sessão desalinhada impedem montar o contador', () => {
  assert.match(page, /estadoClientesHttp \?\? <ClientesAtivosGrupo groupId=\{grupoProdutos\} \/>/);
  assert.equal(gate({ empresaFiltrada: true }), 'Indisponível');
  assert.equal(gate({ resumoNoContexto: false }), 'Indisponível');
  assert.equal(gate({ isHttpClienteListMode: false }), 'Indisponível');
  assert.equal(gate({ carregandoPermissoes: true }), 'Carregando');
  assert.equal(gate({ podeVerResumo: false }), 'Acesso restrito');
  assert.equal(gate({ hasPermission: () => false }), 'Acesso restrito');
});

test('Falha, acesso negado e troca durante a consulta ocultam o total anterior', async () => {
  const ui = fixture();
  assert.equal(await ui.fetch(), 15972);
  for (const status of [401, 403, 503]) {
    assert.equal(await ui.fetch(() => Response.json({ error: { code: 'FAIL' } }, { status })),
      status === 503 ? 'Indisponível' : 'Acesso restrito');
  }
  assert.equal(await ui.fetch(() => Response.json({ data: [], meta: {} })), 'Indisponível');
  assert.equal(await ui.fetch(() => {
    ui.change();
    return Response.json({ data: [], meta: { total: 500 } });
  }), 'Indisponível');
});

test('Proteção de contrato rejeita alteração ou duplicação do contador', () => {
  const call = 'countHttpClientes({ ativo: true }, signal)';
  for (const change of ['', call + call]) {
    assert.throws(() => primitiveUiBoundaryRemainder(file, page.replace(call, change)));
  }
});
