import { validarSegregacaoAntesDeSalvar } from '../src/components/sistema/central-perfis-acesso/segregacaoPerfil.js';
import { confirmarPerfilSalvo } from '../src/components/sistema/central-perfis-acesso/perfilSaveReceipt.js';
import {producerPresentationRemainder} from './helpers/producerPresentationRemainder.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import crypto from 'node:crypto';
import {PERFIL_FORM_DEFAULT,buildPerfilFormSubmitPayload,buildPerfilRbacPayload,buildPerfilCardInfo,buildPerfilSaveBlock,countPermissoesTotal} from '../src/components/sistema/central-perfis-acesso/rbacScopeUtils.js';

const utils='src/components/sistema/central-perfis-acesso/rbacScopeUtils.js';
const central='src/components/sistema/CentralPerfisAcesso.jsx';
for(const [file,hash] of [
  [utils,'bb920d90f7d2c67916ee89fd35b20f6f1b0f0cb9ffaa2ffecb8bc55c2229520e'],
  [central,'540b21116e935cc941819b61ae77c778757b84a564d77011dc75fa0d04205444'],
])test(`${file}: executable runtime matches the reviewed revision`,()=>{
  const emitted=ts.transpileModule(producerPresentationRemainder(file,fs.readFileSync(file,'utf8')),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.React,removeComments:true}}).outputText;
  assert.equal(crypto.createHash('sha256').update(emitted).digest('hex'),hash);
});

