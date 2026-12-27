import assert from 'node:assert/strict';
import test from 'node:test';
import { preverCondicoesClienteLegado as previa } from '../scripts/legado/mapear-registro-sintetico.mjs';

const id = n => 'abcdef01-0000-4000-8000-' + String(n).padStart(12, '0');
const scope = { groupId: id(1), empresaId: id(2), corte: '2026-01-01' };
const empresa = { group_id: id(1), empresa_id: id(2), ativo: true };
function row() {
  const codes = { codigoCliente: '0001', codigoCondicao: '001' };
  return { ...codes, padrao: true, correspondencias: [{
    ...codes, ...scope, titularidadeComprovada: true, tipoEParcelasComprovados: true, clienteId: id(3),
    vinculo: { ...empresa, cliente_id: id(3), condicao_pagamento_id: null },
    condicao: { group_id: id(1), id: id(4), ativo: true },
    autorizacao: { ...empresa, condicao_pagamento_id: id(4) },
  }] };
}
const check = (rows, expected) => {
  const before = structuredClone(rows);
  const { linhas, importado_operacional } = previa(rows, scope);
  assert.equal(importado_operacional, false);
  assert.deepEqual(rows, before);
  assert.deepEqual(linhas.map(l => l.situacao), expected);
  for (const l of linhas) assert.equal(JSON.stringify(l).includes('condicao_pagamento_id'), false);
};

test('EXETPS sintético sem prova de Empresa preserva os 22 sem padrão e não cria propostas', () => {
  const rows = Array.from({ length: 2639 }, (_, i) => ({
    codigoCliente: String(i+1).padStart(6,'0'), codigoCondicao: '001', padrao: i >= 22,
  }));
  check(rows, rows.map(r => r.padrao ? 'sem_mapa' : 'sem_padrao'));
  const r = row();
  r.padrao = false;
  r.correspondencias[0].vinculo.condicao_pagamento_id = id(8);
  check([r], ['sem_padrao']);
});

test('somente o vínculo positivo comprovado recebe proposta, sem padrão geral nem sobrescrita', () => {
  const r = row();
  const [l] = previa([r], scope).linhas;
  assert.deepEqual(l, { ...scope, codigoCliente: '0001', codigoCondicao: '001',
    clienteId: id(3), situacao: 'candidato', proposta: { condicao_pagamento_id: id(4) } });
  const v = r.correspondencias[0].vinculo;
  v.condicao_pagamento_id = id(4).toUpperCase();
  check([r], ['existente']);
  v.condicao_pagamento_id = id(5);
  check([r], ['divergente']);
  delete v.condicao_pagamento_id;
  check([r], ['sem_preimagem']);
});

test('rejeita ambiguidades na origem, no mapa e no destino inclusive UUID em outra caixa', () => {
  const a = row(), b = row();
  check([a,b], ['ambiguo','ambiguo']);
  check([a, { ...b, padrao: false }], ['ambiguo','sem_padrao']);
  b.codigoCliente = b.correspondencias[0].codigoCliente = '1';
  b.correspondencias[0].vinculo.cliente_id = id(3).toUpperCase();
  check([a,b], ['ambiguo','ambiguo']);
  a.correspondencias.push(null);
  check([a], ['ambiguo']);
});

test('provas ausentes, literais alterados e escopo cruzado bloqueiam o candidato', () => {
  for (const [field, changes, reason] of [
    ['row', { padrao: 1 }, 'padrao_nao_comprovado'],
    ['row', { codigoCliente: 1 }, 'codigo_invalido'],
    ['prova', { corte: '', titularidadeComprovada: 1, groupId: id(8), empresaId: id(8) }, 'escopo_pendente'],
    ['prova', { codigoCliente: '1', clienteId: id(7) }, 'vinculo_pendente'],
    ['vinculo', { ativo: false, group_id: id(8), empresa_id: id(8) }, 'vinculo_pendente'],
    ['prova', { codigoCondicao: '1', tipoEParcelasComprovados: false }, 'condicao_pendente'],
    ['condicao', { ativo: false, group_id: id(8) }, 'condicao_pendente'],
    ['autorizacao', { ativo: false, empresa_id: id(8), condicao_pagamento_id: id(9) }, 'condicao_pendente'],
  ]) for (const [key,value] of Object.entries(changes)) {
    const r = row(), prova = r.correspondencias[0];
    (field === 'row' ? r : field === 'prova' ? prova : prova[field])[key] = value;
    check([r], [reason]);
  }
});

test('sem padrão também denuncia códigos distintos para o mesmo UUID, em qualquer ordem', () => {
  const a = row(), b = row();
  b.padrao = false;
  b.codigoCliente = b.correspondencias[0].codigoCliente = '1';
  b.correspondencias[0].vinculo.cliente_id = id(3).toUpperCase();
  check([a,b], ['ambiguo','sem_padrao']);
  check([b,a], ['sem_padrao','ambiguo']);
});

test('outra condição sem padrão do mesmo Cliente não invalida seu único padrão', () => {
  const a = row(), b = row();
  b.padrao = false;
  b.codigoCondicao = b.correspondencias[0].codigoCondicao = '002';
  b.correspondencias[0].condicao.id = b.correspondencias[0].autorizacao.condicao_pagamento_id = id(5);
  const [other, candidate] = previa([b,a], scope).linhas;
  assert.deepEqual(other, { codigoCliente: '0001', codigoCondicao: '002', situacao: 'sem_padrao' });
  assert.equal(candidate.situacao, 'candidato');
  assert.deepEqual(candidate.proposta, { condicao_pagamento_id: id(4) });
});
