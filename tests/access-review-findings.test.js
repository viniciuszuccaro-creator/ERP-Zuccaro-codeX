import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAccessReviewFindings, readAccessReviewOverview } from '../src/components/administracao-sistema/gestao-acessos/accessReviewFindings.js';

test('review findings use only verified counts and ignore attached personal fields', () => {
  const findings = buildAccessReviewFindings(
    { ativos: 4, administradoresAtivos: 1, nome: 'Dado pessoal' },
    { days: 30, inativacoes: 1, reativacoes: 2, concessoesLeitura: 3, revogacoesLeitura: 1, reason: 'Justificativa privada' },
  );
  assert.deepEqual(findings.map(({ key }) => key), ['administradores', 'reativacoes', 'permissoes-leitura']);
  assert.match(findings[0].evidence, /1 de 4/);
  assert.match(findings[1].evidence, /2 reativações/);
  assert.match(findings[2].evidence, /3 concedidas e 1 revogadas/);
  assert.doesNotMatch(JSON.stringify(findings), /Dado pessoal|Justificativa privada/);
});

test('missing, inconsistent or empty counts produce no review findings', () => {
  assert.deepEqual(buildAccessReviewFindings(), []);
  assert.deepEqual(buildAccessReviewFindings(
    { ativos: 2, administradoresAtivos: 3 },
    { days: 90, inativacoes: 1, reativacoes: 2, concessoesLeitura: 2, revogacoesLeitura: 1 },
  ), []);
  assert.deepEqual(buildAccessReviewFindings(
    { ativos: 2, administradoresAtivos: 0 },
    { days: 30, inativacoes: 0, reativacoes: 0 },
  ), []);
});

test('access overview preserves confirmed zero counts and rejects malformed indicators', () => {
  const summary = { ativos: 0, inativos: 0 };
  const activity = { days: 30, inativacoes: 0, reativacoes: 0 };
  assert.deepEqual(readAccessReviewOverview({ summary, activity }), { summary, activity });
  assert.deepEqual(readAccessReviewOverview(), { summary: undefined, activity: undefined });
  assert.deepEqual(readAccessReviewOverview({
    summary: { ...summary, administradoresAtivos: 1 },
    activity: { ...activity, revogacoesLeitura: -1 },
  }), { summary: undefined, activity: undefined });
  assert.equal(readAccessReviewOverview({ summary: { ativos: "0", inativos: 0 } }).summary, undefined);
  assert.equal(readAccessReviewOverview({ activity: { ...activity, days: 7 } }).activity, undefined);
});
