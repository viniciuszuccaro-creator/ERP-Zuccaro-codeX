import assert from 'node:assert/strict';
import test from 'node:test';

import { prepareLocalEntityUpdate } from '../src/api/localEntityUpdatePreparation.js';

const createDependencies = (overrides = {}) => ({
  isTituloFinanceiro: () => false,
  notaFiscalEntities: [],
  assertMutationAllowed: () => {},
  assertLegacyFieldAllowed: () => {},
  assertSupplierFieldsAllowed: () => {},
  stampRecordContext: (_entity, data) => ({ ...data }),
  getCurrentContext: () => ({ groupId: 'g1' }),
  getStore: () => [],
  normalizeFornecedorCadastro: (record) => ({ ...record }),
  assertFornecedorScope: () => {},
  findDuplicateMaster: () => null,
  assertBackupExpire: () => {},
  assertPermissionAny: () => {},
  applyPilotoWrite: (_db, _entity, record) => record,
  applyBackupWrite: (_db, _entity, record) => record,
  applyLegacyReferenceUpdate: (_db, _entity, _before, record) => record,
  ...overrides,
});

const run = (entityName, dependencies, data = { nome: 'Atualizado' }, before = { id: 'r1' }) => (
  prepareLocalEntityUpdate({
    db: {},
    entityName,
    id: 'r1',
    data,
    records: [before],
    before,
    dependencies,
  })
);

test('entidade generica valida permissao e campos antes de preparar o registro', () => {
  const calls = [];
  run('Cliente', createDependencies({
    assertMutationAllowed: (...args) => calls.push(['permission', ...args]),
    assertLegacyFieldAllowed: () => calls.push(['legacy']),
    assertSupplierFieldsAllowed: () => calls.push(['supplier']),
    stampRecordContext: (_entity, data) => {
      calls.push(['context']);
      return data;
    },
  }));

  assert.deepEqual(calls, [
    ['permission', 'Cliente', 'editar', 'r1'],
    ['legacy'],
    ['supplier'],
    ['context'],
  ]);
});

test('Fornecedor normaliza documento, valida escopo e bloqueia duplicidade no grupo', () => {
  const before = { id: 'f1', group_id: 'g1', nome: 'Fornecedor' };
  let scopedRecord;
  assert.throws(() => run('Fornecedor', createDependencies({
    normalizeFornecedorCadastro: (record) => ({ ...record, cpf_cnpj: '12345678900', cpf: '12345678900', cnpj: '' }),
    assertFornecedorScope: ({ record }) => { scopedRecord = record; },
    findDuplicateMaster: () => ({ id: 'f2' }),
  }), { cpf_cnpj: '123.456.789-00' }, before), /Cadastro duplicado no grupo/);

  assert.equal(scopedRecord.cpf_cnpj, '12345678900');
  assert.equal(scopedRecord.group_id, 'g1');
});

test('preserva contexto omitido e mantem adulteracao financeira visivel para a transicao', () => {
  const before = { id: 'r1', empresa_id: 'e1', group_id: 'g1' };
  const omitted = run('ContaReceber', createDependencies({
    isTituloFinanceiro: () => true,
  }), { valor: 10 }, before);
  const explicit = run('ContaReceber', createDependencies({
    isTituloFinanceiro: () => true,
  }), { empresa_id: 'e2' }, before);
  const fiscal = run('NotaFiscal', createDependencies({
    notaFiscalEntities: ['NotaFiscal'],
  }), { empresa_id: 'e2' }, before);

  assert.equal(omitted.payload.empresa_id, 'e1');
  assert.equal(omitted.payload.group_id, 'g1');
  assert.equal(explicit.payload.empresa_id, 'e2');
  assert.equal(fiscal.payload.empresa_id, 'e1');
});

test('Backup expirado exige validacao propria e permissoes de exclusao ou edicao', () => {
  const calls = [];
  run('BackupAutomatico', createDependencies({
    assertBackupExpire: () => calls.push('expire'),
    assertPermissionAny: (_entity, actions) => calls.push(actions),
  }), { status: 'Expirado' });

  assert.deepEqual(calls, ['expire', ['excluir', 'editar']]);
});

