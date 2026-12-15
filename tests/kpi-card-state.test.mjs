import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  extractHttpMetaTotal,
  fromCadastroStatusValue,
  isKpiPermissionDeniedError,
  kpiCardInteractionProps,
  resolveFornecedorHttpSummary,
  resolveKpiCardState,
} from '../src/components/lib/kpiCardState.js';

const ROOT = process.cwd();

test('resolveKpiCardState distingue sem_contexto, carregando, negado, indisponivel, zero confirmado e pronto', () => {
  const semContexto = resolveKpiCardState({ hasContext: false, value: 10 });
  assert.equal(semContexto.status, 'sem_contexto');
  assert.equal(semContexto.displayValue, '—');
  assert.match(semContexto.subtitle, /Selecione Grupo ou Empresa/i);

  const carregando = resolveKpiCardState({ hasContext: true, isLoading: true, value: null });
  assert.equal(carregando.status, 'carregando');
  assert.equal(carregando.displayValue, '…');
  assert.match(carregando.subtitle, /Carregando/i);

  const negadoRbac = resolveKpiCardState({ hasContext: true, hasPermission: false, value: 5 });
  assert.equal(negadoRbac.status, 'negado');
  assert.equal(negadoRbac.displayValue, 'Bloq.');
  assert.match(negadoRbac.subtitle, /Acesso negado/i);

  const negado403 = resolveKpiCardState({
    hasContext: true,
    hasPermission: true,
    error: Object.assign(new Error('Forbidden'), { status: 403, code: 'FORBIDDEN' }),
    value: null,
  });
  assert.equal(negado403.status, 'negado');
  assert.equal(negado403.isDenied, true);

  const indisponivel = resolveKpiCardState({
    hasContext: true,
    hasPermission: true,
    error: Object.assign(new Error('Service unavailable'), { status: 503 }),
    value: null,
  });
  assert.equal(indisponivel.status, 'indisponivel');
  assert.equal(indisponivel.displayValue, '—');

  const zeroConfirmado = resolveKpiCardState({
    hasContext: true,
    hasPermission: true,
    value: 0,
    zeroSubtitle: '0 clientes (confirmado)',
  });
  assert.equal(zeroConfirmado.status, 'zero');
  assert.equal(zeroConfirmado.displayValue, '0');
  assert.equal(zeroConfirmado.numericValue, 0);
  assert.equal(zeroConfirmado.subtitle, '0 clientes (confirmado)');

  const pronto = resolveKpiCardState({
    hasContext: true,
    hasPermission: true,
    value: 1245,
    readySubtitle: '1.200 ativos',
  });
  assert.equal(pronto.status, 'pronto');
  assert.equal(pronto.numericValue, 1245);
  assert.equal(pronto.subtitle, '1.200 ativos');

  const moeda = resolveKpiCardState({
    hasContext: true,
    value: 1500.5,
    format: 'currency',
  });
  assert.equal(moeda.status, 'pronto');
  assert.match(moeda.displayValue, /^R\$ 1\.500,50$/);
});

test('isKpiPermissionDeniedError identifica 401/403 e codigos de autorizacao', () => {
  assert.equal(isKpiPermissionDeniedError({ status: 403 }), true);
  assert.equal(isKpiPermissionDeniedError({ status: 401 }), true);
  assert.equal(isKpiPermissionDeniedError({ code: 'PERMISSION_DENIED' }), true);
  assert.equal(isKpiPermissionDeniedError({ status: 500, message: 'Internal error' }), false);
  assert.equal(isKpiPermissionDeniedError(null), false);
});

test('extractHttpMetaTotal extrai meta.total autoritativo e rejeita valores invalidos', () => {
  assert.equal(extractHttpMetaTotal({ data: [], meta: { total: 0 } }), 0);
  assert.equal(extractHttpMetaTotal({ data: [{}], meta: { total: 147 } }), 147);
  assert.equal(extractHttpMetaTotal({ total: 12 }), 12);
  assert.equal(extractHttpMetaTotal({ data: [], meta: {} }), null);
  assert.equal(extractHttpMetaTotal({ meta: { total: -1 } }), null);
  assert.equal(extractHttpMetaTotal(null), null);
});

