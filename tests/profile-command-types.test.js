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
// Exact multi-company scope changes. The original executable digests below still guard all other code.
const reviewedScopeEdits = {
  [utils]: [
    ["\nexport const perfilNoEscopo = ({ perfil, contexto, grupoAtivoId, empresaAtivaId, empresasGrupoIds = [] }) => {\n  if (!perfil || !grupoAtivoId) return false;\n\n  const vinculadas = normalizeEmpresaIds(\n", "\nexport const perfilNoEscopo = ({ perfil, contexto, grupoAtivoId, empresaAtivaId, empresasGrupoIds = [] }) => {\n  if (!perfil) return false;\n\n  const vinculadas = normalizeEmpresaIds(\n"],
    ["  const perfilGroupId = perfil.group_id || perfil.grupo_id || perfil.groupId || perfil.grupoId;\n  const perfilEmpresaId = perfil.empresa_id || perfil.empresaId || perfil.empresa_atual_id;\n  if (perfilGroupId && perfilGroupId !== grupoAtivoId) return false;\n  if (contexto === \"grupo\") {\n    return perfilGroupId === grupoAtivoId\n      || empresasGrupoIds.includes(perfilEmpresaId)\n      || vinculadas.some((id) => empresasGrupoIds.includes(id));\n  }\n\n  if (!empresaAtivaId) return false;\n  if (perfilEmpresaId || vinculadas.length) {\n    return perfilEmpresaId === empresaAtivaId || vinculadas.includes(empresaAtivaId);\n  }\n  return perfilGroupId === grupoAtivoId;\n};\n\nexport const usuarioNoEscopo = ({ usuario, contexto, grupoAtivoId, empresaAtivaId, empresasGrupoIds = [] }) => {\n  if (!usuario || !grupoAtivoId) return false;\n\n  const grupoUsuario = usuario.group_id || usuario.grupo_id || usuario.grupo_atual_id;\n  if (grupoUsuario && grupoUsuario !== grupoAtivoId) return false;\n\n  const vinculadas = normalizeEmpresaIds(\n    (Array.isArray(usuario.empresas_vinculadas) ? usuario.empresas_vinculadas : [])\n      .filter((vinculo) => vinculo && vinculo.ativo !== false)\n  );\n  if (contexto === \"grupo\") {\n    return grupoUsuario === grupoAtivoId ||\n      empresasGrupoIds.includes(usuario.empresa_id) ||\n      empresasGrupoIds.includes(usuario.empresa_atual_id) ||\n      vinculadas.some((id) => empresasGrupoIds.includes(id));\n  }\n\n  return Boolean(empresaAtivaId && (\n    usuario.empresa_id === empresaAtivaId ||\n    usuario.empresa_atual_id === empresaAtivaId ||\n    vinculadas.includes(empresaAtivaId)\n  ));\n};\n\n", "  const perfilGroupId = perfil.group_id || perfil.grupo_id || perfil.groupId || perfil.grupoId;\n  const perfilEmpresaId = perfil.empresa_id || perfil.empresaId || perfil.empresa_atual_id;\n  const temMarcacaoEscopo = Boolean(perfilGroupId || perfilEmpresaId || vinculadas.length);\n\n  if (!temMarcacaoEscopo) return false;\n  if (contexto === \"grupo\") {\n    return perfilGroupId === grupoAtivoId || vinculadas.some((id) => empresasGrupoIds.includes(id));\n  }\n\n  return perfilGroupId === grupoAtivoId || perfilEmpresaId === empresaAtivaId || vinculadas.includes(empresaAtivaId);\n};\n\nexport const usuarioNoEscopo = ({ usuario, contexto, grupoAtivoId, empresaAtivaId, empresasGrupoIds = [] }) => {\n  if (!usuario) return false;\n\n  const vinculadas = normalizeEmpresaIds(usuario.empresas_vinculadas);\n  const temMarcacaoEscopo = Boolean(\n    usuario.group_id ||\n    usuario.grupo_id ||\n    usuario.grupo_atual_id ||\n    usuario.empresa_id ||\n    usuario.empresa_atual_id ||\n    vinculadas.length\n  );\n\n  if (!temMarcacaoEscopo) return true;\n  if (contexto === \"grupo\") {\n    return usuario.group_id === grupoAtivoId ||\n      usuario.grupo_id === grupoAtivoId ||\n      usuario.grupo_atual_id === grupoAtivoId ||\n      vinculadas.some((id) => empresasGrupoIds.includes(id));\n  }\n\n  return usuario.empresa_id === empresaAtivaId ||\n    usuario.empresa_atual_id === empresaAtivaId ||\n    vinculadas.includes(empresaAtivaId);\n};\n\n"],
  ],
  [central]: [
    ["  const podeCriarPerfil = !isHttpBackendMode && (isAdmin() || hasPermission('Sistema', ['Controle de Acesso'], 'criar'));", "  const podeCriarPerfil = isAdmin() || hasPermission('Sistema', ['Controle de Acesso'], 'criar');"],
    ["  const podeEditarPerfil = !isHttpBackendMode && (isAdmin() || hasPermission('Sistema', ['Controle de Acesso'], 'editar'));", "  const podeEditarPerfil = isAdmin() || hasPermission('Sistema', ['Controle de Acesso'], 'editar');"],
    ["    <div className=\"w-full h-full min-h-0 space-y-4\">\n      {isHttpBackendMode && (\n        <p role=\"status\" className=\"text-sm text-slate-600\">\n          A API ainda não disponibiliza criação, edição ou exclusão de perfis.\n        </p>\n      )}\n", "    <div className=\"w-full h-full min-h-0 space-y-4\">\n"],
    ["import { HTTP_CONTEXT_CHANGED } from \"@/api/erpHttpSession\";\nimport { isHttpBackendMode } from \"@/api/base44Client\";\n", "import { HTTP_CONTEXT_CHANGED } from \"@/api/erpHttpSession\";\n"],
    ["  const podeConferirExclusao = contextoValido && contexto === 'grupo' && !isHttpBackendMode;", "  const podeConferirExclusao = contextoValido && contexto === 'grupo';"],
    ["      if (isHttpBackendMode) {\n        throw new Error(\"A API HTTP ainda não disponibiliza exclusão de perfis.\");\n      }\n      if (contextoValido && !podeConferirExclusao) {", "      if (contextoValido && !podeConferirExclusao) {"],
    ["title={isHttpBackendMode ? \"A exclusão de perfis está indisponível pela API.\" : !podeConferirExclusao ? \"Selecione o grupo para conferir todos os vínculos antes de excluir.\" : undefined}", "title={!podeConferirExclusao ? \"Selecione o grupo para conferir todos os vínculos antes de excluir.\" : undefined}"],
    ["import { loadScopedAccessUsers } from \"@/components/sistema/central-perfis-acesso/loadScopedAccessUsers\";\nimport { HTTP_CONTEXT_CHANGED } from \"@/api/erpHttpSession\";\n", "import { loadScopedAccessUsers } from \"@/components/sistema/central-perfis-acesso/loadScopedAccessUsers\";\n"],
    ["  const podeConferirExclusao = contextoValido && contexto === 'grupo';\n  const contextoExclusao = React.useRef(null);\n  React.useLayoutEffect(() => {\n    contextoExclusao.current = podeConferirExclusao && podeExcluirPerfil ? Symbol() : null;\n    const invalidar = () => { contextoExclusao.current = null; };\n    window.addEventListener(HTTP_CONTEXT_CHANGED, invalidar);\n    return () => {\n      invalidar();\n      window.removeEventListener(HTTP_CONTEXT_CHANGED, invalidar);\n    };\n  }, [user?.id, grupoAtivoId, empresaAtivaId, podeConferirExclusao, podeExcluirPerfil]);\n", "  const podeConferirExclusao = contextoValido && contexto === 'grupo';\n"],
    ["      const contextoInicial = contextoExclusao.current;\n      if (!usuariosConferidos || !perfil || !contextoInicial) {\n        throw new Error(\"Confira os vínculos de usuários antes de excluir o perfil.\");\n      }\n      const usuariosAtuais = await loadScopedAccessUsers({ contexto, grupoAtivoId, empresaAtivaId, empresasGrupoIds });\n      if (contextoExclusao.current !== contextoInicial) {\n        throw new Error(\"O contexto ou a permissão mudou. Revise o perfil antes de tentar novamente.\");\n      }\n      if (usuariosAtuais.some(usuario => usuario.perfil_acesso_id === id)) {\n        throw new Error(\"O perfil ainda está vinculado a usuários.\");\n      }\n", "      if (!usuariosConferidos || !perfil || usuarios.some((usuario) => usuario.perfil_acesso_id === id)) {\n        throw new Error(\"Confira os vínculos de usuários antes de excluir o perfil.\");\n      }\n"],
    ["  const podeExcluirPerfil = isAdmin() || hasPermission('Sistema', ['Controle de Acesso'], 'excluir');\n  const podeConferirExclusao = contextoValido && contexto === 'grupo';", "  const podeExcluirPerfil = isAdmin() || hasPermission('Sistema', ['Controle de Acesso'], 'excluir');"],
    ["    mutationFn: async (/** @type {string} */ id) => {\n      if (contextoValido && !podeConferirExclusao) {\n        throw new Error(\"Selecione o grupo para conferir todos os vínculos antes de excluir o perfil.\");\n      }\n      const bloqueio = buildPerfilDeleteBlock({", "    mutationFn: async (/** @type {string} */ id) => {\n      const bloqueio = buildPerfilDeleteBlock({"],
    ["disabled={!usuariosConferidos || excluirPerfilMutation.isPending || !podeConferirExclusao || !podeExcluirPerfil} title={!podeConferirExclusao ? \"Selecione o grupo para conferir todos os vínculos antes de excluir.\" : undefined}", "disabled={!usuariosConferidos || excluirPerfilMutation.isPending || !contextoValido || !podeExcluirPerfil}"],
    ["import { useQuery, useMutation, useQueryClient } from \"@tanstack/react-query\";\n", "import { base44 } from \"@/api/base44Client\";\nimport { useQuery, useMutation, useQueryClient } from \"@tanstack/react-query\";\n"],
    ["import { loadScopedAccessUsers } from \"@/components/sistema/central-perfis-acesso/loadScopedAccessUsers\";\n", ""],
    ["    queryFn: () => loadScopedAccessUsers({ contexto, grupoAtivoId, empresaAtivaId, empresasGrupoIds }),\n", "    queryFn: async () => {\n      const rows = await base44.entities.User.list();\n      return rows.filter((usuario) => usuarioNoEscopo({\n        usuario,\n        contexto,\n        grupoAtivoId,\n        empresaAtivaId,\n        empresasGrupoIds,\n      }));\n    },\n"],
    ["  toggleSecaoPermissoesState\n", "  toggleSecaoPermissoesState,\n  usuarioNoEscopo\n"],
    ["    mutationFn: async (/** @type {string} */ id) => {", "    mutationFn: async (id) => {"],
    ["  normalizeSetoresPerfil,\n", "  normalizeSetoresPerfil,\n  perfilNoEscopo,\n"],
    ["import { loadScopedAccessProfiles } from \"@/components/sistema/central-perfis-acesso/loadScopedAccessProfiles\";\n", ""],
    ["    queryFn: () => loadScopedAccessProfiles({ contexto, grupoAtivoId, empresaAtivaId, empresasGrupoIds }),\n", "    queryFn: async () => {\n      const scoped = contextoValido ? await filterInContext('PerfilAcesso', {}, '-updated_date', 500) : [];\n      const noEscopo = (perfil) => perfilNoEscopo({\n        perfil,\n        contexto,\n        grupoAtivoId,\n        empresaAtivaId,\n        empresasGrupoIds,\n      });\n      if (scoped.length) return scoped.filter(noEscopo);\n      const rows = await base44.entities.PerfilAcesso.list('-updated_date', 500);\n      const filtrados = rows.filter(noEscopo);\n      void auditarPerfil({\n        acao: 'Fallback consulta perfis RBAC',\n        descricao: 'Consulta de perfis usou fallback direto com filtro de escopo no cliente.',\n        dadosNovos: {\n          total_bruto: rows.length,\n          total_no_escopo: filtrados.length,\n          motivo: 'filterInContext_sem_resultado',\n        },\n        sucesso: true,\n      });\n      return filtrados;\n    },\n"],
    ["      <div className=\"relative\">", "      {!contextoValido && (\n        <Alert className=\"border-amber-200 bg-amber-50\">\n          <AlertTriangle className=\"w-4 h-4 text-amber-600\" />\n          <AlertDescription className=\"text-xs text-amber-800\">\n            {contexto === 'grupo'\n              ? 'Selecione um grupo para criar, editar ou excluir perfis de acesso no escopo correto.'\n              : 'Selecione uma empresa vinculada a um grupo para criar, editar ou excluir perfis de acesso no escopo correto.'}\n          </AlertDescription>\n        </Alert>\n      )}\n\n      <div className=\"relative\">"],
    ["  Trash2, RefreshCw, CheckSquare, Info", "  Trash2, AlertTriangle, RefreshCw, CheckSquare, Info"],
    ["  const { contexto, contextoCanonico, contextoValido: escopoValido, isLoading: carregandoContexto, empresasDoGrupo = [], filterInContext, createInContext, updateInContext, deleteInContext } = useContextoVisual();\n  const { hasPermission, isAdmin, user, isLoading: carregandoPermissoes } = usePermissions();\n  const { groupId: grupoAtivoId, empresaId: empresaAtivaId } = contextoCanonico;\n  const empresasGrupoIds = normalizeEmpresaIds(empresasDoGrupo);\n  const scopeKey = [user?.id ?? null, contexto, grupoAtivoId, empresaAtivaId ?? null];\n  const contextoValido = Boolean(user?.id && escopoValido && !carregandoContexto && !carregandoPermissoes);\n", "  const { contexto, empresaAtual, grupoAtual, empresasDoGrupo = [], filterInContext, createInContext, updateInContext, deleteInContext } = useContextoVisual();\n  const { hasPermission, isAdmin, user } = usePermissions();\n  const grupoAtivoId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || (() => {\n    try { return localStorage.getItem('group_atual_id'); } catch { return null; }\n  })();\n  const empresaAtivaId = contexto === 'grupo' ? null : empresaAtual?.id;\n  const empresasGrupoIds = normalizeEmpresaIds(empresasDoGrupo);\n  const scopeKey = [user?.id ?? null, contexto, grupoAtivoId, empresaAtivaId ?? null];\n  const contextoValido = contexto === 'grupo' ? Boolean(grupoAtivoId) : Boolean(grupoAtivoId && empresaAtivaId);\n"],
    ["  const canManageOpenProfile = perfilAberto?.novo ? podeCriarPerfil : podeEditarPerfil;\n\n  if (carregandoContexto || carregandoPermissoes) {\n    return <p role=\"status\">Carregando contexto e permissões dos perfis…</p>;\n  }\n\n  if (!contextoValido) {\n    return <p role=\"status\">Selecione um grupo ou empresa para consultar e gerenciar perfis.</p>;\n  }\n", "  const canManageOpenProfile = perfilAberto?.novo ? podeCriarPerfil : podeEditarPerfil;\n"],
    ["    queryFn: async () => {\n      const scoped = contextoValido ? await filterInContext('PerfilAcesso', {}, '-updated_date', 500) : [];\n      const noEscopo = (perfil) => perfilNoEscopo({\n        perfil,\n        contexto,\n", "    queryFn: async () => {\n      const scoped = contextoValido ? await filterInContext('PerfilAcesso', {}, '-updated_date', 500) : [];\n      if (scoped.length) return scoped;\n      const rows = await base44.entities.PerfilAcesso.list('-updated_date', 500);\n      const filtrados = rows.filter((perfil) => perfilNoEscopo({\n        perfil,\n        contexto,\n"],
    ["        empresaAtivaId,\n        empresasGrupoIds,\n      });\n      if (scoped.length) return scoped.filter(noEscopo);\n      const rows = await base44.entities.PerfilAcesso.list('-updated_date', 500);\n      const filtrados = rows.filter(noEscopo);\n      void auditarPerfil({\n        acao: 'Fallback consulta perfis RBAC',\n", "        empresaAtivaId,\n        empresasGrupoIds,\n      }));\n      void auditarPerfil({\n        acao: 'Fallback consulta perfis RBAC',\n"],
  ],
};