function command(){
  const ast=ts.createSourceFile(central,fs.readFileSync(central,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX);let fn;
  function visit(node){
    if(ts.isVariableDeclaration(node)&&node.name.getText(ast)==='salvarPerfilMutation'){
      assert.equal(fn,undefined);fn=node.initializer.arguments[0].properties.find(p=>p.name?.getText(ast)==='mutationFn').initializer;
    }
    ts.forEachChild(node,visit);
  }
  visit(ast);assert.ok(fn);return {ast,fn};
}
function bind(deps){const {ast,fn}=command();return new Function(...Object.keys(deps),`return (${fn.getText(ast)});`)(...Object.values(deps));}

test('actual profile command type preserves optional defaults and extensions, rejects malformed known fields',()=>{
  const filename=path.resolve('src/components/sistema/synthetic-profile-command.js');
  const {ast,fn}=command();
  let source=`import {useMutation} from '@tanstack/react-query';\nconst command=useMutation({mutationFn:async (${fn.parameters[0].getFullText(ast)})=>{}});\n`;
  for(const good of ['{}',"{nome_perfil:'Synthetic',ativo:false,custom:{value:1}}","{permissoes:{Sistema:{'Controle de Acesso':['visualizar']}},setores_permitidos:['synthetic-sector']}"])source+=`command.mutate(${good});\n`;
  const negatives=["{nome_perfil:123}","{ativo:'false'}","{permissoes:{Sistema:{Acesso:true}}}","{setores_permitidos:[123]}",'123'];
  const firstNegative=source.split('\n').length-1;
  for(const bad of negatives)source+=`command.mutate(${bad});\n`;
  const options={allowJs:true,checkJs:true,noEmit:true,target:ts.ScriptTarget.ESNext,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,skipLibCheck:true};
  const host=ts.createCompilerHost(options),read=host.readFile;
  host.readFile=file=>path.resolve(file)===filename?source:read(file);
  const errors=ts.createProgram([filename],options,host).getSemanticDiagnostics().filter(e=>e.file&&path.resolve(e.file.fileName)===filename);
  assert.equal(errors.length,negatives.length,JSON.stringify(errors.map(e=>ts.flattenDiagnosticMessageText(e.messageText,'\n'))));
  assert.deepEqual(errors.map(e=>e.file.getLineAndCharacterOfPosition(e.start).line),negatives.map((_,i)=>firstNegative+i));
  assert.ok(errors.every(e=>[2322,2345].includes(e.code)));
});

test('profile submit and RBAC payload retain exact fields, permission actions and group/company stamps',()=>{
  for(const scope of ['grupo','empresa']){
    const input={...PERFIL_FORM_DEFAULT,nome_perfil:'Synthetic',escopo_acesso:'grupo_empresa',setores_permitidos:['synthetic-sector'],custom:7,
      permissoes:{Sistema:{'Controle de Acesso':['visualizar','editar']}},group_id:'synthetic-other',grupo_id:'synthetic-other'};
    const form=buildPerfilFormSubmitPayload({formPerfil:input,grupoAtivoId:'synthetic-group',empresaAtivaId:'synthetic-a'});
    assert.equal(form.custom,7);assert.equal(form.permissoes,input.permissoes);assert.equal(form.acesso_grupo,true);assert.equal(form.acesso_empresas,true);
    assert.deepEqual(form.departamentos_permitidos,input.setores_permitidos);
    const row=buildPerfilRbacPayload({data:form,contexto:scope,contextoValido:true,grupoAtivoId:'synthetic-group',empresaAtivaId:'synthetic-a',empresasGrupoIds:['synthetic-a','synthetic-b']});
    assert.equal(row.group_id,'synthetic-group');assert.equal(row.grupo_id,'synthetic-group');assert.equal(row.empresa_id,'synthetic-a');
    assert.equal(row.permissoes,input.permissoes);assert.equal(row.custom,7);
    assert.equal(row.contexto_valido,true);
    if(scope==='grupo')assert.deepEqual(row.empresas_grupo_ids,['synthetic-a','synthetic-b']);
    else assert.ok(!Object.hasOwn(row,'empresas_grupo_ids'));
  }
  assert.equal(buildPerfilFormSubmitPayload({}).acesso_grupo,false);
  assert.equal(buildPerfilRbacPayload({contexto:'empresa',contextoValido:false}).contexto_valido,false);
});

test('profile card preserves default rendering, exact action counts and linked-user identity',()=>{
  assert.deepEqual(buildPerfilCardInfo({}),{permissoesTotal:0,usuariosVinculados:[],usuariosVinculadosTotal:0,ativo:true,nome:'Perfil'});
  const users=[{perfil_acesso_id:'synthetic-profile'},{perfil_acesso_id:'synthetic-other'}];
  const card=buildPerfilCardInfo({perfil:{id:'synthetic-profile',nome:'Synthetic',ativo:false,permissoes:{Sistema:{Acesso:['visualizar','editar']}}},usuarios:users});
  assert.equal(card.permissoesTotal,2);assert.equal(card.ativo,false);assert.equal(card.nome,'Synthetic');assert.deepEqual(card.usuariosVinculados,[users[0]]);
});

function deps(overrides={}){
  const writes=[],audits=[];
  return {writes,audits,bindings:{perfilAberto:null,contexto:'empresa',contextoValido:true,podeCriarPerfil:true,podeEditarPerfil:true,
    grupoAtivoId:'synthetic-group',empresaAtivaId:'synthetic-a',empresasGrupoIds:['synthetic-a'],
    buildPerfilSaveBlock,buildPerfilRbacPayload,countPermissoesTotal,confirmarPerfilSalvo,validarSegregacaoAntesDeSalvar,
    perfis:[{id:'synthetic-profile'}],perfilGravavelNoContexto:perfil=>!!perfil,
    auditarPerfil:async p=>audits.push(p),createInContext:async(...args)=>{writes.push(['create',...args]);return {id:'synthetic-profile'};},
    updateInContext:async(...args)=>{writes.push(['update',...args]);return {id:'synthetic-profile'};},...overrides}};
}

test('actual profile save command keeps context/create/edit denials and records blocked audit before rejecting',async()=>{
  for(const override of [{contextoValido:false},{podeCriarPerfil:false},{perfilAberto:{id:'synthetic-profile'},podeEditarPerfil:false}]){
    const {writes,audits,bindings}=deps(override);
    await assert.rejects(bind(bindings)({nome_perfil:'Synthetic'}));assert.equal(writes.length,0);assert.equal(audits.length,1);assert.equal(audits[0].sucesso,false);
  }
});

test('actual profile save preserves create/edit/new-record ownership, payload and success audit',async()=>{
  for(const profile of [null,{id:'synthetic-profile'},{id:'synthetic-profile',novo:true}]){
    const {writes,audits,bindings}=deps({perfilAberto:profile});
    const input={nome_perfil:'Synthetic',escopo_acesso:'empresa',permissoes:{Sistema:{Acesso:['visualizar']}},custom:9};
    assert.deepEqual(await bind(bindings)(input),{id:'synthetic-profile'});
    assert.equal(writes.length,1);assert.equal(writes[0][0],!profile||profile.novo?'create':'update');
    const payload=writes[0].at(-1);assert.equal(payload.empresa_id,'synthetic-a');assert.equal(payload.group_id,'synthetic-group');assert.equal(payload.custom,9);
    assert.equal(payload.permissoes,input.permissoes);assert.equal(audits.length,1);assert.equal(audits[0].sucesso,true);assert.equal(audits[0].dadosNovos.permissoes_total,1);
  }
});

test('actual profile save propagates failed writes and audit errors without claiming transactional rollback',async()=>{
  const write=deps({createInContext:async()=>{throw new Error('synthetic write failure');}});
  await assert.rejects(bind(write.bindings)({}),/synthetic write failure/);assert.equal(write.audits.length,0);
  const audit=deps({auditarPerfil:async()=>{throw new Error('synthetic audit failure');}});
  await assert.rejects(bind(audit.bindings)({}),/synthetic audit failure/);assert.equal(audit.writes.length,1);
});

test('profile center uses scoped parent lists and requires explicit read and edit permissions', () => {
 const source = fs.readFileSync(central, 'utf8');
 const panel = fs.readFileSync('src/components/administracao-sistema/gestao-acessos/GestaoAcessosIndex.jsx', 'utf8');
 assert.match(panel, /<CentralPerfisAcesso key=\{scopeKey\} perfis=\{perfis\} usuarios=\{usuariosNoEscopo\}/);
 assert.doesNotMatch(source, /\.entities\.(?:User|PerfilAcesso)\.list|\bisAdmin\(/);
 const start = source.indexOf('  const podeVer =');
 const end = source.indexOf('  const auditarPerfil', start);
 assert.ok(start >= 0 && end > start);
 const build = new Function('contextoValido', 'hasPermission', 'perfisDoPainel', 'usuariosDoPainel',
  source.slice(start, end) + '\nreturn [podeEditarPerfil, perfis, usuarios];');
 assert.deepEqual(build(true, () => false, ['profile'], ['user']), [false, [], []]);
 assert.deepEqual(build(true, (_module, _section, action) => action === 'visualizar', ['profile'], ['user']),
  [false, ['profile'], ['user']]);
 assert.deepEqual(build(true, () => true, ['profile'], ['user']), [true, ['profile'], ['user']]);
});

test('users tab reuses the authorized panel lists and refreshes the shared users query', () => {
 const root = 'src/components/administracao-sistema/gestao-acessos';
 const panel = fs.readFileSync(`${root}/GestaoAcessosIndex.jsx`, 'utf8');
 const users = fs.readFileSync(`${root}/UsuariosTab.jsx`, 'utf8');
 assert.match(panel, /<UsuariosTab key=\{scopeKey\} usuarios=\{usuariosNoEscopo\} perfis=\{perfis\} empresas=\{empresas\}/);
 assert.match(panel, /role="alert">Falha ao carregar os dados da Gestão de Acessos/);
 assert.doesNotMatch(users, /\buseQuery\(|\.entities\.(?:User|PerfilAcesso)\.list/);
 assert.match(users, /invalidateQueries\(\{ queryKey: \["usuarios", scopeKey\]/);
});

test('advanced user editor rejects assigning an inactive or missing profile', async () => {
 const source = fs.readFileSync('src/components/sistema/GestaoUsuariosAvancada.jsx', 'utf8');
 const start = source.indexOf('    mutationFn: async (data) => {');
 const end = source.indexOf('      const escopoOriginal', start);
 assert.ok(start >= 0 && end > start);
 const check = new Function('contextoValido', 'canEdit', 'perfis', 'usuario',
  'return ({' + source.slice(start, end) + '\nreturn perfilSelecionado; }}).mutationFn;');
 const validate = check(true, true, [{ id: 'inactive', ativo: false }, { id: 'active', ativo: true }], { perfil_acesso_id: 'legacy' });
 await assert.rejects(validate({ perfil_acesso_id: 'inactive' }), /perfil ativo disponível/);
 await assert.rejects(validate({ perfil_acesso_id: 'missing' }), /perfil ativo disponível/);
 assert.equal((await validate({ perfil_acesso_id: 'active' })).id, 'active');
 await assert.doesNotReject(validate({ perfil_acesso_id: 'legacy' }));
 assert.match(source, /canEdit = false/);
});

test('advanced user editor requires explicit company links for group-level company access', () => {
 const source = fs.readFileSync('src/components/sistema/GestaoUsuariosAvancada.jsx', 'utf8');
 const start = source.indexOf('  const resolveEmpresasVinculadas =');
 const end = source.indexOf('  /** @param {Partial<UserRecord>', start);
 assert.ok(start >= 0 && end > start);
 const build = new Function('contexto', 'empresaAtual', 'usuario', 'normalizeEmpresaIds', source.slice(start, end) + '\nreturn resolveEmpresasVinculadas;');
 const options = { escopoAcesso: 'grupo_empresa', empresasPermitidas: new Set(['a', 'b']), acessoEmpresas: true };
 const group = build('grupo', null, {}, ids => ids ?? []);
 assert.throws(() => group({ ...options, empresasSelecionadas: [] }), /Selecione explicitamente/);
 assert.throws(() => group({ ...options, empresasSelecionadas: ['a', 'outra'] }), /empresa indisponível/);
 assert.deepEqual(group({ ...options, empresasSelecionadas: ['a'] }), ['a']);
 assert.deepEqual(group({ ...options, empresasSelecionadas: [], acessoEmpresas: false }), []);
 const company = build('empresa', { id: 'a' }, {}, ids => ids ?? []);
 assert.deepEqual(company({ ...options, escopoAcesso: 'empresa', empresasSelecionadas: [] }), ['a']);
 const existing = build('empresa', { id: 'a' }, { empresas_vinculadas: ['a', 'preservada'] }, ids => ids ?? []);
 const scoped = { ...options, empresasPermitidas: new Set(['a']) };
 assert.deepEqual(existing({ ...scoped, empresasSelecionadas: ['a'] }), ['a', 'preservada']);
 assert.throws(() => existing({ ...scoped, empresasSelecionadas: ['a', 'nova'] }), /empresa indisponível/);
 assert.throws(() => existing({ ...scoped, empresasSelecionadas: [], acessoEmpresas: false }), /todas as empresas vinculadas/);
});

test('company context cannot change the global access type in the user editor', async () => {
 const source = fs.readFileSync('src/components/sistema/GestaoUsuariosAvancada.jsx', 'utf8');
 const start = source.indexOf('    mutationFn: async (data) => {');
 const end = source.indexOf('      const acessoGrupo', start);
 assert.ok(start >= 0 && end > start);
 const check = new Function('contextoValido', 'canEdit', 'perfis', 'usuario', 'contexto',
  'return ({' + source.slice(start, end) + '\nreturn escopoAcesso; }}).mutationFn;');
 const user = { nivel_acesso_contexto: 'empresa' };
 const company = check(true, true, [], user, 'empresa');
 const group = check(true, true, [], user, 'grupo');
 await assert.rejects(company({ nivel_acesso_contexto: 'grupo_empresa' }), /contexto do grupo/);
 assert.equal(await company({ nivel_acesso_contexto: 'empresa' }), 'empresa');
 assert.equal(await group({ nivel_acesso_contexto: 'grupo_empresa' }), 'grupo_empresa');
 assert.match(source, /contexto === "grupo" \? \{ acesso_grupo: acessoGrupo, propagacao_grupo_empresas:/);
});

test('Gestão de Acessos sincroniza novos links com o painel já aberto', () => {
  const file = 'src/components/administracao-sistema/gestao-acessos/GestaoAcessosIndex.jsx';
  const source = fs.readFileSync(file, 'utf8');
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  const resolver = tree.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'resolveAccessTab');
  const declarations = source.slice(source.indexOf('  const { search, state } = useLocation();'), source.indexOf('  const { groupId, empresaId'));
  const renderTab = new Function('useLocation', 'useNavigate', 'useState', 'React', resolver.getText(tree) + '\n' + declarations);
  let tab;
  let previousDeps = [];
  const render = search => {
    renderTab(() => ({ search }), () => {}, initial => {
      tab ??= initial;
      return [tab, next => { tab = next; }];
    }, { useLayoutEffect(effect, deps) {
      if (deps.some((value, index) => value !== previousDeps[index])) effect();
      previousDeps = deps;
    } });
    return tab;
  };
  assert.equal(render('?tab=usuarios'), 'usuarios');
  assert.equal(render('?tab=acessos&acesso=sod'), 'sod');
  assert.equal(render('?tab=acessos&acesso=outro'), 'perfis');
  assert.equal(render('?tab=acessos&acesso=relatorios'), 'relatorios');
});

test('seleção de aba mantém o estado, o fragmento e outros parâmetros da rota', () => {
  const source = fs.readFileSync('src/components/administracao-sistema/gestao-acessos/GestaoAcessosIndex.jsx', 'utf8');
  const tree = ts.createSourceFile('GestaoAcessosIndex.jsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  const component = tree.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'GestaoAcessosIndex');
  const handler = component.body.statements.flatMap(node => node.declarationList?.declarations ?? [])
    .find(node => node.name.getText(tree) === 'handleTabChange');
  const bind = new Function('window', 'setTab', 'navigate', 'state', 'auditarGestaoAcessos', 'contextoValido', 'tab',
    'return ' + handler.initializer.getText(tree));
  const calls = [];
  const state = { origem: 'atalho' };
  bind({ location: { href: 'http://localhost/Admin?tab=usuarios&origem=menu#painel' } },
    () => {}, (...args) => calls.push(args), state, () => {}, true, 'usuarios')('sod');
  assert.deepEqual(calls, [[
    { search: '?tab=acessos&origem=menu&acesso=sod', hash: '#painel' },
    { replace: true, state, preventScrollReset: true },
  ]]);
});

test('Gestão de Acessos validates all panel lists before rendering and guards direct refetches', async () => {
 const file = 'src/components/administracao-sistema/gestao-acessos/GestaoAcessosIndex.jsx';
 const source = fs.readFileSync(file, 'utf8');
 const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
 const declarations = {};
 function visit(node) {
  if (ts.isVariableDeclaration(node)) declarations[node.name.getText(ast)] = node.initializer?.getText(ast);
  ts.forEachChild(node, visit);
 }
 visit(ast);
 const createReader = new Function('podeConsultar', 'filterInContext', `return (${declarations.consultarLista});`);
 const names = ['consultaPerfis', 'consultaUsuarios', 'consultaEmpresas'];
 names.forEach(name => assert.match(declarations[name], /consultarLista\(/));

 let called = 0;
 const denied = createReader(false, async () => { called += 1; });
 await assert.rejects(denied('User', 'full_name'), /indisponível/);
 assert.equal(called, 0);

 for (const response of [{ data: [] }, null, [null], ['invalid'], [[]]]) {
  const read = createReader(true, async () => response);
  await assert.rejects(read('PerfilAcesso', '-updated_date'), /dados inválidos/);
 }
 const records = [{ id: 'company-test' }];
 const read = createReader(true, async (...args) => {
  assert.deepEqual(args, ['Empresa', {}, 'nome_fantasia', 500]);
  return records;
 });
 assert.equal(await read('Empresa', 'nome_fantasia'), records);
 assert.deepEqual(await createReader(true, async () => [])('User', 'full_name'), []);
});

test('edição de acesso exige confirmação do usuário antes de auditar sucesso', async () => {
  const source = fs.readFileSync('src/components/sistema/GestaoUsuariosAvancada.jsx', 'utf8');
  const start = source.indexOf("      const result = await updateInContext('User'");
  const end = source.indexOf('      return result;', start) + '      return result;'.length;
  assert.ok(start >= 0 && end > start);
  const confirm = new Function('updateInContext', 'usuario', 'payload', 'auditarAlteracaoUsuario', 'auditSnapshot', 'antes',
    'return (async () => {' + source.slice(start, end) + '})();');
  let audits = 0;
  const run = (result) => confirm(async () => result, { id: 'user-a' }, {}, async () => { audits++; }, x => x, {});
  await assert.rejects(run(null), /não confirmou/);
  await assert.rejects(run({ id: 'user-b' }), /não confirmou/);
  assert.equal(audits, 0);
  assert.deepEqual(await run({ id: 'user-a' }), { id: 'user-a' });
  assert.equal(audits, 1);
});

test('save rejects missing or mismatched profile confirmations before auditing', async () => {
  for (const override of [
    { createInContext: async () => null },
    { perfilAberto: { id: 'synthetic-profile' }, updateInContext: async () => ({ id: 'other-profile' }) },
  ]) {
    const { bindings, audits } = deps(override);
    await assert.rejects(bind(bindings)({ nome_perfil: 'Synthetic' }), /não confirmou/);
    assert.equal(audits.length, 0);
  }
});

test('profile deletion checks current panel records and suppresses stale feedback', async () => {
 const source = fs.readFileSync(central, 'utf8');
 const start = source.indexOf('  const excluirPerfilMutation =');
 const end = source.indexOf('  const resetForm', start);
 assert.ok(start >= 0 && end > start);
 const events = [];
 const revision = { current: 0 };
 const build = new Function('useMutation','buildPerfilDeleteBlock','contexto','contextoValido',
  'podeExcluirPerfil','auditarPerfil','perfis','usuarios','deleteInContext','queryClient','scopeKey','toast',
  'revisaoExclusao','exclusaoPendente','perfilGravavelNoContexto', source.slice(start,end) + '\nreturn excluirPerfilMutation;');
 const command = (usuarios) => build(x => x, () => null, 'empresa', true, true,
  async () => events.push('audit'), [{ id: 'p' }], usuarios, async () => events.push('delete'),
  { invalidateQueries: ({ queryKey }) => events.push(queryKey) }, 'a',
  { success: () => events.push('success'), error: () => events.push('error') }, revision, { current: true }, (perfil) => perfil?.id === 'p');
 await assert.rejects(command([{ perfil_acesso_id: 'p' }]).mutationFn('p'), /não está disponível/);
 await assert.rejects(command([]).mutationFn('fora'), /não está disponível/);
 assert.deepEqual(events, []);
 const operation = command([]);
 const origin = operation.onMutate();
 await operation.mutationFn('p');
 revision.current++;
 operation.onSuccess(undefined, 'p', origin);
 operation.onError(new Error('stale'), 'p', origin);
 assert.deepEqual(events, ['delete', 'audit', ['perfis-acesso', 'a']]);
});

test('profile editor rejects a visible profile outside the writable scope before calling storage', async () => {
 const { bindings, writes, audits } = deps({
  perfilAberto: { id: 'synthetic-profile' },
  perfilGravavelNoContexto: () => false,
 });
 await assert.rejects(bind(bindings)({ nome_perfil: 'Synthetic' }), /neste contexto/);
 assert.deepEqual(writes, []);
 assert.deepEqual(audits, []);
});

test('advanced editor requires the same save receipt before auditing creation or editing', async () => {
 const source = fs.readFileSync('src/components/sistema/GerenciamentoAcessosCompleto.jsx', 'utf8');
 const start = source.indexOf('  const salvarPerfilMutation = useMutation(');
 const end = source.indexOf('  const salvarPermissaoEmpresaMutation', start);
 assert.ok(start >= 0 && end > start);
 const bindSave = new Function('useMutation','buildPerfilSaveBlock','contexto','contextoValido','podeCriarPerfil',
  'podeEditarPerfil','perfis','perfilGravavelNoContexto','empresaAtivaId','grupoAtivoId','updateInContext',
  'createInContext','confirmarPerfilSalvo','registrarAuditoriaAcesso','validarSegregacaoAntesDeSalvar',
  source.slice(start,end) + '\nreturn salvarPerfilMutation.mutationFn;');
 const audits = [];
 const run = (receipt, id, permissoes) => bindSave(x => x, () => null, 'empresa', true, true, true, [{ id: 'p' }], () => true,
  'e', 'g', async () => receipt, async () => receipt, confirmarPerfilSalvo, async (event) => audits.push(event), validarSegregacaoAntesDeSalvar)({ id, permissoes });
 await assert.rejects(run({ id: 'novo' }, undefined, {
  cadastros_gerais: { fornecedores: ['criar'] }, financeiro: { contas_pagar: ['aprovar'] },
 }), /conflitos críticos/);
 await assert.rejects(run({ id: '' }), /não confirmou/);
 await assert.rejects(run({ id: 'outro' }, 'p'), /não confirmou/);
 assert.deepEqual(audits, []);
 assert.deepEqual(await run({ id: 'novo' }), { registroId: 'novo', acao: 'Criacao' });
 assert.equal(audits[0].registro_id, 'novo');
});

test('profile import retains exported data and drops source identity and ownership', async () => {
 const { lerPerfisImportados } = await import('../src/components/sistema/central-perfis-acesso/perfilImportacao.js');
 const permissoes = { Comercial: { Pedidos: ['visualizar', 'acao-legada'] } };
 const valid = { nome_perfil: ' Operador ', ativo: false, permissoes, id: 'antes', group_id: 'outro', empresa_id: 'a', created_date: 'antes' };
 assert.deepEqual(lerPerfisImportados({ perfis: [valid] }), [{
  nome_perfil: 'Operador', ativo: false, permissoes, descricao: '', nivel_perfil: 'Operacional',
 }]);
 for (const malformed of [
  { ativo: 'false' },
  { permissoes: { Comercial: { Pedidos: true } } },
  { permissoes: { Comercial: ['editar'] } },
 ]) {
  assert.throws(() => lerPerfisImportados({ perfis: [valid, { ...valid, ...malformed }] }), /Perfil 2/);
 }
});

test('profile save rejects critical segregation conflicts and calculates warnings before storage', async () => {
 const { bindings, writes, audits } = deps();
 await assert.rejects(bind(bindings)({ permissoes: {
  cadastros_gerais: { fornecedores: ['criar'] }, financeiro: { contas_pagar: ['aprovar'] },
 } }), /conflitos críticos/);
 assert.deepEqual(writes, []);
 assert.deepEqual(audits, []);
 await bind(bindings)({
  permissoes: { fiscal: { nfe: ['criar', 'excluir'] } },
  conflitos_sod_detectados: [],
 });
 assert.deepEqual(writes[0].at(-1).conflitos_sod_detectados.map(({ regra }) => regra), ['SoD-004']);
});

test('exported profile file can be read back with the same fields and permissions', async () => {
 const { montarArquivoPerfis, lerPerfisImportados } = await import('../src/components/sistema/central-perfis-acesso/perfilImportacao.js');
 const original = [
  { id: 'privado', group_id: 'g', nome_perfil: 'Operador', ativo: false, permissoes: { Comercial: { Pedidos: ['acao-legada'] } } },
  { nome_perfil: 'Consulta' },
 ];
 const date = '2027-01-01T00:00:00.000Z';
 const file = JSON.parse(JSON.stringify(montarArquivoPerfis(original, date)));
 assert.equal(file.data_exportacao, date);
 assert.deepEqual(lerPerfisImportados(file), file.perfis);
 assert.equal(file.perfis[0].ativo, false);
 assert.deepEqual(file.perfis[0].permissoes, original[0].permissoes);
 assert.equal(file.perfis[0].id, undefined);
 assert.equal(file.perfis[0].group_id, undefined);
 assert.throws(() => montarArquivoPerfis([{ nome_perfil: 'Inválido', permissoes: [] }], date), /Perfil 1/);
});

test('clone preserves profile settings but derives ownership and metadata from the destination flow', async () => {
 const { prepararPerfilClonado } = await import('../src/components/sistema/central-perfis-acesso/perfilImportacao.js');
 const novo = prepararPerfilClonado({
  id: 'original', group_id: 'outro', grupo_id: 'outro', empresa_id: 'a', created_date: 'antes',
  permissoes: { Fiscal: { Notas: ['acao-legada'] } }, ativo: false, nivel_acesso_contexto: 'setores',
  departamentos_permitidos: ['Fiscal'], conflitos_sod_detectados: [{ regra: 'antiga' }],
 }, ' Cópia ', 'Descrição nova');
 assert.equal(novo.nome_perfil, 'Cópia');
 assert.equal(novo.ativo, false);
 assert.equal(novo.acesso_empresas, true);
 assert.equal(novo.acesso_grupo, false);
 assert.deepEqual(novo.setores_permitidos, ['Fiscal']);
 assert.deepEqual(novo.permissoes, { Fiscal: { Notas: ['acao-legada'] } });
 for (const field of ['id', 'group_id', 'grupo_id', 'empresa_id', 'created_date', 'conflitos_sod_detectados']) {
  assert.equal(Object.hasOwn(novo, field), false, field);
 }
});
