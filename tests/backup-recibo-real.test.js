import test from 'node:test';
import assert from 'node:assert/strict';
import { applyBackupOnCreate, avaliarReciboBackup, buildBackupEntitySnapshot } from '../src/components/lib/viradaProducaoPolicy.js';

const scope = { groupId: 'g1', empresaId: 'e1' };
const recibo = () => applyBackupOnCreate({
  record: { id: 'b1', group_id: 'g1', empresa_id: 'e1', status: 'Concluido' },
  snapshotDados: buildBackupEntitySnapshot({}, scope),
});

test('recibo real do backend: concluído, íntegro e restaurável', () => {
  const r = avaliarReciboBackup(recibo());
  assert.deepEqual(r, { concluido: true, integro: true, restauravel: true });
});

test('sem recibo (null, vazio ou resposta de falha) não há sucesso nem restauração', () => {
  for (const v of [null, undefined, {}, { status: 'Em Progresso' }]) {
    const r = avaliarReciboBackup(v);
    assert.equal(r.integro, false);
    assert.equal(r.restauravel, false);
  }
});

test('status concluído sem hash/snapshot (valor simulado no cliente) é recusado', () => {
  const falso = { id: 'b2', group_id: 'g1', status: 'Concluído', numero_backup: `BKP-${Date.now()}`, hash_integridade: 'sha256:random123', quantidade_total_registros: 1500, validacao_integridade: { arquivo_integro: true, pode_restaurar: true } };
  const r = avaliarReciboBackup(falso);
  assert.equal(r.concluido, true);
  assert.equal(r.integro, false);
  assert.equal(r.restauravel, false);
});

test('artefato com integridade reprovada não é restaurável', () => {
  const b = recibo();
  b.validacao_integridade = { ...b.validacao_integridade, arquivo_integro: false };
  const r = avaliarReciboBackup(b);
  assert.equal(r.integro, true);
  assert.equal(r.restauravel, false);
});
