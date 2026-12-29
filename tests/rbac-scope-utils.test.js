import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildPerfilCardInfo,
  buildPerfilDeleteBlock,
  perfilNoEscopo,
  usuarioNoEscopo,
} from '../src/components/sistema/central-perfis-acesso/rbacScopeUtils.js';

test('perfilNoEscopo rejects an unscoped profile', () => {
  assert.equal(perfilNoEscopo({
    perfil: { id: 'perfil-1' },
    contexto: 'grupo',
    grupoAtivoId: 'grupo-cpa',
  }), false);
});

test('perfilNoEscopo accepts the active group and linked company', () => {
  assert.equal(perfilNoEscopo({
    perfil: { group_id: 'grupo-cpa' },
    contexto: 'grupo',
    grupoAtivoId: 'grupo-cpa',
  }), true);

  assert.equal(perfilNoEscopo({
    perfil: { empresas_vinculadas: ['empresa-3z'] },
    contexto: 'empresa',
    grupoAtivoId: 'grupo-cpa',
    empresaAtivaId: 'empresa-3z',
  }), true);
});

test('profile deletion is blocked without context or permission', () => {
  assert.equal(buildPerfilDeleteBlock({
    contexto: 'empresa',
    contextoValido: false,
    podeExcluirPerfil: true,
    perfilId: 'perfil-1',
  }).dadosNovos.motivo, 'contexto_obrigatorio');

  assert.equal(buildPerfilDeleteBlock({
    contexto: 'empresa',
    contextoValido: true,
    podeExcluirPerfil: false,
    perfilId: 'perfil-1',
  }).dadosNovos.motivo, 'permissao_negada');
});

test('profile card keeps permission and linked-user totals consistent', () => {
  const card = buildPerfilCardInfo({
    perfil: {
      id: 'perfil-1',
      nome_perfil: 'Operador',
      permissoes: { Comercial: { Pedidos: ['visualizar', 'editar'] } },
    },
    usuarios: [
      { id: 'u1', perfil_acesso_id: 'perfil-1' },
      { id: 'u2', perfil_acesso_id: 'perfil-2' },
    ],
  });

  assert.equal(card.permissoesTotal, 2);
  assert.equal(card.usuariosVinculadosTotal, 1);
  assert.equal(card.nome, 'Operador');
});

test('user scope requires a matching group or company link', () => {
  const empresa = { contexto: 'empresa', grupoAtivoId: 'g1', empresaAtivaId: 'e1' };
  const grupo = { contexto: 'grupo', grupoAtivoId: 'g1', empresasGrupoIds: ['e1', 'e2'] };

  assert.equal(usuarioNoEscopo({ ...empresa, usuario: { id: 'legacy' } }), false);
  assert.equal(usuarioNoEscopo({ ...grupo, usuario: { id: 'legacy' } }), false);
  assert.equal(usuarioNoEscopo({ ...empresa, usuario: { group_id: 'g1', empresa_id: 'e2' } }), false);
  assert.equal(usuarioNoEscopo({ ...grupo, usuario: { empresa_id: 'e2' } }), true);
  assert.equal(usuarioNoEscopo({ ...empresa, usuario: { empresas_vinculadas: [{ empresa_id: 'e1' }] } }), true);
  assert.equal(usuarioNoEscopo({ ...empresa, empresaAtivaId: null, usuario: { empresa_id: 'e1' } }), false);
});

test('company profiles stay restricted to their assigned company', () => {
  const contexto = { contexto: 'empresa', grupoAtivoId: 'g1', empresaAtivaId: 'e1' };
  assert.equal(perfilNoEscopo({ ...contexto, perfil: { group_id: 'g1', empresa_id: 'e2' } }), false);
  assert.equal(perfilNoEscopo({ ...contexto, perfil: { group_id: 'g1', empresa_id: 'e1' } }), true);
  assert.equal(perfilNoEscopo({ ...contexto, perfil: { group_id: 'g2', empresa_id: 'e1' } }), false);
  assert.equal(perfilNoEscopo({ ...contexto, perfil: { group_id: 'g1' } }), true);
});

