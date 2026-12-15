import test from 'node:test';
import assert from 'node:assert/strict';
import { createHttpApiClient } from '../src/api/httpApiClient.js';
function response(body,status=200){return Promise.resolve(new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','x-request-id':'pedido-test'}}));}
test('cliente HTTP Pedido envia contexto e cobre fluxo canonico',async()=>{const calls=[];const api=createHttpApiClient({baseUrl:'https://erp.invalid',getScope:()=>({groupId:'g',empresaId:'e',actorId:'a'}),fetchImpl:async(url,init)=>{calls.push({url:String(url),init});return response({data:{id:'p'},meta:{total:1}});}}).pedidos;await api.list({search:'0001',status:'EM_ABERTO',tipoOperacao:'ENTREGA'});await api.create({itens:[]});await api.update('p',{itens:[]});await api.transition('p','EM_PRODUCAO');await api.history('p');await api.cancel('p','Motivo');await api.convertOrcamento('o',{tipo_operacao:'RETIRADA'});assert.equal(calls.length,7);assert.ok(calls.every(call=>call.init.headers['X-Group-Id']==='g'&&call.init.headers['X-Empresa-Id']==='e'));assert.match(calls[0].url,/search=0001/);assert.equal(calls[3].init.method,'POST');assert.match(calls[6].url,/orcamentos\/o\/converter-pedido/);});

test('baixas e estorno usam o escopo atual e preservam evento, valor decimal e comprovante', async () => {
  const calls = [];
  let empresaId = 'e1';
  const { signal } = new AbortController();
  const id = 'p/1?#';
  const payment = { parcela: 2, evento: '0001:abc', valor: '300.00' };
  const page = { baixas: [{ pedido_id: id, ...payment, estornado: false }], proximo_cursor: payment.evento };
  const receipt = { ...payment, replay: true };
  const api = createHttpApiClient({
    baseUrl: 'https://erp.invalid', getScope: () => ({ groupId: 'g', empresaId, token: 'test', actorId: 'a' }),
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return response({ data: init.method === 'POST' ? receipt : page });
    },
  }).pedidos;
  const result = await api.consultarBaixas(id, { parcela: 2, signal });
  assert.deepEqual(result, page);
  await api.consultarBaixas(id, { parcela: 2, limite: 1, cursor: result.proximo_cursor, signal, empresaId: 'outra' });
  const body = { ...payment, motivo: 'Correção sintética' };
  assert.deepEqual(await api.estornarBaixa(id, body, { signal }), receipt);
  empresaId = 'e2';
  await api.consultarBaixas(id, { parcela: 2, cursor: null, signal });
  const path = 'https://erp.invalid/api/v1/pedidos/p%2F1%3F%23/titulos/';
  assert.deepEqual(calls.map(({ url, init }) => [url, init.method, init.body]), [
    [path + 'baixas?parcela=2', 'GET', undefined],
    [path + 'baixas?parcela=2&limite=1&cursor=0001%3Aabc', 'GET', undefined],
    [path + 'estorno', 'POST', JSON.stringify(body)],
    [path + 'baixas?parcela=2', 'GET', undefined],
  ]);
  for (const [index, { init }] of calls.entries()) {
    assert.equal(init.signal, signal);
    assert.equal(init.headers['X-Group-Id'], 'g');
    assert.equal(init.headers['X-Empresa-Id'], index === 3 ? 'e2' : 'e1');
    assert.equal(init.headers.Authorization, 'Bearer test');
    assert.equal(init.headers['X-Actor-Id'], undefined);
  }
});

test('cliente não infere baixa de título nem converte recusa em comprovante', async () => {
  const api = createHttpApiClient({
    baseUrl: 'https://erp.invalid',
    fetchImpl: async (_, init) => init.method === 'GET'
      ? response({ data: { baixas: [], proximo_cursor: null } })
      : response({ error: { code: 'ESTORNO_VALOR_DIVERGENTE' } }, 409),
  }).pedidos;
  assert.deepEqual(await api.consultarBaixas('p', { parcela: 1 }), { baixas: [], proximo_cursor: null });
  await assert.rejects(api.estornarBaixa('p', { parcela: 1, evento: 'a', valor: '0.01', motivo: 'Teste' }),
    { code: 'ESTORNO_VALOR_DIVERGENTE' });
});

test('integridade do cliente exige os dois métodos de baixas exatos e na posição aprovada', async () => {
  const { readFileSync } = await import('node:fs');
  const { cadastroKpiRemainder } = await import('./helpers/cadastroKpiRemainder.js');
  const file = 'src/api/httpApiClient.js';
  const source = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const start = source.indexOf('\n', source.indexOf('    baixarTitulo(')) + 1;
  const end = source.lastIndexOf('    /**', source.indexOf('    vinculosContabeis('));
  const methods = source.slice(start, end);
  assert.match(methods, /consultarBaixas\([^]*estornarBaixa\(/);
  const prior = source.replace(methods, '');
  const verify = text => cadastroKpiRemainder(file, text);
  assert.equal(verify(source), verify(prior));
  for (const mutation of [source.replace('/titulos/estorno', '/titulos/outro'),
    source.replace(methods, methods + methods), prior + methods, source.replace('    consultarBaixas(', '    outro(')]) {
    assert.throws(() => verify(mutation));
  }
});
