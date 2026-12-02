import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { build } from 'esbuild';

for (const entity of ['Fornecedor', 'Produto', 'Cliente', 'TabelaPreco']) {
test(`grade de ${entity} usa leitura HTTP paginada no contexto atual`, { timeout: 30000 }, async () => {
  const produto = entity === 'Produto';
  const preco = entity === 'TabelaPreco';
  const cliente = entity === 'Cliente';
  const binary = process.env.CHROME_BIN || (process.platform === 'win32'
    ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome');
  assert.ok(existsSync(binary), 'Chrome existente necessário');
  const modules = {
    base44Client: `export const isHttpBackendMode=true,isHttpProdutoEnabled=${produto},isHttpClienteListMode=${cliente},isLocalOnlyMode=false,erpBackendMode='http';
      export const getHttpProdutoApi=()=>({
        listCatalogPage:async ({offset,search,signal})=>{
          window.listReads=(window.listReads||0)+1;
          if(window.pauseList) await new Promise(resolve=>{window.releaseList=resolve;});
          const company=window.company||'Grupo';
          if(window.pendingCompanyContext)throw Error('REQUEST_BEFORE_CONTEXT');
          if(company==='CPA'&&window.holdCpa) {
            window.cpaSignal=signal;
            await new Promise(resolve=>{window.releaseCpa=resolve;});
            return {data:[{id:'late',codigo:'002',descricao:'CPA-LATE-RESPONSE'}],meta:{total:1,hasMore:false}};
          }
          return {data:[{id:'p',codigo:'001',descricao:company+'-page-'+offset+(search||''),unidade_medida:'KG',grupo_legado:'CL-001'}],
            meta:{total:search?1:21,hasMore:offset===0&&!search}};
        }
      });
      export const base44={entities:{},functions:{invoke:async()=>{throw Error('LEGACY_LIST');}}};
      export async function listHttpClientePage(payload,signal){
        if(!${cliente}||!(signal instanceof AbortSignal))throw Error('MISSING_NATIVE_ABORT_SIGNAL');
        window.listReads=(window.listReads||0)+1;
        if(window.pauseList) await new Promise(resolve=>{window.releaseList=resolve;});
        const company=window.company||'Grupo';
        if(company==='CPA'&&window.holdCpa) {
          window.cpaSignal=signal;
          await new Promise(resolve=>{window.releaseCpa=resolve;});
          return {data:[{id:'late',codigo:'002',nome:'CPA-LATE-RESPONSE'}],meta:{total:1,hasMore:false}};
        }
        const search=payload.search;
        if(search==='falha')throw Error('HTTP_FAILED');
        return {data: search==='zero' ? [] : [{id:'c',codigo:'001',nome:company+'-page-'+payload.skip+(search||'')}],
          meta:{total:search==='zero'?0:search?1:21,hasMore:payload.skip===0&&!search}};
      }`,
    useContextoVisual: `export const useContextoVisual=()=>({empresaAtual:{id:window.company},grupoAtual:{id:'group'},empresasDoGrupo:[],filterInContext:async()=>[]});`,
    usePermissions: `export default()=>({hasPermission:()=>true,hasPermissionKey:()=>true,canView:()=>true,canCreate:()=>true,canEdit:()=>true,canDelete:()=>true});`,
    useEntityCounts: `export default names=>{if(names.length&&!${cliente})throw Error('LEGACY_COUNTS');return{counts:${cliente}?{Cliente:15972}:{}};};`,
    useWindow: `export const useWindow=()=>({openWindow:()=>{throw Error('LEGACY_FORM');}});`,
    useClienteCadastroNavigation: `export default()=>({});`,
    erpHttpSession: `export const HTTP_CONTEXT_CHANGED='fixture-context';
      export const readErpHttpSession=()=>({groupId:'group',empresaId:window.pendingCompanyContext?'CPA':window.company,actorId:'actor',token:'synthetic'});`,
    httpApiClient: `export const createHttpApiClient=()=>({
      preparedEntities:{Produto:{listCatalogPage:async ({search})=>({data:search==='SKU-03'?
        [{id:'novo',codigo:'SKU-03',descricao:'Produto mestre',ativo:true,unidade_medida_id:'mestre-KG'}]:[]})}},
      tabelasPreco:{
      get:async id=>({id,codigo:'000842',codigo_tabela_legado:'001',nome:window.savedPrice?.nome || 'Cabeçalho oficial'}),
      update:async (id,body)=>{window.savedPrice={id,...body};},
      listItens:async (id,{offset})=>{
        const first={id,produto_id:'id-'+offset,produto_descricao:'produto-'+offset,unidade_medida_id:'unidade',unidade_sigla:'KG',preco:window.savedPrice?.itens?.atualizar?.[0]?.preco || '19.00'};
        const extra={...first,id:'extra',produto_descricao:'produto-inativar'};
        return {data:offset===0&&!window.savedPrice?.itens?.inativar?.includes('extra')?[first,extra]:[first],meta:{hasMore:offset===0}};
      },
      list:async ({offset,search},{signal})=>{
        if(!window.company||!(signal instanceof AbortSignal))throw Error('INVALID_PRICE_CONTEXT');
        return {data:[{id:'price',codigo:'000842',codigo_tabela_legado:'001',nome:window.company+'-page-'+offset+(search||''),ativo:true}],
          meta:{total:search?1:21,hasMore:offset===0&&!search}};
      }
    }});
    export const fornecedorReadApi={
      list:async ({offset,search})=>{
        window.listReads=(window.listReads||0)+1;
        if(window.pauseList) await new Promise(resolve=>{window.releaseList=resolve;});
        return {items:[{id:'f',codigo:'001',nome:window.company+'-page-'+offset+(search||''),status:'Ativo'}],hasMore:offset===0};
      },
      get:async()=>({codigo:'001',razao_social:'Detalhe oficial'})};`,
    empty: `export default()=>null;`,
  };
  const bundle = await build({ stdin: { loader: 'jsx', resolveDir: process.cwd(), contents: `
    import React from 'react';
    import {createRoot} from 'react-dom/client';
    import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
    import Grid from './src/components/cadastros/${produto ? 'VisualizadorProdutos' : 'VisualizadorUniversalEntidadeV24'}.jsx';
    window.company='CPA';
    const root=document.getElementById('root'), next=()=>root.querySelector('[data-action="Cadastros.${entity}.proxima-pagina"]');
    const wait=async condition=>{for(let n=0;n<200;n++){if(condition())return;await new Promise(r=>setTimeout(r,20));}throw Error('EXPECTED_UI_STATE');};
    const report=result=>fetch('/result',{method:'POST',body:JSON.stringify(result)});
    window.addEventListener('error',e=>report({error:e.message}));
    const reactRoot=createRoot(root), queryClient=new QueryClient();
    const mount=()=>reactRoot.render(<QueryClientProvider client={queryClient}><Grid nomeEntidade="${entity}"/></QueryClientProvider>);
    const firstStarted=performance.now();
    mount();
    let reopenMetrics;
    const clickNextDuringSearch=()=>{
      const button=next();
      if(!button || button.disabled) throw Error('PAGE_TWO_NOT_AVAILABLE_DURING_SEARCH');
      let clicked=false;
      button.addEventListener('click',()=>{clicked=true;},{once:true});
      button.click();
      if(!clicked) throw Error('PAGE_TWO_CLICK_NOT_DISPATCHED');
    };
    const proveLateCpaDiscarded=async()=>{
        window.holdCpa=true;
        window.company='CPA';window.dispatchEvent(new Event('fixture-context'));
        await wait(()=>window.releaseCpa);
        window.company='3Z';window.dispatchEvent(new Event('fixture-context'));
        await wait(()=>window.cpaSignal?.aborted&&root.textContent.includes('3Z-page-0'));
        let leaked=false;
        const observer=new MutationObserver(()=>{leaked||=root.textContent.includes('CPA-LATE-RESPONSE');});
        observer.observe(root,{childList:true,subtree:true,characterData:true});
        window.releaseCpa();
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        observer.disconnect();
        if(leaked||!root.textContent.includes('3Z-page-0'))throw Error('LATE_COMPANY_RESPONSE');
    };
    (async()=>{
      await wait(()=>root.textContent.includes('CPA-page-0'));
      if (!${preco}) {
        const firstMs=performance.now()-firstStarted;
        const firstCalls=window.listReads;
        reactRoot.render(null);
        await wait(()=>!root.firstChild);
        window.pauseList=true;
        const reopenStarted=performance.now();
        mount();
        await wait(()=>window.releaseList||root.textContent.includes('CPA-page-0'));
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const cachedBeforeRefetch=root.textContent.includes('CPA-page-0');
        const reopenCalls=window.listReads-firstCalls;
        window.pauseList=false;
        window.releaseList?.();
        await wait(()=>root.textContent.includes('CPA-page-0'));
        if(firstCalls!==1||reopenCalls>1) throw Error('REOPEN_READ_COUNT');
        reopenMetrics={firstMs,reopenMs:performance.now()-reopenStarted,firstCalls,reopenCalls,cachedBeforeRefetch};
      }
      if (${produto}) {
        for (const value of ['Unidade', 'Classificação', 'KG', 'CL-001', '001']) {
          if (!root.textContent.includes(value)) throw Error('MISSING_COLUMN_VALUE:' + value);
        }
      }
      if (${cliente}) {
        if (!root.textContent.includes('21 total') || next().disabled) throw Error('PAGE_META_NOT_USED');
        next().click();
        await wait(()=>root.textContent.includes('CPA-page-20')&&next().disabled);
        await new Promise(resolve=>setTimeout(resolve,450));
        if(!root.textContent.includes('CPA-page-20')) throw Error('INITIAL_SEARCH_TIMER_RESET_PAGE');
        window.company='3Z';window.dispatchEvent(new Event('fixture-context'));
        await wait(()=>root.textContent.includes('3Z-page-0'));
        if(root.textContent.includes('CPA-page-'))throw Error('STALE_COMPANY');
        await proveLateCpaDiscarded();
        const search=root.querySelector('input[placeholder*="Buscar"]');
        const fill=value=>{
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(search,value);
          search.dispatchEvent(new Event('input',{bubbles:true}));
        };
        fill('001');
        clickNextDuringSearch();
        await wait(()=>root.textContent.includes('3Z-page-0001')&&root.textContent.includes('1 total')&&next().disabled);
        fill('zero');
        await wait(()=>root.querySelector('[data-fonte-estado="busca-vazia"]')&&root.textContent.includes('0 total'));
        fill('falha');
        await wait(()=>root.querySelector('[data-fonte-estado="erro-api"]')&&root.textContent.includes('total indisponível'));
        await report({ok:true,reopenMetrics});
        return;
      }
      const writes=root.querySelectorAll('[data-action="Cadastros.${entity}.criar"],[data-action="Cadastros.${entity}.editar"],[data-action="Cadastros.${entity}.excluir"]');
      if([...writes].some(button=>!button.disabled))throw Error('LEGACY_WRITE_ENABLED');
      next().click();
      await wait(()=>root.textContent.includes('CPA-page-20')&&next().disabled);
      if (${produto}) {
        if (!root.textContent.includes('21 total')) throw Error('TOTAL_NOT_FROM_API');
        window.company=null;window.dispatchEvent(new Event('fixture-context'));
        await wait(()=>root.textContent.includes('Grupo-page-0'));
      } else if (${preco}) {
        const cells=[...root.querySelectorAll('td')].map(cell=>cell.textContent.trim());
        if(!cells.includes('000842')||!cells.includes('001'))throw Error('LEGACY_CODE_NOT_VISIBLE');

        root.querySelector('[aria-label="Visualizar tabela de preço"]').click();
        await wait(()=>document.body.textContent.includes('Cabeçalho oficial')&&document.body.textContent.includes('produto-0')&&document.body.textContent.includes('KG'));
        if(!document.body.textContent.includes('Código legado: 001'))throw Error('LEGACY_CODE_NOT_VISIBLE_IN_DETAIL');
        const detailNext=[...document.querySelectorAll('[role="dialog"] button')].find(button=>button.textContent==='Próxima');
        const dialog=document.querySelector('[role="dialog"]');
        dialog.querySelector('[name="nome"]').value='Tabela atualizada';
        dialog.querySelector('[aria-label="Preço de produto-0"]').value='21,500001';
        dialog.querySelector('[aria-label="Inativar produto-inativar"]').click();
        const lookup=dialog.querySelector('fieldset input');
        lookup.value='SKU-03';
        lookup.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
        await wait(()=>dialog.textContent.includes('Produto mestre'));
        dialog.querySelector('[name="novo-produto"]').value='novo';
        dialog.querySelector('[name="novo-preco"]').value='35,90';
        dialog.querySelector('[type="submit"]').click();
        await wait(()=>dialog.textContent.includes('Alterações salvas.')&&dialog.textContent.includes('Tabela atualizada'));
        if(window.savedPrice?.itens?.atualizar?.[0]?.preco!=='21.500001')throw Error('PRICE_DELTA_NOT_SENT');
        if(window.savedPrice?.itens?.inativar?.[0]!=='extra'||dialog.textContent.includes('produto-inativar'))throw Error('PRICE_INACTIVATION_NOT_CONFIRMED');
        const added=window.savedPrice?.itens?.criar?.[0];
        if(added?.produto_id!=='novo'||added?.unidade_medida_id!=='mestre-KG'||added?.preco!=='35.90')throw Error('PRICE_ITEM_MASTER_IDS_NOT_SENT');
        detailNext.click();
        await wait(()=>document.body.textContent.includes('produto-20'));

        if (!root.textContent.includes('21 total')) throw Error('TOTAL_NOT_FROM_API');
        window.company=null;window.dispatchEvent(new Event('fixture-context'));
        await wait(()=>root.textContent.includes('Selecione uma Empresa para consultar preços oficiais.'));
        if(root.textContent.includes('CPA-page-')||document.querySelector('[role="dialog"]'))throw Error('STALE_COMPANY');
      } else {
        root.querySelector('[aria-label="Visualizar fornecedor"]').click();
        await wait(()=>document.body.textContent.includes('Detalhe oficial'));
      }
      window.pendingCompanyContext=${produto};
      window.company='3Z';window.dispatchEvent(new Event('fixture-context'));
      if (${produto}) {
        await wait(()=>root.querySelector('[data-fonte-estado="aguardando-contexto"]'));
        if(root.querySelector('[data-fonte-estado="lista-vazia"]') || root.textContent.includes('Grupo-page-0'))throw Error('PENDING_CONTEXT_DISPLAY');
        window.pendingCompanyContext=false;
        window.dispatchEvent(new Event('fixture-context'));
      }
      await wait(()=>root.textContent.includes('3Z-page-0')&&!document.body.textContent.includes('Detalhe oficial'));
      if(root.textContent.includes('CPA-page-'))throw Error('STALE_COMPANY');
      const search=root.querySelector('input[placeholder*="Buscar"]');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(search,'001');
      search.dispatchEvent(new Event('input',{bubbles:true}));
      if (${produto}) clickNextDuringSearch();
      await wait(()=>root.textContent.includes('3Z-page-0001'));
      if (${produto}) {
        await proveLateCpaDiscarded();
      }
      await report({ok:true,...(reopenMetrics?{reopenMetrics}:{})});
    })().catch(e=>report({error:e.message}));
  ` }, bundle: true, write: false, format: 'iife', platform: 'browser',
  define: { 'import.meta.env': '{"VITE_ERP_HTTP_FORNECEDOR_READ":"true","VITE_ERP_HTTP_TABELA_PRECO_READ":"true","VITE_ERP_HTTP_TABELA_PRECO_WRITE":"true"}' },
  plugins: [{ name: 'fornecedor-fixture', setup(b) {
    b.onResolve({ filter: /(?:^|\/)(base44Client|useContextoVisual|usePermissions|useEntityCounts|useWindow|useClienteCadastroNavigation|erpHttpSession|httpApiClient)(?:\.[\w]+)?$/ }, ({ path }) =>
      ({ namespace: 'fixture', path: path.split('/').pop().split('.')[0] }));
    b.onResolve({ filter: /(?:ProdutoFormV22_Completo|CadastroClienteCompleto|CadastroFornecedorCompleto|DetalhesCliente|TransportadoraForm|ColaboradorForm|RepresentanteFormCompleto|ContatoB2BForm|SegmentoClienteForm|RegiaoAtendimentoForm)$/ }, () =>
      ({ namespace: 'fixture', path: 'empty' }));
    b.onLoad({ filter: /.*/, namespace: 'fixture' }, ({ path }) => ({ contents: modules[path], loader: 'js' }));
  } }] });
  let complete;
  const result = new Promise(resolve => { complete = resolve; });
  const server = createServer((req, res) => {
    if (req.url === '/result') {
      let raw = '';
      req.on('data', part => { raw += part; });
      req.on('end', () => { res.end(); complete(JSON.parse(raw)); });
    } else if (req.url === '/bundle.js') {
      res.setHeader('Content-Type', 'application/javascript');
      res.end(bundle.outputFiles[0].contents);
    } else res.end('<!doctype html><div id="root"></div><script src="/bundle.js"></script>');
  });
  const profile = await mkdtemp(join(tmpdir(), 'erp-fornecedor-browser-'));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const child = spawn(binary, ['--headless', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--user-data-dir=' + profile, 'http://127.0.0.1:' + server.address().port], { stdio: 'ignore', windowsHide: true });
  child.on('error', error => complete({ error: error.code }));
  const timer = setTimeout(() => complete({ error: 'FORNECEDOR_BROWSER_TIMEOUT' }), 20000);
  try {
    const observed = await result;
    if (!preco) {
      assert.equal(observed.ok, true, JSON.stringify(observed));
      assert.equal(observed.reopenMetrics.firstCalls, 1);
      assert.ok(observed.reopenMetrics.reopenCalls <= 1);
      console.log(JSON.stringify({ entity, ...observed.reopenMetrics }));
    } else {
      assert.deepEqual(observed, { ok: true });
    }
  } finally {
    clearTimeout(timer);
    if (child.pid && child.exitCode === null && child.signalCode === null) {
      const exited = new Promise(resolve => child.once('exit', resolve));
      child.kill();
      await exited;
    }
    await new Promise(resolve => server.close(resolve));
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});
}
