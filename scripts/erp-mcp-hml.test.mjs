import { request } from 'node:http';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { mkdtemp, writeFile, chmod, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bridge, readGrant } from './erp-mcp-hml.mjs';

const origin = 'https://hml.example.test';
const version = 'c'.repeat(40);
const key = randomBytes(32).toString('base64url');
const grant = {
  keyHash:createHash('sha256').update(key).digest('hex'), apiToken:randomBytes(32).toString('hex'),
  profile:randomUUID(), group:randomUUID(), company:randomUUID(),
  validUntil:Date.now()+60000, environment:'hml',
};
const link = { group_id:grant.group,empresa_id:grant.company,elegivel_operacao:true };
const page = { data:[{ nome:'Nome Privado',empresa_operacao:link }],meta:{total:123,limit:1,offset:0} };
const health = { status:'ok', environment:'hml', version };
const ready = { status:'ready',database:'ok',version };
const call = (name='hml_clientes_habilitados',args={}) => ({
  jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args},
});
async function setup(t, overrides={}) {
  const events = [], requests = [];
  const server = bridge({ origin, credentials:async()=>overrides.grant??grant,
    audit:event=>events.push(event), get:async(url,opts)=>{
      requests.push({url,opts});
      if (url === origin+'/health') return Response.json(overrides.health??health);
      if (url === origin+'/ready') return Response.json(overrides.ready??ready);
      return overrides.response??Response.json(overrides.page??page);
    },
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const post = (body,headers={},method='POST') => new Promise((resolve,reject)=>{
      const req=request({hostname:'127.0.0.1',port:server.address().port,path:'/mcp',method,
        headers:{host:'hml.example.test',authorization:'Bearer '+key,'content-type':'application/json',...headers}},
      res=>{let s='';res.on('data',c=>{s+=c;});res.on('end',()=>resolve({code:res.statusCode,body:s&&JSON.parse(s)}));});
      req.on('error',reject);
      req.end(body && JSON.stringify(body));
  });
  return {post,events,requests};
}

test('inicialização, notificação, catálogo restrito e prontidão',async t=>{
  const {post,requests}=await setup(t);
  const init=await post({jsonrpc:'2.0',id:0,method:'initialize',params:{protocolVersion:'2025-06-18'}});
  assert.equal(init.body.result.protocolVersion,'2025-06-18');
  assert.equal((await post({jsonrpc:'2.0',method:'notifications/initialized'})).code,202);
  const list=await post({jsonrpc:'2.0',id:1,method:'tools/list'});
  assert.deepEqual(list.body.result.tools.map(x=>x.name),['hml_saude','hml_clientes_habilitados']);
  const r=await post(call('hml_saude'));
  assert.equal(JSON.parse(r.body.result.content[0].text).versao,version);
  assert.equal(requests.length,2);
  for (const {opts} of requests) assert.equal(opts.headers.authorization,undefined);
});

test('retorna só o total e aplica escopo, perfil, correlação e credencial independente',async t=>{
  const {post,requests,events}=await setup(t);
  const r=await post(call());
  assert.deepEqual(JSON.parse(r.body.result.content[0].text),{ambiente:'hml',clientes_habilitados:123});
  const {url,opts}=requests[1];
  assert.equal(url,origin+'/api/v1/clientes?operacao=true&ativo=true&limit=1&offset=0');
  assert.equal(opts.method,'GET');
  assert.equal(opts.redirect,'error');
  assert.equal(opts.headers.authorization,'Bearer '+grant.apiToken);
  assert.equal(opts.headers['x-group-id'],grant.group);
  assert.equal(opts.headers['x-empresa-id'],grant.company);
  assert.equal(opts.headers['x-actor-id'],grant.profile);
  assert.equal(opts.headers['x-request-id'],events[0].trace);
  for(const secret of [key,grant.apiToken,'Nome Privado']) assert.equal(JSON.stringify([r,events]).includes(secret),false);
});

test('só aceita zero com resposta válida',async t=>{
  const {post}=await setup(t,{page:{data:[],meta:{total:0,limit:1,offset:0}}});
  assert.equal(JSON.parse((await post(call())).body.result.content[0].text).clientes_habilitados,0);
});

test('nega troca de escopo, comandos, outro host e origem externa antes de consultar',async t=>{
  const {post,requests}=await setup(t);
  assert.equal((await post(call(),{authorization:'Bearer inválido'})).code,401);
  assert.equal((await post(call(),{origin:'https://other.example.test'})).code,403);
  assert.equal((await post(call(),{host:'outro.example.test'})).code,403);
  assert.equal((await post(undefined,{},'GET')).code,405);
  for(const q of [call('shell'),call('__proto__'),call(undefined,{company:randomUUID()})]) {
    assert.equal((await post(q)).body.error.code,-32602);
  }
  assert.equal(requests.length,0);
});
for(const [name,overrides] of Object.entries({
  'expirado':{validUntil:0}, 'sem empresa':{company:null}, 'produção':{environment:'prod'}, 'token repetido':{apiToken:key},
})) test('recusa credencial '+name,async t=>{
  const {post,requests}=await setup(t,{grant:{...grant,...overrides}});
  assert.equal((await post(call())).code,401);
  assert.equal(requests.length,0);
});
for(const [name,overrides] of Object.entries({
  'sem acesso':{response:new Response('privado',{status:403})},
  'sessão expirada':{response:new Response(null,{status:401})},
  'erro de banco':{response:new Response(null,{status:503})},
  'empresa diferente':{page:{...page,data:[{empresa_operacao:{...link,empresa_id:randomUUID()}}]}},
  'grupo diferente':{page:{...page,data:[{empresa_operacao:{...link,group_id:randomUUID()}}]}},
  'vínculo inelegível':{page:{...page,data:[{empresa_operacao:{...link,elegivel_operacao:false}}]}},
  'página inconsistente':{page:{...page,data:[]}},
  'ambiente divergente':{health:{...health,environment:'prod'}},
  'versões divergentes':{ready:{...ready,version:'d'.repeat(40)}},
})) test('falha fechada em '+name,async t=>{
  const {post,requests}=await setup(t,overrides);
  const r=await post(overrides.ready?call('hml_saude'):call());
  assert.equal(r.body.result.isError,true);
  assert.equal(JSON.stringify(r).includes('clientes_habilitados'),false);
  if(overrides.health) assert.equal(requests.length,1);
});
test('credencial local privada e sem link simbólico',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'mcp-hml-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const file=join(dir,'grant');
  await writeFile(file,JSON.stringify(grant),{mode:0o600});
  assert.deepEqual(await readGrant(file),grant);
  await symlink(file,file+'.link');
  await assert.rejects(readGrant(file+'.link'));
  await chmod(file,0o640);
  await assert.rejects(readGrant(file));
});
