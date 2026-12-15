import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { build } from 'esbuild';

for (const scenario of ['novo', 'já processado', 'com releitura indisponível', 'no limite decimal', 'baixa após estorno', 'baixa após estorno e falha de leitura', 'alternando parcelas', 'mantendo outro rascunho', 'valor e contexto', 'mudança de permissão', 'consulta indisponível', 'estorno indisponível']) test('Pedido: baixa parcial, quitação e estorno ' + scenario, { timeout: 60000 }, async () => {
  const unavailable = scenario === 'consulta indisponível' || scenario === 'estorno indisponível';
  const maximum = scenario === 'no limite decimal';
  const exact = '99999999999999.99';
  const concurrent = scenario === 'já processado';
  const changePermission = scenario === 'mudança de permissão';
  const switchValue = scenario === 'valor e contexto';
  const otherDraft = scenario === 'mantendo outro rascunho';
  const alternate = scenario === 'alternando parcelas' || otherDraft;
  const newPayment = unavailable || alternate || scenario.startsWith('baixa após estorno');
  const failedRead = scenario === 'com releitura indisponível' || scenario.endsWith('falha de leitura');
  const chrome = process.env.CHROME_BIN || (process.platform === 'win32'
    ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome');
  const entry = `
import React from 'react';
import {createRoot} from 'react-dom/client';
import PedidoTitulosHttp from '@/components/comercial/pedido/PedidoTitulosHttp';
let serial=0;
Object.defineProperty(crypto,'randomUUID',{value:()=> '00000000-0000-4000-8000-'+String(++serial).padStart(12,'0')});
const pedido={id:'pedido-a',group_id:'grupo-a',empresa_id:'empresa-a'};
const root=createRoot(document.querySelector('#root'));
const mount=key=>root.render(<PedidoTitulosHttp pedido={pedido} key={key}/>);
const button=text=>[...document.querySelectorAll('button')].find(b=>b.textContent===text);
const wait=async(fn,name)=>{
  for(let i=0;i<150;i++){const v=fn();if(v)return v;await new Promise(r=>setTimeout(r,20));}
  throw Error(name);
};
const click=async text=>(await wait(()=>{const b=button(text);return b&&!b.disabled&&b},text)).click();
const select=(index,value)=>{
  const el=document.querySelectorAll('select')[index];
  el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}));
};
const amount=(value,selector='input')=>{
  const el=document.querySelector(selector);
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,value);
  el.dispatchEvent(new Event('input',{bubbles:true}));
};
const fillPayment=async value=>{
  select(0,'1');
  await new Promise(r=>setTimeout(r,0));
  amount(value);
};
const money=value=>Number(value).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const hasSaldo=value=>document.querySelector('tbody tr td:last-child')?.textContent===money(value);
const report=error=>fetch('/result',{method:'POST',body:JSON.stringify({error})});
(async()=>{
  mount('first');
  if (${maximum}) {
    await click('Consultar títulos');
    const expected='R$\\u00a099.999.999.999.999,99';
    const choose=async(label,value)=>{
      const el=await wait(()=>document.querySelector('[aria-label="'+label+'"]'),label);
      el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}));
    };
    await choose('Consultar baixas da parcela','1');
    const event=await wait(()=>document.querySelector('[aria-label="Baixa original"] option[value="limite"]'),'limite');
    if(!event.textContent.includes(expected))throw Error('centavos do seletor: '+event.textContent);
    await choose('Baixa original','limite');
    await wait(()=>button('Confirmar estorno'),'motivo');
    if(!document.querySelector('fieldset p')?.textContent.includes(expected))throw Error('centavos da confirmação');
    amount('Teste de valor máximo');
    await click('Confirmar estorno');
    await wait(()=>document.querySelector('tbody tr td:last-child')?.textContent===expected,'saldo exato');
    return report(null);
  }
  await click('Selecionar v\u00ednculos');
  await wait(()=>document.querySelectorAll('select option').length===4,'accounting');
  select(0,'centro-a');select(1,'plano-a');
  await click('Gerar t\u00edtulos');
  await wait(()=>hasSaldo(100),'initial balance');
  await fillPayment('40,00');
  const label='Registrar baixa';
  await click(label);button(label)?.click();
  await wait(()=>document.querySelector('[role=alert]'),'lost response');
  if (${changePermission}) {
    window.restricted=true;
    mount('first');
    await wait(()=>!document.querySelector('tbody'),'permission refresh');
    await click('Consultar títulos');
    await wait(()=>hasSaldo(60),'permission balance');
    if(document.querySelector('[aria-label="Consultar baixas da parcela"]'))throw Error('stale permission');
    await fillPayment('40,00');
    await click(label);
    await wait(()=>!document.querySelector('input').value,'confirmed payment');
    if(!hasSaldo(60))throw Error('duplicate after permission change');
    return report(null);
  }
  if (${switchValue}) {
    const fail=async value=>{
      await fillPayment(value);
      await click(label);
      await wait(()=>document.querySelector('[role=alert]'),'unconfirmed payment');
      if(!button(label)||!document.querySelector('[aria-label="Valor recebido na baixa"]').value)throw Error('pending draft discarded');
    };
    await fail('20,00');
    await fail('40.00');
    await fail('40,00');
    await click(label);
    await wait(()=>hasSaldo(60)&&!document.querySelector('input').value,'valid replay');
    await fail('20,00');
    window.company='empresa-b';
    window.dispatchEvent(new Event('erp-http-context-changed'));
    await wait(()=>!document.querySelector('tbody'),'cleared scope');
    window.company='empresa-a';
    mount('first');
    await click('Consultar títulos');
    await wait(()=>hasSaldo(60),'new scope');
    await fail('20,00');
    return report(null);
  }
  const switchTo=async parcela=>{
    select(0,parcela);
    await wait(()=>!button(label)?.disabled&&document.querySelector('[aria-label="Parcela para baixa"]').value===parcela,'select payment');
    await new Promise(r=>setTimeout(r,10));
  };
  const secondUnpaid=()=>document.querySelector('[data-titulo-parcela="2"] td:last-child')?.textContent===money(100);
  if (${alternate}) {
    await switchTo('2');
    await click(label);
    await wait(()=>document.querySelector('[role=alert]')&&!button(label).disabled,'second response');
    if (!${otherDraft}) {
      await switchTo('1');
      await click(label);
      await wait(()=>!document.querySelector('[aria-label="Valor recebido na baixa"]').value,'retry confirmed');
      if (!hasSaldo(60)||!secondUnpaid()) throw Error('balances after 1-2-1: '+
        [...document.querySelectorAll('tbody tr td:last-child')].map(cell=>cell.textContent).join(' / '));
    }
  }
  if (${newPayment}) {
    await click('Consultar títulos');
    await wait(()=>hasSaldo(60)&&!button('Consultar títulos').disabled,'committed payment');
    const choose=async(name,value)=>{
      const el=await wait(()=>document.querySelector('[aria-label="'+name+'"]'),name);
      el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}));
    };
    await choose('Consultar baixas da parcela','1');
    const checkUnavailable=async()=>{
      await wait(()=>document.querySelector('[role=alert]')?.textContent.includes('Estorno indisponível'),'specific error');
      if(!hasSaldo(60)||button('Confirmar estorno'))throw Error('balance or unavailable action');
      await click(label);
      await wait(()=>!document.querySelector('input').value&&hasSaldo(60),'payment retry');
      await report(null);
    };
    if (${scenario === 'consulta indisponível'}) return checkUnavailable();
    await wait(()=>document.querySelector('[aria-label="Baixa original"] option[value="00000000-0000-4000-8000-000000000001"]'),'original event');
    await choose('Baixa original','00000000-0000-4000-8000-000000000001');
    amount('Ajuste sintético','[aria-label="Motivo do estorno"]');
    await click('Confirmar estorno');
    if (${scenario === 'estorno indisponível'}) return checkUnavailable();
    if (${failedRead}) {
      await wait(()=>document.querySelector('[role=alert]')?.textContent.includes('Estorno confirmado.'),'confirmed reversal');
      await click('Consultar títulos');
    }
    await wait(()=>hasSaldo(100),'reopened balance');
    if (${otherDraft}) {
      if (document.querySelector('[aria-label="Parcela para baixa"]').value!=='2'||
          document.querySelector('[aria-label="Valor recebido na baixa"]').value!=='40,00') throw Error('lost other draft');
    } else if (document.querySelector('[aria-label="Parcela para baixa"]')?.value !== '' ||
        document.querySelector('[aria-label="Valor recebido na baixa"]')?.value !== '') throw Error('reversed payment fields');
    await fillPayment('40,00');
    await click(label);
    await wait(()=>hasSaldo(60),'new payment balance');
    if (${alternate}) {
      if (!secondUnpaid()) throw Error('second payment changed');
      await fillPayment('40,00');
      await switchTo('2');
      await click(label);
      await wait(()=>document.querySelector('[role=alert]')&&!button(label).disabled,'pending second payment');
    }
    return report(null);
  }

  await click('Consultar títulos');
  await wait(()=>document.querySelector('[role=alert]')&&!document.querySelector('tbody'),'failed balance read');
  await click('Consultar títulos');
  await wait(()=>hasSaldo(60),'recovered balance');
  await click(label);
  await wait(()=>hasSaldo(60)&&!document.querySelector('input')?.value,'partial balance');
  await fillPayment('60,00');await click(label);
  await wait(()=>hasSaldo(0)&&!button(label),'settled balance');
  mount('reopened');
  await wait(()=>!document.querySelector('tbody'),'new mount');
  await click('Consultar t\u00edtulos');
  await wait(()=>hasSaldo(0)&&!button(label),'reopened balance');
  const field=name=>document.querySelector('[aria-label="'+name+'"]');
  const choose=async(name,value)=>{
    const el=await wait(()=>field(name)&&!field(name).matches(':disabled')&&field(name),name);
    el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}));
  };
  const open=()=>choose('Consultar baixas da parcela','1');
  const startReverse=async()=>{
    await open();
    await click('Próximas baixas');
    await wait(()=>button('Primeira página'),'page two');
    await choose('Baixa original',field('Baixa original').options[1].value);
    await wait(()=>button('Confirmar estorno'),'reason');
    if(!button('Confirmar estorno').disabled)throw Error('empty reason');
    amount('A😀');
    await new Promise(r=>setTimeout(r,10));
    if(!button('Confirmar estorno').disabled)throw Error('invalid reason');
    amount('Ajuste sintético');
    await click('Confirmar estorno');
    button('Confirmar estorno')?.click();
  };
  await startReverse();
  await wait(()=>document.querySelector('[role=alert]')&&!document.querySelector('tbody'),'unknown outcome');
  await click('Consultar títulos');
  await wait(()=>hasSaldo(0),'retry balance');
  await startReverse();
  if (${failedRead}) {
    await wait(()=>document.querySelector('[role=alert]')?.textContent.includes('Estorno confirmado. Saldo indisponível.'),'confirmed receipt');
    if(document.querySelector('tbody')||button('Confirmar estorno')) throw Error('stale balance');
    await click('Consultar títulos');
  }
  await wait(()=>hasSaldo(60)&&button(label),'official balance after reversal');
  if (!${failedRead}) await wait(()=>document.body.textContent.includes('${concurrent ? 'Estorno já registrado.' : 'Estorno registrado.'}'),'receipt');
  await open();
  await click('Próximas baixas');
  await wait(()=>button('Primeira página')&&field('Baixa original').options[1].disabled,'already reversed');
  window.restricted=true;
  mount('restricted');
  await wait(()=>!document.querySelector('tbody'),'restricted mount');
  await click('Consultar títulos');
  await wait(()=>hasSaldo(60),'restricted balance');
  if(field('Consultar baixas da parcela'))throw Error('missing permission');
  window.restricted=false;
  mount('late');
  await wait(()=>!document.querySelector('tbody'),'late mount');
  await click('Consultar títulos');
  await wait(()=>hasSaldo(60),'late balance');
  const original=window.fetch;
  let release;
  window.fetch=async(url,init)=>{
    const response=await original(url,init);
    if(String(url).includes('/titulos/baixas?')){
      const text=await response.text();
      await new Promise(resolve=>{release=resolve});
      return new Response(text);
    }
    return response;
  };
  await open();
  await wait(()=>release,'delay');
  window.company='empresa-b';
  window.dispatchEvent(new Event('erp-http-context-changed'));
  await wait(()=>!document.querySelector('tbody'),'context cleared');
  release();
  await new Promise(r=>setTimeout(r,100));
  if(field('Baixa original')||document.querySelector('tbody'))throw Error('stale result');
  await report(null);
})().catch(e=>report(e.message));`;
  const bundle = await build({
    stdin: { contents: entry, loader: 'jsx', resolveDir: process.cwd() }, bundle: true, write: false,
    format: 'iife', platform: 'browser', define: { 'import.meta.env': '{"VITE_ERP_API_SAME_ORIGIN":"true"}' },
    plugins: [{ name: 'pedido-fixture', setup(b) {
      b.onResolve({ filter: /^@\/components\/lib\/usePermissions$|^@\/api\/erpHttpSession$/ }, a => ({ path: a.path, namespace: 'fixture' }));
      b.onLoad({ filter: /.*/, namespace: 'fixture' }, a => ({ contents: a.path.endsWith('usePermissions')
        ? 'export default () => ({ hasPermission: (_,__,action) => !window.restricted || action !== "estornar", isLoading: false });'
        : "export const HTTP_CONTEXT_CHANGED='erp-http-context-changed';export const readErpHttpSession=()=>({groupId:'grupo-a',empresaId:window.company||'empresa-a',actorId:'actor-a',token:'synthetic'});" }));
    } }],
  });
  const events = new Map();
  const attempts = [];
  const reversals = [];
  let readsAfterReverse = 0;
  let readsAfterLostPayment = 0;
  let billCount = 0;
  let received = 0;
  let finish;
  const result = new Promise(resolve => { finish = resolve; });
  const rows = () => [{ pedido_id: 'pedido-a', parcela: 1, data_vencimento: '2026-11-25', valor: '100.00',
    valor_recebido: received.toFixed(2), saldo: (100 - received).toFixed(2) },
    ...(alternate ? [{ pedido_id: 'pedido-a', parcela: 2, data_vencimento: '2026-12-25', valor: '100.00',
      valor_recebido: '0.00', saldo: '100.00' }] : [])];
  const server = createServer(async (req, res) => {
    try {
      if (req.url === '/bundle.js') { res.setHeader('Content-Type', 'application/javascript'); return res.end(bundle.outputFiles[0].contents); }
      if (req.url === '/') return res.end('<div id="root"></div><script src="/bundle.js"></script>');
      if (req.url === '/favicon.ico') { res.statusCode = 204; return res.end(); }
      let body = '';
      for await (const chunk of req) body += chunk;
      if (req.url === '/result') { res.end(); return finish(JSON.parse(body)); }
      assert.equal(req.headers['x-group-id'], 'grupo-a');
      assert.equal(req.headers['x-empresa-id'], 'empresa-a');
      assert.equal(req.headers.authorization, 'Bearer synthetic');
      const operation = req.url.replace(/^\/api\/v1\/pedidos\/pedido-a\//, '');
      let data;
      if ((scenario === 'consulta indisponível' && operation.startsWith('titulos/baixas?')) ||
          (scenario === 'estorno indisponível' && operation === 'titulos/estorno')) {
        res.statusCode = 503;
        res.setHeader('Content-Type', 'application/json');
        return res.end(JSON.stringify({ error: { code: 'ESTORNO_INDISPONIVEL' } }));
      }
      if (maximum && operation === 'titulos') {
        data = [{ pedido_id: 'pedido-a', parcela: 1, valor: exact,
          valor_recebido: reversals.length ? '0.00' : exact, saldo: reversals.length ? exact : '0.00' }];
      } else if (maximum && operation === 'titulos/baixas?parcela=1&limite=25') {
        if (newPayment) {
          assert.equal(events.size, 1);
          assert.equal(received, 40);
          data = { baixas: [{ pedido_id: 'pedido-a', parcela: 1, evento, valor, estornado: false }], proximo_cursor: null };
        } else data = { baixas: [{ pedido_id: 'pedido-a', parcela: 1, evento: 'limite', valor: exact, estornado: false }], proximo_cursor: null };
      } else if (maximum && operation === 'titulos/estorno') {
        const payload = JSON.parse(body);
        assert.deepEqual(payload, { parcela: 1, evento: 'limite', valor: exact, motivo: 'Teste de valor máximo' });
        reversals.push(payload);
        data = { parcela: 1, evento: 'limite', valor: exact, replay: false };
      } else if (operation === 'vinculos-contabeis') data = { centros: [{ id: 'centro-a', descricao: 'Centro A' }], planos: [{ id: 'plano-a', descricao: 'Plano A' }] };
      else if (operation === 'faturar') {
        assert.deepEqual(JSON.parse(body), { centro_custo_id: 'centro-a', plano_contas_id: 'plano-a' });
        billCount++;
        data = { titulos: rows() };
      } else if (operation === 'titulos/baixa') {
        const { parcela, valor, evento } = JSON.parse(body);
        assert.match(evento, /^[a-f0-9-]{36}$/);
        attempts.push({ parcela, valor, evento });
        if ((alternate && parcela === 2) || (switchValue && valor === '20.00')) { res.statusCode = 503; res.end(); return; }
        assert.equal(parcela, 1);
        const replay = events.has(evento);
        if (!events.has(evento)) { events.set(evento, valor); received += Number(valor); }
        else assert.equal(events.get(evento), valor);
        if (attempts.length === 1) { res.statusCode = 502; res.end(); return; }
        data = { replay, titulos: rows() };
        if (switchValue && attempts.length === 3) data = { replay };
        if (switchValue && attempts.length === 4) data.titulos[0].saldo = '99.00';
      } else if (operation.startsWith('titulos/baixas?')) {
        const query = new URL(req.url, 'http://localhost').searchParams;
        assert.equal(query.get('parcela'), '1');
        assert.equal(query.get('limite'), '25');
        const cursor = query.get('cursor');
        if (cursor) assert.equal(cursor, attempts[0].evento);
        const { evento, valor } = cursor ? attempts[2] : attempts[0];
        if (newPayment) {
          assert.equal(events.size, 1);
          assert.equal(received, 40);
          data = { baixas: [{ pedido_id: 'pedido-a', parcela: 1, evento, valor, estornado: false }], proximo_cursor: null };
        } else data = { baixas: [{ pedido_id: 'pedido-a', parcela: 1, evento, valor,
          estornado: Boolean(cursor && reversals.length === 2) }], proximo_cursor: cursor ? null : evento };
      } else if (newPayment && operation === 'titulos/estorno') {
        const payload = JSON.parse(body);
        assert.deepEqual(payload, { ...attempts[0], parcela: 1, motivo: 'Ajuste sintético' });
        reversals.push(payload);
        received -= Number(payload.valor);
        data = { ...attempts[0], parcela: 1, replay: false };
      } else if (operation === 'titulos/estorno') {
        const payload = JSON.parse(body);
        assert.deepEqual(payload, { ...attempts[2], parcela: 1, motivo: 'Ajuste sintético' });
        reversals.push(payload);
        if (reversals.length === 1) { res.statusCode = 502; res.end(); return; }
        // A concurrent operator may have committed after the page was loaded.
        assert.equal(received, 100);
        if (concurrent) received -= Number(payload.valor);
        const replay = received === 40;
        if (!replay) received -= Number(payload.valor);
        data = { ...attempts[2], parcela: 1, replay };
      } else if (operation === 'titulos') {
        if (!changePermission && !newPayment && attempts.length === 1 && ++readsAfterLostPayment === 1) { res.statusCode = 503; res.end(); return; }
        if (reversals.length === (newPayment ? 1 : 2)) readsAfterReverse++;
        if (failedRead && readsAfterReverse === 1) { res.statusCode = 503; res.end(); return; }
        data = rows();
      }
      else throw Error('Unexpected fixture route');
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ data }));
    } catch (error) {
      res.statusCode = 500; res.end(); finish({ error: error.message });
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const profile = await mkdtemp(path.join(os.tmpdir(), 'erp-pedido-titulos-'));
  const child = spawn(chrome, ['--headless', '--no-first-run', '--user-data-dir=' + profile,
    'http://127.0.0.1:' + server.address().port], { stdio: 'ignore', windowsHide: true });
  const exited = new Promise(resolve => child.once('close', resolve));
  child.once('error', error => finish({ error: error.code }));
  child.once('exit', code => finish({ error: 'Chrome exited: ' + code }));
  const timer = setTimeout(() => finish({ error: 'PEDIDO_TITULOS_TIMEOUT' }), 45000);
  try {
    assert.deepEqual(await result, { error: null }, 'Fixture requests: ' + JSON.stringify({ billCount, attempts: attempts.map(a => a.valor) }));
    if (maximum) {
      assert.equal(reversals.length, 1);
      return;
    }
    assert.equal(billCount, 1);
    if (unavailable) {
      assert.equal(attempts.length, 2);
      assert.equal(attempts[0].evento, attempts[1].evento);
      assert.equal(received, 40);
      assert.equal(reversals.length, 0);
      return;
    }
    if (changePermission) {
      assert.equal(attempts.length, 2);
      assert.equal(attempts[0].evento, attempts[1].evento);
      assert.equal(received, 40);
      return;
    }
    if (switchValue) {
      assert.deepEqual(attempts.map(a => a.valor), ['40.00', '20.00', '40.00', '40.00', '40.00', '20.00', '20.00']);
      assert.equal(attempts[0].evento, attempts[2].evento);
      assert.equal(attempts[0].evento, attempts[3].evento);
      assert.notEqual(attempts[0].evento, attempts[1].evento);
      assert.equal(attempts[0].evento, attempts[4].evento);
      assert.equal(attempts[1].evento, attempts[5].evento);
      assert.notEqual(attempts[5].evento, attempts[6].evento);
      assert.equal(events.size, 1);
      assert.equal(received, 40);
      return;
    }
    if (alternate) {
      assert.deepEqual(attempts.map(a => a.parcela), otherDraft ? [1, 2, 1, 2] : [1, 2, 1, 1, 2]);
      assert.ok(attempts.every(a => a.valor === '40.00'));
      assert.notEqual(attempts[0].evento, attempts[1].evento);
      if (!otherDraft) assert.equal(attempts[0].evento, attempts[2].evento);
      assert.notEqual(attempts[0].evento, attempts.at(-2).evento);
      assert.equal(attempts[1].evento, attempts.at(-1).evento);
      assert.equal(events.size, 2);
      assert.equal(reversals.length, 1);
      assert.equal(received, 40);
      return;
    }
    if (newPayment) {
      assert.deepEqual(attempts.map(a => a.valor), ['40.00', '40.00']);
      assert.notEqual(attempts[0].evento, attempts[1].evento);
      assert.equal(reversals.length, 1);
      assert.equal(received, 40);
      return;
    }
    assert.deepEqual(attempts.map(a => a.valor), ['40.00', '40.00', '60.00']);
    assert.equal(attempts[0].evento, attempts[1].evento);
    assert.equal(events.size, 2);
    assert.equal(reversals.length, 2);
    assert.deepEqual(reversals[0], reversals[1]);
    assert.equal(received, 40);
    assert.equal(readsAfterReverse, failedRead ? 4 : 3);
  } finally {
    clearTimeout(timer);
    child.kill();
    await exited;
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    assert.ok(path.resolve(profile).startsWith(path.resolve(os.tmpdir()) + path.sep + 'erp-pedido-titulos-'));
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
});