test('user scope ignores inactive links and rejects a different group', () => {
  const empresa = { contexto: 'empresa', grupoAtivoId: 'g1', empresaAtivaId: 'e1' };
  assert.equal(usuarioNoEscopo({ ...empresa, usuario: {
    empresas_vinculadas: [{ empresa_id: 'e1', ativo: false }],
  } }), false);
  assert.equal(usuarioNoEscopo({ ...empresa, usuario: { group_id: 'g2', empresa_id: 'e1' } }), false);
});

test('Gestão de Acessos separates the legacy caches and remounts the editor by active identity and scope', async () => {
  const { readFile } = await import('node:fs/promises');
  const root = new URL('../src/components/administracao-sistema/gestao-acessos/', import.meta.url);
  const index = await readFile(new URL('GestaoAcessosIndex.jsx', root), 'utf8');
  const users = await readFile(new URL('UsuariosTab.jsx', root), 'utf8');

  for (const [source, groupVariable] of [[index, 'groupId'], [users, 'grupoAtivoId']]) {
    const expression = source.match(/const scopeKey = (\[[^\n]+\]);/)?.[1];
    assert.ok(expression);
    const scope = new Function('user', 'contexto', groupVariable, 'empresaAtual', `return ${expression};`);
    const current = scope({ id: 'actor-a' }, 'empresa', 'group-a', { id: 'company-a' });
    assert.deepEqual(current, ['actor-a', 'empresa', 'group-a', 'company-a']);
    assert.notDeepEqual(scope({ id: 'actor-b' }, 'empresa', 'group-a', { id: 'company-a' }), current);
    assert.notDeepEqual(scope({ id: 'actor-a' }, 'empresa', 'group-b', { id: 'company-a' }), current);
    assert.notDeepEqual(scope({ id: 'actor-a' }, 'empresa', 'group-a', { id: 'company-b' }), current);
    assert.deepEqual(scope({ id: 'actor-a' }, 'grupo', 'group-a', { id: 'company-a' }),
      ['actor-a', 'grupo', 'group-a', null]);
  }
  const form = await readFile(new URL('AlterarStatusVinculoForm.jsx', root), 'utf8');
  assert.match(index, /\$\{actorId\}:\$\{versaoSessaoVinculos\}:\$\{vinculo.id\}/);
  assert.match(form, /addEventListener\(HTTP_CONTEXT_CHANGED, invalidar\)/);
  assert.match(form, /mutationFn: \(\) => \{\s*if \(!contextoAtivo.current\)/);
  assert.match(form, /!contextoAtivo.current \|\| enviando.current/);
  assert.match(index, /actorId === user.id/);
  assert.match(index, /podeConsultarLegado = !modoHttp && podeVer && contextoValido/);
  assert.match(index, /modoHttp \? \(\s*<p[^>]+>A API ainda não disponibiliza a consulta de perfis RBAC/);
  assert.match(index, /modoHttp \? \(\s*<p[^>]+>A API ainda não disponibiliza a análise de segregação de funções/);
  assert.match(index, /escopoValido && !carregandoContexto && !carregandoPermissoes/);
  assert.match(index, /readAccessReviewOverview\(\s*vinculosDisponiveis \?/);
  assert.match(index, /disabled=\{vinculos.isFetching\}\s+onClick=\{\(\) => void vinculos.fetchNextPage\(\{ cancelRefetch: false \}\)\}/);
  assert.match(index, /podeConsultarLegado \? <UsuariosTab key=\{JSON\.stringify\(scopeKey\)\}/);
  assert.match(users, /podeConsultar && podeEditarUsuarios && selectedUser/);
  assert.doesNotMatch(users, /group_atual_id/);
  assert.match(users, /Boolean\(user\?\.id && escopoValido && !carregandoContexto\)/);
  assert.match(users, /podeConsultar && !usersError \? usuarios : \[\]/);
});


test('Histórico de acesso observa a consulta somente enquanto está aberto', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../src/components/administracao-sistema/gestao-acessos/AccessMembershipHistory.jsx', import.meta.url), 'utf8');
  assert.match(source, /open && <AccessMembershipHistoryContent/);
  assert.match(source, /function AccessMembershipHistoryContent[\s\S]*?const history = useQuery/);
  assert.match(source, /readAccessMembershipHistory\(\{ id, groupId, empresaId, actorId, signal \}\)/);
  assert.match(source, /gcTime: 0/);
  assert.match(source, /history.isSuccess && history.isFetchedAfterMount/);
});