function historicalProfileRuntime(file, source) {
  let previous = producerPresentationRemainder(file, source).replace(/\r\n/g, '\n');
  for (const [current, historical] of reviewedScopeEdits[file]) {
    assert.equal(previous.split(current).length, 2, 'Expected exactly one reviewed profile scope change');
    previous = previous.replace(current, () => historical);
  }
  return previous;
}

for(const [file,hash] of [
  [utils,'65a58bc203164b1b8adc2cab5011b477828a07ebc858b9e78cfcd7f80737a9de'],
  [central,'1e46153d42dedb662a2ce1d49824006339ea83ec99c988e5a11b5a6894088759'],
])test(`${file}: entire executable runtime remains unchanged`,()=>{
  const emitted=ts.transpileModule(historicalProfileRuntime(file,fs.readFileSync(file,'utf8')),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.React,removeComments:true}}).outputText;
  assert.equal(crypto.createHash('sha256').update(emitted).digest('hex'),hash);
});

test('historical profile comparison rejects a missing or repeated scoped profile lookup', () => {
  const source = fs.readFileSync(central, 'utf8');
  const filter = 'loadScopedAccessProfiles({ contexto, grupoAtivoId, empresaAtivaId, empresasGrupoIds })';
  assert.equal(source.split(filter).length, 2);
  assert.throws(() => historicalProfileRuntime(central, source.replace(filter, 'base44.entities.PerfilAcesso.list()')));
  assert.throws(() => historicalProfileRuntime(central, source.replace(filter, filter + filter)));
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
    buildPerfilSaveBlock,buildPerfilRbacPayload,countPermissoesTotal,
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


test('profile administration shares a group-filtered loader with no global list fallback', () => {
  const loader = fs.readFileSync('src/components/sistema/central-perfis-acesso/loadScopedAccessProfiles.js', 'utf8');
  assert.match(loader, /\$or: \[\{ group_id: grupoAtivoId \}, \{ grupo_id: grupoAtivoId \}\]/);
  assert.match(loader, /perfilNoEscopo\(\{ perfil, contexto, grupoAtivoId, empresaAtivaId, empresasGrupoIds \}\)/);
  for (const file of [
    central,
    'src/components/administracao-sistema/gestao-acessos/GestaoAcessosIndex.jsx',
    'src/components/administracao-sistema/gestao-acessos/UsuariosTab.jsx',
  ]) {
    const source = fs.readFileSync(file, 'utf8');
    assert.match(source, /queryFn: \(\) => loadScopedAccessProfiles/);
    assert.doesNotMatch(source, /PerfilAcesso\.list/);
  }
});

test('user administration shares a scoped lookup and checks membership before displaying users', () => {
  const loader = fs.readFileSync('src/components/sistema/central-perfis-acesso/loadScopedAccessUsers.js', 'utf8');
  assert.match(loader, /User\.filter\(\{ \$or: marcadores \}\)/);
  assert.match(loader, /usuarioNoEscopo\(\{ usuario, contexto, grupoAtivoId, empresaAtivaId, empresasGrupoIds \}\)/);
  for (const file of [
    central,
    'src/components/administracao-sistema/gestao-acessos/GestaoAcessosIndex.jsx',
    'src/components/administracao-sistema/gestao-acessos/UsuariosTab.jsx',
  ]) {
    const source = fs.readFileSync(file, 'utf8');
    assert.match(source, /queryFn: \(\) => loadScopedAccessUsers/);
    assert.doesNotMatch(source, /User\.list/);
  }
});

test('profile removal requires the group view before checking all user bindings', () => {
  const source = fs.readFileSync(central, 'utf8');
  assert.match(source, /podeConferirExclusao = contextoValido && contexto === 'grupo'/);
  assert.match(source, /if \(contextoValido && !podeConferirExclusao\)/);
  assert.match(source, /!usuariosConferidos \|\| !perfil \|\| !contextoInicial/);
  assert.match(source, /usuariosAtuais = await loadScopedAccessUsers/);
  assert.match(source, /contextoExclusao.current !== contextoInicial/);
  assert.match(source, /usuariosAtuais.some\(usuario => usuario.perfil_acesso_id === id\)/);
});


test('HTTP profile mutations cannot report success from local persistence', () => {
  const source = fs.readFileSync(central, 'utf8');
  const localClient = fs.readFileSync('src/api/localBase44Client.js', 'utf8');
  assert.match(source, /contexto === 'grupo' && !isHttpBackendMode/);
  assert.match(source, /podeCriarPerfil = !isHttpBackendMode/);
  assert.match(source, /podeEditarPerfil = !isHttpBackendMode/);
  assert.match(localClient, /const assertLocalMutationAllowed = [\s\S]*?if \(entityName === 'PerfilAcesso' && resolveErpBackendMode\(\) === 'http'\)/);
});
