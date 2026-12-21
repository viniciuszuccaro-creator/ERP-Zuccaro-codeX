import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pending, readCoordinator, health, tick, exclusive, runMode } from './erp-601-hd.mjs';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
test('watch bloqueia um segundo processo durante a espera e libera ao sair',async()=>{
  let count=0;
  await assert.rejects(runMode('--watch',()=>{count++},async ms=>{
    assert.equal(ms,180000);
    const mod = JSON.stringify(new URL('./erp-601-hd.mjs',import.meta.url).href);
    const child=spawnSync(process.execPath,['--input-type=module','-e',
      "import {runMode} from "+mod+"; const r=await runMode('--watch',()=>process.exit(3)); process.exit(r==='outra instância ativa'?2:4)"],{timeout:4000});
    assert.equal(child.status,2);
    assert.equal(await runMode('--once',()=>assert.fail()),'outra instância ativa');
    throw Error('fim do ensaio');
  }),/fim do ensaio/);
  assert.equal(count,1);
  assert.equal(await exclusive(()=> 'livre'),'livre');
});
test('recusa check via stdin em vez de sinalizar sucesso',()=>{
  const child=spawnSync(process.execPath,['--input-type=module','-','--check'],{
    input:readFileSync(new URL('./erp-601-hd.mjs',import.meta.url)),timeout:4000});
  assert.equal(child.status,1);
  assert.match(String(child.stderr),/Entrada padrão/);
});
test('exclusão local entre duas chamadas concorrentes e liberação após falha',async()=>{
  await assert.rejects(exclusive(async()=>{
    assert.equal(await exclusive(()=> 'duplicado'),'outra instância ativa');
    throw Error('simulado');
  }), /simulado/);
  assert.equal(await exclusive(()=> 'ok'),'ok');
});
const when = '2026-12-12T10:00:00Z';
const now = Date.parse(when);
const command = {user:{id:251593534,type:'User'},id:5,created_at:when,updated_at:when,
  issue_url:'https://api.github.com/repos/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/601',
  body:'[ERP-601 HD SAUDE]\nTexto ignorado.'};
const pick = change => pending([{...command,...change}],now);
test('seleção restrita',()=>{
  assert.equal(pick({}),5);
  for (const change of [{user:{id:1,type:'User'}},{user:{id:251593534,type:'Bot'}},{issue_url:'outra'},
    {updated_at:'depois'},{body:'[ERP-601 HD SAUDE] && outra coisa'},{body:'[ERP-601 HD DEPLOY]'},
    {body:'texto\n[ERP-601 HD SAUDE]'}]) assert.equal(pick(change),null);
  assert.equal(pending([command],now+86400000),null);
  assert.equal(pending([command],now-1),null);
});
test('última solicitação prevalece e recibo encerra fila',()=>{
  const set = [command,{...command,id:7}];
  assert.equal(pending(set,now),7);
  assert.equal(pending([...set,{...command,id:9,body:'[HD-601 7] OK'}],now),null);
});
const sha = 'a'.repeat(40);
function simulate(h={},r={}) {
  return async (url,opts) => {
    assert.equal(opts.redirect,'error');
    assert.ok(['https://hml-erp.cpaferroeaco.com.br/health','https://hml-erp.cpaferroeaco.com.br/ready'].includes(url));
    return Response.json(url.endsWith('/health')?{environment:'hml',version:sha,status:'ok',...h}:
      {version:sha,status:'ready',database:'ok',...r});
  };
}
test('exige HML e par de versões compatível',async()=>{
  assert.equal(await health(simulate()),sha);
  for (const probe of [simulate({environment:'prod'}),simulate({},{version:'b'.repeat(40)}),
    simulate({},{database:'erro'}),async()=>new Response('erro',{status:403})]) await assert.rejects(health(probe));
});
test('não envia nada sem pedido ou com recibo concorrente',async()=>{
  const fail = ()=>assert.fail();
  assert.equal(await tick(()=>null,fail,fail),'sem tarefa');
  let id=5;
  assert.equal(await tick(()=>id--,()=>sha,fail),'superado');
});
test('só envia resumo sem conteúdo de exceção',async()=>{
  const posts=[];
  for (const fn of [()=>sha,()=>{throw Error('segredo')}]) {
    await tick(()=>5,fn,body=>{posts.push(body);return {id:10}});
  }
  assert.equal(posts.length,2);
  assert.ok(posts[0].includes(sha));
  assert.ok(posts.every(x=>x.startsWith('[HD-601 5] ') && !x.includes('segredo')));
});