test('Backup comum aceita editar, restaurar ou executar', () => {
  const permissions = [];
  run('BackupAutomatico', createDependencies({
    assertPermissionAny: (_entity, actions) => permissions.push(actions),
  }), { status: 'Disponivel' });

  assert.deepEqual(permissions, [['editar', 'restaurar', 'executar']]);
});

test('aplica preparadores na ordem piloto, backup e referencia legada', () => {
  const order = [];
  const result = run('Cliente', createDependencies({
    applyPilotoWrite: (_db, _entity, record) => {
      order.push('piloto');
      return { ...record, piloto: true };
    },
    applyBackupWrite: (_db, _entity, record) => {
      order.push('backup');
      return { ...record, backup: true };
    },
    applyLegacyReferenceUpdate: (_db, _entity, _before, record) => {
      order.push('legacy');
      return { ...record, legacy: true };
    },
  }));

  assert.deepEqual(order, ['piloto', 'backup', 'legacy']);
  assert.deepEqual(result.initialRecord, {
    nome: 'Atualizado',
    piloto: true,
    backup: true,
    legacy: true,
  });
});

test('edição local de usuário exige escopo de grupo para mudar o acesso global', () => {
  const before = { id: 'user', group_id: 'g1', empresa_id: 'e1', escopo_acesso: 'empresa', acesso_grupo: false };
  const company = createDependencies({ getCurrentContext: () => ({ contexto: 'empresa', groupId: 'g1', empresaId: 'e1' }) });
  for (const patch of [
    { nivel_acesso_contexto: 'grupo_empresa' },
    { escopo_acesso: 'grupo' },
    { acesso_grupo: true },
    { propagacao_grupo_empresas: true },
  ]) {
    assert.throws(() => run('User', company, patch, before), /contexto do grupo/);
  }
  assert.deepEqual(run('User', company, { cargo: 'Compras', nivel_acesso_contexto: 'empresa' }, before).payload,
    { cargo: 'Compras', nivel_acesso_contexto: 'empresa' });

  const group = createDependencies({ getCurrentContext: () => ({ contexto: 'grupo', groupId: 'g1' }) });
  assert.equal(run('User', group, { acesso_grupo: true }, before).payload.acesso_grupo, true);
});

test('edição local no escopo de empresa preserva vínculos e metadados externos', () => {
  const external = { empresa_id: 'e2', ativo: false, observacao: 'Registro anterior' };
  const before = { id: 'user', group_id: 'g1', empresas_vinculadas: ['e1', external] };
  const deps = createDependencies({
    getCurrentContext: () => ({ contexto: 'empresa', groupId: 'g1', empresaId: 'e1' }),
  });
  assert.throws(() => run('User', deps, { empresas_vinculadas: ['e1'] }, before), /empresa ativa/);
  assert.throws(() => run('User', deps, { empresas_vinculadas: ['e1', 'e2', 'e3'] }, before), /empresa ativa/);

  const result = run('User', deps, { empresas_vinculadas: [{ empresa_id: 'e2', ativo: true }] }, before);
  assert.deepEqual(result.payload.empresas_vinculadas, [external]);
  assert.deepEqual(before.empresas_vinculadas, ['e1', external]);
});

test('edição local no grupo preserva vínculos externos e altera somente empresas cadastradas no grupo', () => {
  const external = { empresa_id: 'e3', ativo: false };
  const before = { id: 'user', group_id: 'g1', empresas_vinculadas: ['e1', external] };
  const deps = createDependencies({
    getCurrentContext: () => ({ contexto: 'grupo', groupId: 'g1' }),
    getStore: (_db, entity) => {
      assert.equal(entity, 'Empresa');
      return [{ id: 'e1', group_id: 'g1' }, { id: 'e2', grupo_id: 'g1' }, { id: 'e3', group_id: 'g2' }];
    },
  });
  assert.throws(() => run('User', deps, { empresas_vinculadas: ['e2'] }, before), /grupo ativo/);
  assert.throws(() => run('User', deps, { empresas_vinculadas: ['e2', 'e3', 'desconhecida'] }, before), /grupo ativo/);
  const updated = run('User', deps, { empresas_vinculadas: ['e2', { empresa_id: 'e3', ativo: true }] }, before);
  assert.deepEqual(updated.payload.empresas_vinculadas, [external, 'e2']);
});

