import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildPerfilCardInfo,
  buildPerfilDeleteBlock,
  perfilNoEscopo,
  usuarioNoEscopo,
  toggleGlobalPermissoesState,
  toggleModuloPermissoesState,
  togglePermissaoState,
  toggleSecaoPermissoesState,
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

test('permission toggles preserve the previous profile draft', () => {
  const pedidos = Object.freeze(['visualizar']);
  const comercial = Object.freeze({ pedidos });
  const permissoes = Object.freeze({ comercial });
  const target = { permissoes, modulo: 'comercial', secao: 'pedidos' };

  assert.deepEqual(togglePermissaoState({ ...target, acao: 'editar' }), {
    comercial: { pedidos: ['visualizar', 'editar'] },
  });
  assert.deepEqual(toggleSecaoPermissoesState({ ...target, acoes: [{ id: 'visualizar' }] }), {
    comercial: { pedidos: [] },
  });
  assert.deepEqual(permissoes, { comercial: { pedidos: ['visualizar'] } });
});

test('toggles em lote preservam ações, seções e módulos fora dos controles exibidos', () => {
  const options = {
    estruturaSistema: { comercial: { secoes: { pedidos: {} } } },
    modulo: 'comercial',
    secao: 'pedidos',
    acoes: [{ id: 'visualizar' }, { id: 'editar' }],
  };
  const original = {
    comercial: { pedidos: ['visualizar', 'acao-legada'], legado: ['integrar'] },
    outraArea: { painel: ['visualizar'] },
  };
  for (const toggle of [toggleSecaoPermissoesState, toggleModuloPermissoesState, toggleGlobalPermissoesState]) {
    const marcadas = toggle({ ...options, permissoes: original });
    assert.deepEqual(marcadas.comercial.pedidos, ['visualizar', 'editar', 'acao-legada']);
    const desmarcadas = toggle({ ...options, permissoes: marcadas });
    assert.deepEqual(desmarcadas, {
      ...original,
      comercial: { pedidos: ['acao-legada'], legado: ['integrar'] },
    });
    assert.deepEqual(original.comercial.pedidos, ['visualizar', 'acao-legada']);
  }
});

test('usuários exigem contexto válido e vínculo com a empresa selecionada', () => {
  const escopo = { contexto: 'empresa', grupoAtivoId: 'G', empresaAtivaId: 'A' };
  assert.equal(usuarioNoEscopo({ ...escopo, usuario: { id: 'sem-vinculo' } }), false);
  assert.equal(usuarioNoEscopo({ ...escopo, usuario: { group_id: 'G', empresa_id: 'B' } }), false);
  assert.equal(usuarioNoEscopo({ ...escopo, usuario: { empresas_vinculadas: [{ empresa_id: 'A' }] } }), true);
  assert.equal(usuarioNoEscopo({ ...escopo, empresaAtivaId: undefined, usuario: { group_id: 'G' } }), false);
});

test('filtro RBAC preserva vínculo de empresa e rejeita grupo proprietário divergente', () => {
  const grupo = { contexto: 'grupo', grupoAtivoId: 'G', empresasGrupoIds: ['A'] };
  const empresa = { ...grupo, contexto: 'empresa', empresaAtivaId: 'A' };
  assert.equal(usuarioNoEscopo({ ...grupo, usuario: { empresa_id: 'A' } }), true);
  assert.equal(usuarioNoEscopo({ ...grupo, usuario: { id: 'sem-escopo' } }), false);
  const divergente = { group_id: 'OUTRO', grupo_atual_id: 'G', empresa_id: 'A' };
  assert.equal(usuarioNoEscopo({ ...grupo, usuario: divergente }), false);
  assert.equal(usuarioNoEscopo({ ...empresa, usuario: divergente }), false);
});
