import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chaveRascunhoEscopo,
  montarSnapshotRascunho,
  validarRascunhoRecuperado,
} from '../src/components/comercial/centralRascunhoNegociacao.js';

test('rascunho: chave exige escopo completo (usuario, grupo, empresa, negociacao)', () => {
  assert.equal(chaveRascunhoEscopo({ userId: 'u1', groupId: 'g1', empresaId: 'e1', negociacaoChave: 'orc-1' }), 'c360:rascunho:u1:g1:e1:orc-1');
  assert.equal(chaveRascunhoEscopo({ userId: 'u1', groupId: 'g1', empresaId: '', negociacaoChave: 'orc-1' }), null);
  assert.equal(chaveRascunhoEscopo({ userId: '', groupId: 'g1', empresaId: 'e1', negociacaoChave: 'orc-1' }), null);
});

test('rascunho: bloqueia recuperação de outra empresa/usuário e sinaliza conflito de versão', () => {
  const snap = montarSnapshotRascunho({
    userId: 'u1',
    groupId: 'g1',
    empresaId: 'e1',
    negociacaoChave: 'orc-10',
    itens: [{ descricao: 'Aço', quantidade: 2 }],
    versao: 'v1',
    agora: new Date('2026-12-22T12:00:00Z'),
  });

  assert.equal(
    validarRascunhoRecuperado(snap, { userId: 'u1', groupId: 'g1', empresaId: 'e2', negociacaoChave: 'orc-10', versaoAtual: 'v1' }).valido,
    false
  );
  assert.equal(
    validarRascunhoRecuperado(snap, { userId: 'u2', groupId: 'g1', empresaId: 'e1', negociacaoChave: 'orc-10', versaoAtual: 'v1' }).valido,
    false
  );

  const mesmaEmp = validarRascunhoRecuperado(snap, {
    userId: 'u1', groupId: 'g1', empresaId: 'e1', negociacaoChave: 'orc-10', versaoAtual: 'v2',
  });
  assert.equal(mesmaEmp.valido, true);
  assert.equal(mesmaEmp.conflitoVersao, true);

  assert.equal(validarRascunhoRecuperado({ itens: 'invalido' }, { userId: 'u1', groupId: 'g1', empresaId: 'e1', negociacaoChave: 'orc-10' }).valido, false);
});
