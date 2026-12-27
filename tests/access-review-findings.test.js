import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAccessReviewFindings } from '../src/components/administracao-sistema/gestao-acessos/accessReviewFindings.js';

test('review findings use only verified counts and ignore attached personal fields', () => {
  const findings = buildAccessReviewFindings(
    { ativos: 4, administradoresAtivos: 1, nome: 'Dado pessoal' },
    { days: 30, inativacoes: 1, reativacoes: 2, reason: 'Justificativa privada' },
  );
  assert.deepEqual(findings.map(({ key }) => key), ['administradores', 'reativacoes']);
  assert.match(findings[0].evidence, /1 de 4/);
  assert.match(findings[1].evidence, /2 reativações/);
  assert.doesNotMatch(JSON.stringify(findings), /Dado pessoal|Justificativa privada/);
});

test('missing, inconsistent or empty counts produce no review findings', () => {
  assert.deepEqual(buildAccessReviewFindings(), []);
  assert.deepEqual(buildAccessReviewFindings(
    { ativos: 2, administradoresAtivos: 3 },
    { days: 90, inativacoes: 1, reativacoes: 2 },
  ), []);
  assert.deepEqual(buildAccessReviewFindings(
    { ativos: 2, administradoresAtivos: 0 },
    { days: 30, inativacoes: 0, reativacoes: 0 },
  ), []);
});
