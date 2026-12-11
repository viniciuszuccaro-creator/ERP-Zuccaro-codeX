import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

const baseline = undefined;
for (const before of baseline ? [true, false] : [false]) {
test(`Cadastros no Chrome: contexto Empresa incompleto bloqueia Cliente` , { timeout: 75000 }, async t => {
  const cache = join(homedir(), '.cache', 'ms-playwright');
  const installed = existsSync(cache) ? readdirSync(cache).filter(name => /^chromium-\d+$/.test(name))
    .flatMap(name => ['chrome-linux/chrome', 'chrome-linux64/chrome'].map(file => join(cache, name, file))) : [];
  const binary = process.env.CHROME_BIN || (process.platform === 'win32'
    ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
    : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', ...installed].find(existsSync));
  assert.ok(binary && existsSync(binary), 'Chrome existente necessario; nenhum browser sera instalado');
  const bundle = await build({ stdin: { loader: 'jsx', resolveDir: process.cwd(), contents: `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { MemoryRouter } from 'react-router-dom';
    import AcoesRapidasGlobal from './src/components/AcoesRapidasGlobal.jsx';
    import { WindowProvider, useWindowManager } from './src/components/lib/WindowManager.jsx';
    import WindowRenderer from './src/components/lib/WindowRenderer.jsx';
    import Cadastros from './src/pages/Cadastros.jsx';
    window.probe = { counts: 0, lists: 0, quickLists: 0 };
    window.addEventListener('error', event=>fetch('/result',{method:'POST',body:JSON.stringify({error:event.message})}));
    const root=document.querySelector('#root');
    const started=performance.now();
    function ScopeProbe(){const state=useWindowManager();window.probe.windows=state.windows.length;return null;}
    createRoot(root).render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><WindowProvider><ScopeProbe/><AcoesRapidasGlobal/><Cadastros/><WindowRenderer/></WindowProvider></MemoryRouter></QueryClientProvider>);
    const assert=(ok,label)=>{if(!ok)throw Error(label);};
    async function wait(predicate,label){
      for(let i=0;i<100;i++){if(predicate())return;await new Promise(r=>setTimeout(r,20));}
      throw Error(label);
    }
    async function run(){
      const category=()=>root.querySelector('button[aria-expanded]:not([data-action="acoes-rapidas-novo"])');
      await wait(()=>category(),'menu');
      const menuMs=performance.now()-started;
      root.querySelector('[data-action="alternar-todos-blocos-cadastros"]').click();
      const entities=['Cliente','Fornecedor','Produto','Banco','Veiculo','Empresa','ApiExterna'];
      const button = name => root.querySelector('button[data-action="Cadastros.'+name+'.abrir"]');
      await wait(()=>entities.every(name=>button(name)) && button('GrupoEmpresarial'),'all category tiles');
      assert(root.textContent.includes('Selecione um grupo ou empresa para aplicar o filtro multiempresa nos cadastros.'), 'aviso de contexto incompleto ausente');
      for (const name of entities) assert(button(name).disabled,name+' deve estar bloqueado');
      assert(!button('GrupoEmpresarial').disabled,'excecao Grupo Empresarial');
      assert(!window.probe.counts&&!window.probe.lists,'nao consultar listas antes do clique');
      return {blocked:true,checked:entities.length,exceptionEnabled:true,...window.probe};
    }
    run().then(result=>fetch('/result',{method:'POST',body:JSON.stringify(result)}))
      .catch(error=>fetch('/result',{method:'POST',body:JSON.stringify({error:String(error),...window.probe})}));
  ` }, bundle: true, write: false, format: 'iife', platform: 'browser', define: { 'import.meta.env': '{}' },
  plugins: [{ name: 'cadastros-synthetic-transport', setup(b) {
    if (before) b.onLoad({ filter: /[\\/](Cadastros|useCadastrosAllCounts)\.jsx$/ }, ({ path }) => {
      const target = path.endsWith('useCadastrosAllCounts.jsx')
        ? 'src/components/cadastros/hooks/useCadastrosAllCounts.jsx' : 'src/pages/Cadastros.jsx';
      return { contents: execFileSync('git',['show',baseline+':'+target],{encoding:'utf8'}), loader:'jsx' };
    });
    const modules = {
      api: `export const isHttpBackendMode=false;export const isHttpProdutoEnabled=false;export const countHttpCatalogProdutos=()=>{throw Error("Contagem inesperada");};export const base44={functions:{invoke:async(_n,p)=>{window.probe.counts++;return{data:Object.fromEntries(p.entities.map(x=>[x.entityName,0]))};}},entities:{}};`,
      context: `export const useContextoVisual=()=>({empresaAtual:null,grupoAtual:{id:'g'},contexto:'empresa',contextoValido:false,empresasDoGrupo:[],createInContext:async()=>{},filterInContext:async()=>{window.probe.quickLists++;return[];}});`,
      permissions: `export default()=>({user:{id:'synthetic'},isAdmin:()=>true,hasPermission:()=>true,hasPermissionKey:()=>true});`,
      user: `export const useUser=()=>({user:{id:'synthetic'}});`,
      session: `export const HTTP_CONTEXT_CHANGED='erp-http-context-changed';export const readErpHttpSession=()=>({actorId:'synthetic'});`,
      http: `export const central360SessionKey=()=>null;export const isHttpApiError=()=>false;export const fornecedorReadApi={summary:async()=>{throw Error("Resumo inesperado");}};`,
      toast: `export const useToast=()=>({toast:()=>{}});`,
      empty: `export default()=>null;`,
      visualizer: `import React,{useEffect} from 'react';export default function Visualizer(){useEffect(()=>{window.probe.lists++;},[]);return <div>Lista de teste</div>;}`,
    };
    const hooks = /(?:^|\/)(base44Client|useContextoVisual|usePermissions|UserContext|erpHttpSession|httpApiClient|use-toast|VisualizadorUniversalEntidadeV24|ExternalAppsHub)(?:\.[\w]+)?$/;
    b.onResolve({ filter: hooks }, ({ path }) => ({ namespace: 'synthetic', path: ({
      base44Client:'api',useContextoVisual:'context',usePermissions:'permissions',UserContext:'user',
      erpHttpSession:'session',httpApiClient:'http','use-toast':'toast',VisualizadorUniversalEntidadeV24:'visualizer',
      ExternalAppsHub:'empty',
    })[path.split('/').pop().split('.')[0]] }));
    b.onResolve({ filter: /(?:Form(?:Completo)?|Tab|Modal|CadastroClienteCompleto|CadastroFornecedorCompleto|ProdutoFormV22_Completo|VisualizadorProdutos)(?:\.jsx)?$/ }, ({ path }) =>
      path.includes('cadastros/') || path.includes('/rh/') || /\/(PedidoFormCompleto|ContaReceberForm|ContaPagarForm|OportunidadeForm|EventoForm)$/.test(path) ? {namespace:'synthetic',path:'empty'} : undefined);
    b.onLoad({ filter: /.*/, namespace: 'synthetic' }, ({ path }) =>
      ({ contents: modules[path], loader: 'jsx', resolveDir: process.cwd() }));
  } }] });
  let finish;
  const report = new Promise(resolve => { finish = resolve; });
  let browserPhase = 'waiting-for-navigation';
  const server = createServer((req,res)=>{
    if(req.url==='/result'){
      let body='';req.on('data',chunk=>{body+=chunk;});
      req.on('end',()=>{res.end('ok');finish(JSON.parse(body));});
    }else if(req.url==='/bundle.js'){
      browserPhase = 'bundle-requested';
      res.setHeader('Content-Type','application/javascript');res.end(bundle.outputFiles[0].contents);
    }else if(req.url==='/'){
      browserPhase = 'document-requested';
      res.end('<!doctype html><div id="root"></div><script src="/bundle.js"></script>');
    }else{ res.writeHead(404).end(); }
  });
  const profile=await mkdtemp(join(tmpdir(),'erp-cadastros-browser-'));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const child=spawn(binary,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check',
    '--user-data-dir='+profile,'http://127.0.0.1:'+server.address().port],{stdio:['ignore','ignore','pipe'],windowsHide:true});
  let browserStderr = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', chunk => { browserStderr = (browserStderr + chunk).slice(-2048); });
  child.once('error', error => finish({ error: error.code, browserPhase }));
  child.once('exit', (code, signal) => finish({ error: 'CADASTROS_BROWSER_EXIT', code, signal, browserPhase, browserStderr }));
  const timer=setTimeout(()=>finish({error:'CADASTROS_BROWSER_TIMEOUT',browserPhase,browserStderr}),50000);
  try{
    const result=await report;
    assert.equal(result.error,undefined,JSON.stringify(result));
    assert.equal(result.blocked,true);
    assert.equal(result.lists,0);
    assert.equal(result.checked,7);
    assert.equal(result.exceptionEnabled,true);
    t.diagnostic(JSON.stringify(result));
  }finally{
    clearTimeout(timer);
    if(child.pid&&child.exitCode===null&&child.signalCode===null){
      const exited=new Promise(resolve=>child.once('exit',resolve));child.kill();await exited;
    }
    server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
    await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:300});
  }
});
}