test('gravação local aceita novo perfil ativo somente no grupo e empresa autorizados', () => {
  const before = { id: 'user', group_id: 'g1', empresa_id: 'e1', perfil_acesso_id: 'legado', perfil_acesso_nome: 'Legado' };
  const profiles = [
    { id: 'grupo', group_id: 'g1', ativo: true, nome_perfil: 'Comercial' },
    { id: 'inativo', group_id: 'g1', ativo: false },
    { id: 'empresa-externa', group_id: 'g1', empresa_id: 'e2' },
    { id: 'grupo-externo', group_id: 'g2', empresa_id: 'e1' },
  ];
  const deps = createDependencies({
    getCurrentContext: () => ({ contexto: 'empresa', groupId: 'g1', empresaId: 'e1' }),
    getStore: (_db, entity) => {
      assert.equal(entity, 'PerfilAcesso');
      return profiles;
    },
  });
  for (const id of ['inativo', 'empresa-externa', 'grupo-externo', 'inexistente']) {
    assert.throws(() => run('User', deps, { perfil_acesso_id: id }, before), /perfil ativo disponível/);
  }
  const nameOnly = { perfil_acesso_nome: 'Ignorado' };
  assert.equal(run('User', deps, nameOnly, before).payload.perfil_acesso_nome, 'Legado');
  assert.equal(run('User', deps, nameOnly, { ...before, perfil_acesso_id: null }).payload.perfil_acesso_nome, null);
  const saved = run('User', deps, { perfil_acesso_id: 'grupo', perfil_acesso_nome: 'Ignorado' }, before);
  assert.equal(saved.payload.perfil_acesso_nome, 'Comercial');
  assert.equal(run('User', deps, { perfil_acesso_id: 'legado' }, before).payload.perfil_acesso_nome, 'Legado');
  assert.equal(run('User', deps, { perfil_acesso_id: null }, before).payload.perfil_acesso_nome, null);
});

test('gravação local valida o usuário de destino pelo registro persistido', () => {
  const deps = createDependencies({
    getCurrentContext: () => ({ contexto: 'empresa', groupId: 'g1', empresaId: 'e1' }),
    getStore: () => [{ id: 'e1', group_id: 'g1' }],
  });
  for (const before of [
    { id: 'r1', group_id: 'g2', empresa_id: 'e1' },
    { id: 'r1', group_id: 'g1', empresa_id: 'e2' },
    { id: 'r1', group_id: 'g1', empresas_vinculadas: [{ empresa_id: 'e1', ativo: false }] },
  ]) {
    assert.throws(() => run('User', deps, { group_id: 'g1', empresa_id: 'e1', cargo: 'Compras' }, before),
      /usuário não está disponível/);
  }
  assert.equal(run('User', deps, { cargo: 'Compras' }, { id: 'r1', empresa_id: 'e1' }).payload.cargo, 'Compras');
});

test('edição local de usuário mantém a empresa de origem e o contexto de sessão', () => {
  const before = { id: 'r1', group_id: 'g1', empresa_id: 'e2', empresas_vinculadas: ['e1', 'e2'] };
  const deps = createDependencies({
    getCurrentContext: () => ({ contexto: 'empresa', groupId: 'g1', empresaId: 'e1' }),
    stampRecordContext: (_entity, patch) => ({ ...patch, group_id: 'g1', empresa_id: 'e1' }),
  });
  const { initialRecord } = run('User', deps, {
    cargo: 'Compras', grupo_id: 'outro', empresa_padrao_id: 'e1', contexto_atual: 'grupo',
  }, before);
  assert.deepEqual(initialRecord, { cargo: 'Compras' });
  assert.deepEqual({ ...before, ...initialRecord }, { ...before, cargo: 'Compras' });
});

