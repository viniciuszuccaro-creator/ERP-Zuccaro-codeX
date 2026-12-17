import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  buildResumoFinanceiro,
  resolveResumoDisplay,
  formatResumoBRL,
} from '../src/components/lib/dashboardFinancialSummaryPolicy.js';

const ok = { state: 'ok' };

test('formatResumoBRL: null/undefined/vazio/NaN são indisponíveis, zero real é R$ 0,00', () => {
  assert.equal(formatResumoBRL(null), 'Indisponível');
  assert.equal(formatResumoBRL(undefined), 'Indisponível');
  assert.equal(formatResumoBRL(''), 'Indisponível');
  assert.equal(formatResumoBRL('abc'), 'Indisponível');
  assert.match(formatResumoBRL(0), /^R\$\s0,00$/);
  assert.match(formatResumoBRL(1234.5), /^R\$\s1\.234,50$/);
});

test('estados erro/carregando/sem_acesso/sem_contexto/parcial nunca viram R$ 0,00', () => {
  const casos = {
    erro: 'Indisponível',
    carregando: 'Carregando...',
    sem_acesso: 'Sem acesso',
    sem_contexto: 'Sem contexto',
    parcial: 'Parcial',
  };
  for (const [state, texto] of Object.entries(casos)) {
    const d = resolveResumoDisplay({ state }, 0);
    assert.equal(d.text, texto);
    assert.equal(d.available, false);
  }
});

test('zero confirmado com estado ok é exibido como R$ 0,00 e disponível', () => {
  const r = buildResumoFinanceiro({
    receitasPendentes: 0, despesasPendentes: 0, fluxoCaixa: 0,
    states: { receber: ok, pagar: ok, fluxoCaixa: ok },
  });
  assert.match(r.receitas.text, /^R\$\s0,00$/);
  assert.equal(r.receitas.available, true);
  assert.equal(r.saldoPositivo, true);
});

test('falha só em Contas a Pagar não zera Receitas; saldo fica indisponível e neutro', () => {
  const r = buildResumoFinanceiro({
    receitasPendentes: 500, despesasPendentes: 0, fluxoCaixa: 500,
    states: { receber: ok, pagar: { state: 'erro' }, fluxoCaixa: { state: 'erro' } },
  });
  assert.match(r.receitas.text, /500,00/);
  assert.equal(r.despesas.text, 'Indisponível');
  assert.equal(r.saldo.text, 'Indisponível');
  assert.equal(r.saldoPositivo, null);
});

test('saldo negativo é sinalizado; sem states usa apenas validade do número', () => {
  const neg = buildResumoFinanceiro({
    receitasPendentes: 100, despesasPendentes: 400, fluxoCaixa: -300,
    states: { receber: ok, pagar: ok, fluxoCaixa: ok },
  });
  assert.equal(neg.saldoPositivo, false);
  const semStates = buildResumoFinanceiro({ receitasPendentes: null, despesasPendentes: 10, fluxoCaixa: undefined });
  assert.equal(semStates.receitas.text, 'Indisponível');
  assert.equal(semStates.saldoPositivo, null);
});

test('Dashboard e FinancialSummary usam valores efetivos + estados oficiais', () => {
  const dash = readFileSync(new URL('../src/pages/Dashboard.jsx', import.meta.url), 'utf8');
  assert.match(dash, /<FinancialSummary receitasPendentes=\{vmEffective\.receitasPendentes\} despesasPendentes=\{vmEffective\.despesasPendentes\} fluxoCaixa=\{vmEffective\.fluxoCaixa\} states=\{vmStates\} \/>/);
  const comp = readFileSync(new URL('../src/components/dashboard/FinancialSummary.jsx', import.meta.url), 'utf8');
  assert.match(comp, /buildResumoFinanceiro/);
  assert.doesNotMatch(comp, /\.toLocaleString\(/);
});