test('resolveFornecedorHttpSummary diferencia total exato, zero confirmado e pagina truncada hasMore=true', () => {
  const zero = resolveFornecedorHttpSummary({ items: [], hasMore: false });
  assert.equal(zero.exact, true);
  assert.equal(zero.total, 0);
  assert.equal(zero.ativos, 0);

  const exact = resolveFornecedorHttpSummary({
    items: [
      { id: '1', ativo: true, status: 'Ativo' },
      { id: '2', ativo: false, status: 'Inativo' },
      { id: '3', ativo: true, status: 'Ativo' },
    ],
    hasMore: false,
  });
  assert.equal(exact.exact, true);
  assert.equal(exact.total, 3);
  assert.equal(exact.ativos, 2);

  const truncated = resolveFornecedorHttpSummary({
    items: Array.from({ length: 100 }, (_, i) => ({ id: String(i), ativo: true })),
    hasMore: true,
  });
  assert.equal(truncated.exact, false);
  assert.equal(truncated.total, null);
  assert.match(truncated.unavailableReason || '', /Mais de 100/);

  const withMetaTotal = resolveFornecedorHttpSummary({
    data: { items: [{ id: '1', ativo: true }], hasMore: true },
    meta: { total: 350 },
  });
  assert.equal(withMetaTotal.exact, true);
  assert.equal(withMetaTotal.total, 350);
  assert.equal(withMetaTotal.ativos, null);
});

test('fromCadastroStatusValue mapeia todos os estados de useCadastroHttpKpi', () => {
  assert.equal(fromCadastroStatusValue('—').status, 'sem_contexto');
  assert.equal(fromCadastroStatusValue('…').status, 'carregando');
  assert.equal(fromCadastroStatusValue('Acesso restrito').status, 'negado');
  assert.equal(fromCadastroStatusValue('Indisponível').status, 'indisponivel');
  const zero = fromCadastroStatusValue(0, { zeroSubtitle: '0 clientes (confirmado)' });
  assert.equal(zero.status, 'zero');
  assert.equal(zero.subtitle, '0 clientes (confirmado)');
  const pronto = fromCadastroStatusValue(42, { readySubtitle: '40 ativos' });
  assert.equal(pronto.status, 'pronto');
  assert.equal(pronto.displayValue, '42');
});

test('contrato de telas: KPIsComercial, KPIsCompras e KPIsEstoque usam estados explicitos e sem max-h-[90px]', () => {
  const comercial = fs.readFileSync(path.join(ROOT, 'src/components/comercial/comercial-launchpad/KPIsComercial.jsx'), 'utf8');
  assert.match(comercial, /fromCadastroStatusValue/);
  assert.match(comercial, /data-kpi-card="clientes"/);

  const compras = fs.readFileSync(path.join(ROOT, 'src/components/compras/compras-launchpad/KPIsCompras.jsx'), 'utf8');
  assert.match(compras, /fromCadastroStatusValue/);
  assert.match(compras, /data-kpi-state=/);
  assert.doesNotMatch(compras, /max-h-\[90px\]/);

  const estoque = fs.readFileSync(path.join(ROOT, 'src/components/estoque/estoque-launchpad/KPIsEstoque.jsx'), 'utf8');
  assert.match(estoque, /fromCadastroStatusValue/);
  assert.match(estoque, /Agregação pendente na API/);
  assert.doesNotMatch(estoque, /max-h-\[90px\]/);

  const financeiro = fs.readFileSync(path.join(ROOT, 'src/components/financeiro/KPIsFinanceiroLaunchpad.jsx'), 'utf8');
  assert.match(financeiro, /fromCadastroStatusValue/);
  assert.match(financeiro, /data-kpi-state=/);
  assert.doesNotMatch(financeiro, /max-h-\[90px\]/);
  assert.doesNotMatch(financeiro, /\/ 1000\)\.toFixed\(0\)/);

  const producao = fs.readFileSync(path.join(ROOT, 'src/components/producao/producao-launchpad/KPIsProducao.jsx'), 'utf8');
  assert.match(producao, /fromCadastroStatusValue/);
  assert.match(producao, /data-kpi-state=/);

  const expedicao = fs.readFileSync(path.join(ROOT, 'src/components/expedicao/expedicao-launchpad/KPIsExpedicao.jsx'), 'utf8');
  assert.match(expedicao, /resolveKpiCardState/);
  assert.match(expedicao, /data-kpi-state=/);
  assert.doesNotMatch(expedicao, /max-h-\[90px\]/);
});

test('kpiCardInteractionProps habilita drill-down por clique e teclado', () => {
  assert.deepEqual(kpiCardInteractionProps('clientes', null), {});
  const calls = [];
  const props = kpiCardInteractionProps('clientes', (k) => calls.push(k));
  assert.equal(props.role, 'button');
  assert.equal(props.tabIndex, 0);
  props.onClick();
  props.onKeyDown({ key: 'Enter', preventDefault: () => {} });
  props.onKeyDown({ key: ' ', preventDefault: () => {} });
  assert.deepEqual(calls, ['clientes', 'clientes', 'clientes']);
});