test('edição administrativa comum preserva identidade e permissões reservadas do usuário local', () => {
  const before = {
    id: 'r1', email: 'fixture@example.test', role: 'user', group_id: 'g1', empresa_id: 'e1',
    grupos_vinculados: [], pode_operar_em_grupo: false, pode_ver_todas_empresas: false,
  };
  const deps = createDependencies({
    getCurrentContext: () => ({ contexto: 'grupo', groupId: 'g1' }),
  });
  const { initialRecord } = run('User', deps, {
    id: 'substituto', email: 'outro@example.test', role: 'admin', _app_role: 'admin', mestre_local: true,
    grupos_vinculados: [{ grupo_id: 'g2' }], pode_operar_em_grupo: true, pode_ver_todas_empresas: true,
    cargo: 'Compras',
  }, before);
  assert.deepEqual(initialRecord, { cargo: 'Compras' });
});

test('edição local de perfil exige seu escopo e preserva grupo e empresa originais', () => {
  const profile = { id: 'r1', group_id: 'g1', empresa_id: 'a' };
  const company = createDependencies({
    getCurrentContext: () => ({ groupId: 'g1', empresaId: 'a', contexto: 'empresa' }),
  });
  assert.throws(() => run('PerfilAcesso', company, {}, { ...profile, empresa_id: 'b' }), /fora do contexto/);
  assert.throws(() => run('PerfilAcesso', company, {}, { ...profile, group_id: 'outro' }), /fora do contexto/);
  assert.throws(() => run('PerfilAcesso', company, {}, { ...profile, empresa_id: null }), /fora do contexto/);
  const result = run('PerfilAcesso', company, { nome: 'Novo', group_id: 'outro', grupo_id: 'outro', empresa_id: 'b' }, profile);
  assert.deepEqual(result.payload, { nome: 'Novo' });
  assert.deepEqual(result.initialRecord, { nome: 'Novo' });
});

test('gravação local de permissões recalcula segregação e recusa conflitos críticos', () => {
 const profile = { id: 'r1', group_id: 'g1', empresa_id: 'a' };
 const scope = createDependencies({
  getCurrentContext: () => ({ groupId: 'g1', empresaId: 'a', contexto: 'empresa' }),
 });
 assert.throws(() => run('PerfilAcesso', scope, {
  permissoes: { cadastros_gerais: { fornecedores: ['criar'] }, financeiro: { contas_pagar: ['aprovar'] } },
  conflitos_sod_detectados: [],
 }, profile), /conflitos críticos/);
 const result = run('PerfilAcesso', scope, { conflitos_sod_detectados: [] }, {
  ...profile, permissoes: { fiscal: { nfe: ['criar', 'excluir'] } },
 });
 assert.deepEqual(result.payload.conflitos_sod_detectados.map(({ regra }) => regra), ['SoD-004']);
});

test('perfil local rejeita permissões malformadas e preserva ações legadas válidas', () => {
 const before = { id: 'r1', group_id: 'g1', empresa_id: 'a' };
 const scope = createDependencies({
  getCurrentContext: () => ({ groupId: 'g1', empresaId: 'a', contexto: 'empresa' }),
 });
 for (const permissoes of [true, [], { Comercial: ['editar'] }, { Comercial: { Pedidos: 'editar' } },
  { Comercial: { Pedidos: ['visualizar', 42] } }]) {
  assert.throws(() => run('PerfilAcesso', scope, { permissoes }, before), /Formato de permissões/);
 }
 const permissoes = { Comercial: { Pedidos: ['visualizar', 'acao-legada'] } };
 assert.deepEqual(run('PerfilAcesso', scope, { permissoes }, before).payload.permissoes, permissoes);
});
