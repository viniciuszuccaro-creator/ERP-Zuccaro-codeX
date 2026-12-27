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
