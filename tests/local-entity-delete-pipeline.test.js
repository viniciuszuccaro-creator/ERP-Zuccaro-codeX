import assert from 'node:assert/strict';
import test from 'node:test';

import { runLocalEntityDeletePipeline } from '../src/api/localEntityDeletePipeline.js';

const createDependencies = (records = [], overrides = {}) => ({
  historicoEstoqueEntities: [],
  isTituloFinanceiro: () => false,
  notaFiscalEntities: [],
  getCurrentContext: () => ({ groupId: 'g', contexto: 'grupo' }),
  loadDb: () => ({ entities: { Cliente: records } }),
  getStore: (db, entityName) => db.entities[entityName] || records,
  assertTituloOnDelete: () => {},
  assertOpOnDelete: () => {},
  assertEntregaOnDelete: () => {},
  assertNotaFiscalOnDelete: () => {},
  assertMutationAllowed: () => {},
  markRecordDeleted: () => {},
  saveDb: () => {},
  notify: () => {},
  auditMutation: () => {},
  ...overrides,
});

test('historico de estoque falha antes de carregar ou marcar o registro', () => {
  const calls = [];
  const dependencies = createDependencies([], {
    historicoEstoqueEntities: ['MovimentacaoEstoque'],
    loadDb: () => { calls.push('load'); return {}; },
    markRecordDeleted: () => calls.push('mark'),
  });

  assert.throws(() => runLocalEntityDeletePipeline({
    entityName: 'MovimentacaoEstoque',
    id: 'm1',
    dependencies,
  }), /Exclusao de historico bloqueada/);
  assert.deepEqual(calls, []);
});

test('titulo financeiro valida o registro atual antes da permissao e do marcador', () => {
  const records = [{ id: 't1', status: 'Pendente' }];
  const calls = [];
  runLocalEntityDeletePipeline({
    entityName: 'ContaReceber',
    id: 't1',
    dependencies: createDependencies(records, {
      isTituloFinanceiro: () => true,
      getStore: () => records,
      assertTituloOnDelete: (record) => calls.push(['policy', record.id]),
      assertMutationAllowed: (...args) => calls.push(['permission', ...args]),
      markRecordDeleted: () => calls.push(['mark']),
      saveDb: () => calls.push(['save']),
      notify: () => calls.push(['notify']),
      auditMutation: () => calls.push(['audit']),
    }),
  });

  assert.deepEqual(calls, [
    ['policy', 't1'],
    ['permission', 'ContaReceber', 'excluir', 't1'],
    ['mark'],
    ['save'],
    ['notify'],
    ['audit'],
  ]);
});

test('registro ausente recebe marcador idempotente sem salvar, notificar ou auditar', () => {
  const calls = [];
  const result = runLocalEntityDeletePipeline({
    entityName: 'Cliente',
    id: 'ausente',
    dependencies: createDependencies([], {
      markRecordDeleted: (...args) => calls.push(['mark', ...args]),
      saveDb: () => calls.push(['save']),
      notify: () => calls.push(['notify']),
      auditMutation: () => calls.push(['audit']),
    }),
  });

  assert.deepEqual(result, { success: true });
  assert.deepEqual(calls, [['mark', 'Cliente', 'ausente']]);
});

test('registro existente e removido antes de persistir, notificar e auditar', () => {
  const records = [{ id: 'c1', nome: 'Cliente' }];
  const calls = [];
  runLocalEntityDeletePipeline({
    entityName: 'Cliente',
    id: 'c1',
    dependencies: createDependencies(records, {
      markRecordDeleted: () => calls.push('mark'),
      saveDb: () => calls.push('save'),
      notify: (entity, action, record) => calls.push([entity, action, record.id]),
      auditMutation: (entity, action, options) => calls.push([entity, action, options.recordId]),
    }),
  });

  assert.deepEqual(records, []);
  assert.deepEqual(calls, [
    'mark',
    'save',
    ['Cliente', 'delete', 'c1'],
    ['Cliente', 'Exclusao', 'c1'],
  ]);
});

test('guards especializados sao aplicados somente a sua familia de entidade', () => {
  const cases = [
    ['OrdemProducao', 'op'],
    ['Entrega', 'entrega'],
    ['NotaFiscal', 'fiscal'],
  ];
  for (const [entityName, expected] of cases) {
    const calls = [];
    runLocalEntityDeletePipeline({
      entityName,
      id: 'r1',
      dependencies: createDependencies([{ id: 'r1' }], {
        notaFiscalEntities: ['NotaFiscal'],
        getStore: () => [{ id: 'r1' }],
        assertOpOnDelete: () => calls.push('op'),
        assertEntregaOnDelete: () => calls.push('entrega'),
        assertNotaFiscalOnDelete: () => calls.push('fiscal'),
      }),
    });
    assert.deepEqual(calls, [expected]);
  }
});

test('perfil vinculado no armazenamento local não pode ser excluído, mesmo se o usuário estiver fora da lista exibida', () => {
  const perfil = { id: 'perfil', group_id: 'g' };
  const outroPerfil = { id: 'livre', group_id: 'g' };
  const db = {
    entities: {
      PerfilAcesso: [perfil, outroPerfil],
      User: [{ id: 'usuario-antigo', empresa_id: 'b', perfil_acesso_id: 'perfil', disabled: true }],
    },
  };
  const effects = [];
  const dependencies = createDependencies([], {
    loadDb: () => db,
    assertMutationAllowed: (_entity, _action, id) => effects.push(['permission', id]),
    markRecordDeleted: (_entity, id) => effects.push(['mark', id]),
    saveDb: () => effects.push(['save']),
  });
  const remove = (id) => runLocalEntityDeletePipeline({ entityName: 'PerfilAcesso', id, dependencies });

  assert.throws(() => remove('perfil'), /vinculado/);
  assert.deepEqual(db.entities.PerfilAcesso, [perfil, outroPerfil]);
  assert.deepEqual(effects, [['permission', 'perfil']]);

  assert.deepEqual(remove('livre'), { success: true });
  assert.deepEqual(db.entities.PerfilAcesso, [perfil]);
  assert.deepEqual(effects.slice(1), [['permission', 'livre'], ['mark', 'livre'], ['save']]);
});

test('exclusão local respeita o grupo e exige contexto de grupo para perfil compartilhado', () => {
 const records = [
  { id: 'proprio', group_id: 'g', empresa_id: 'a' },
  { id: 'outra-empresa', group_id: 'g', empresa_id: 'b' },
  { id: 'outro-grupo', group_id: 'outro', empresa_id: 'a' },
  { id: 'compartilhado', group_id: 'g' },
 ];
 const marked = [];
 let scope = { groupId: 'g', empresaId: 'a', contexto: 'empresa' };
 const dependencies = createDependencies(records, {
  getCurrentContext: () => scope,
  getStore: (_db, entity) => entity === 'PerfilAcesso' ? records : [],
  markRecordDeleted: (_entity, id) => marked.push(id),
 });
 const remove = (id) => runLocalEntityDeletePipeline({ entityName: 'PerfilAcesso', id, dependencies });
 for (const id of ['outra-empresa', 'outro-grupo', 'compartilhado']) {
  assert.throws(() => remove(id), /fora do contexto/);
 }
 assert.deepEqual(marked, []);
 remove('proprio');
 scope = { groupId: 'g', empresaId: null, contexto: 'grupo' };
 remove('compartilhado');
 assert.deepEqual(marked, ['proprio', 'compartilhado']);
});