test('edição do texto do recibo não reabre solicitação atendida', () => {
  const receipt = {...command,id:9,updated_at:'2026-12-12T10:02:00Z',body:'[HD-601 5] revisado'};
  assert.equal(pending([command,receipt],now),null);
  assert.equal(pending([command,{...receipt,user:{id:1,type:'User'}}],now),5);
  assert.equal(pending([command,{...receipt,issue_url:'outra'}],now),5);
});

test('queda abrupta libera a trava entre processos sem remoção manual', {timeout:15000}, async t => {
  const { spawn } = await import('node:child_process');
  const { once } = await import('node:events');
  const { mkdtemp, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const dir = await mkdtemp(join(tmpdir(),'erp-hd-test-'));
  t.after(() => rm(dir,{recursive:true,force:true}));
  const moduleUrl = new URL('./erp-601-hd.mjs',import.meta.url).href;
  async function start(hold) {
    const code = `import {exclusive} from ${JSON.stringify(moduleUrl)};
      const result = await exclusive(async () => {
        if (${hold}) { process.send('reservado'); setInterval(()=>{},1000); }
        else return 'livre';
        await new Promise(()=>{});
      });
      process.send(result);`;
    const child = spawn(process.execPath,['--input-type=module','-e',code],{
      env:{TMP:dir,TEMP:dir,TMPDIR:dir,...(process.env.SystemRoot ? {SystemRoot:process.env.SystemRoot} : {})},stdio:['ignore','ignore','inherit','ipc']
    });
    const exit = once(child,'exit');
    const message = await Promise.race([once(child,'message').then(([m])=>m),exit.then(()=>null)]);
    return {child,exit,message};
  }
  const first = await start(true);
  try {
    assert.equal(first.message,'reservado');
    const second = await start(false);
    assert.equal(second.message,'outra instância ativa');
    await second.exit;
  } finally {
    first.child.kill('SIGKILL');
    await first.exit;
  }
  const third = await start(false);
  assert.equal(third.message,'livre');
  await third.exit;
});

test('instalador só publica o atalho depois da primeira consulta no processo iniciado', () => {
  const ps = readFileSync(new URL('./ativar-erp-601-hd.ps1',import.meta.url),'utf8');
  const start = ps.indexOf('$proc = Start-Process');
  const proof = ps.indexOf('Get-Content -LiteralPath $ready -Raw) -ne [string]$proc.Id');
  const save = ps.indexOf('$shortcut.Save()');
  assert.ok(start > 0 && start < proof && proof < save);
  assert.equal(save,ps.lastIndexOf('$shortcut.Save()'));
  assert.ok(ps.includes("if (!$proc.HasExited) { $proc.Kill(); $proc.WaitForExit() }"));
});

test('coordenação opt-in só pede saúde e o recibo oficial bloqueia reentrega', () => {
  const coordinator = readCoordinator('Bot:42');
  const request = { ...command, user: { type: 'Bot', id: 42 } };
  const receipt = { ...command, id: 6, body: '[HD-601 5] OK' };

  assert.equal(readCoordinator(undefined), null);
  for (const config of ['', 'Bot:0', 'User:251593534', 'Bot:9007199254740992', 'Agent:42']) {
    assert.throws(() => readCoordinator(config), /Identidade/);
  }
  assert.equal(pending([request], now), null);
  assert.equal(pending([request], now, coordinator), 5);
  assert.equal(pending([{ ...request, user: { type: 'User', id: 42 } }], now, coordinator), null);
  assert.equal(pending([{ ...request, user: { type: 'Bot', id: 43 } }], now, coordinator), null);
  assert.equal(pending([{ ...request, body: '[ERP-601 HD DEPLOY]' }], now, coordinator), null);
  assert.equal(pending([request], now + 86400000, coordinator), null);
  assert.equal(pending([request, { ...receipt, user: request.user }], now, coordinator), 5);
  assert.equal(pending([request, request, receipt], now, coordinator), null);
});
