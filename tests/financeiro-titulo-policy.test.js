import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import {
  assertTituloOnCreate,
  assertTituloOnDelete,
  assertTituloOnUpdate,
  canaisCobrancaDisponiveis,
  findDuplicateTitulo,
  pertenceAEmpresa,
  podeSimularBaixaReceber,
  tituloAdmiteSimulacao,
  resumirConfiguracoesCobranca,
  tituloCobrancaNoEscopo,
  tituloIdempotencyKey,
  tituloSettlementPermissionActions,
} from '../src/components/lib/financeiroTituloPolicy.js';

const titulo = {
  id: 'cr-1',
  empresa_id: 'cpa-aco',
  pedido_id: 'ped-1',
  numero_parcela: '1/3',
  valor: 100,
  valor_recebido: 100,
  status: 'Recebido',
  origem_tipo: 'pedido',
};

test('liquidated titles cannot be deleted', () => {
  assert.throws(() => assertTituloOnDelete(titulo), /Nao excluir titulo liquidado/);
  assert.doesNotThrow(() => assertTituloOnDelete({ ...titulo, status: 'Pendente' }));
});

test('settled amount and order link stay frozen after baixa', () => {
  assert.throws(
    () => assertTituloOnUpdate({ before: titulo, patch: { valor: 80 } }),
    /recalculados apos baixa/,
  );
  assert.throws(
    () => assertTituloOnUpdate({ before: titulo, patch: { valor_recebido: 50 } }),
    /recalculados apos baixa/,
  );
  assert.throws(
    () => assertTituloOnUpdate({ before: titulo, patch: { pedido_id: '' } }),
    /recalculados apos baixa/,
  );
});

test('retry of the same settlement is idempotent', () => {
  const decision = assertTituloOnUpdate({
    before: titulo,
    patch: { status: 'Recebido', data_recebimento: '2026-09-07' },
  });
  assert.equal(decision.reuse.id, 'cr-1');
});

test('conciliation after settlement requires conciliar path', () => {
  const decision = assertTituloOnUpdate({
    before: titulo,
    patch: { status: 'Conciliado', data_conciliacao: '2026-09-08' },
  });
  assert.equal(decision.conciliation, true);
  assert.equal(decision.record.status, 'Conciliado');
  assert.equal(decision.record.valor, 100);
});

test('cancel after settlement is blocked', () => {
  assert.throws(
    () => assertTituloOnUpdate({ before: titulo, patch: { status: 'Cancelado' } }),
    /Estorno deve preservar historico/,
  );
});

test('estorno keeps the original value and history', () => {
  const decision = assertTituloOnUpdate({
    before: titulo,
    patch: { status: 'Estornado' },
  });
  assert.equal(decision.estorno, true);
  assert.equal(decision.record.valor, 100);
  assert.equal(decision.record.pedido_id, 'ped-1');
  assert.equal(decision.record.historico_eventos.at(-1).acao, 'estorno');
});

test('duplicate receivable from the same order installment is reused', () => {
  const incoming = {
    empresa_id: 'cpa-aco',
    pedido_id: 'ped-1',
    numero_parcela: '1',
    origem_tipo: 'pedido',
    valor: 100,
  };
  assert.equal(tituloIdempotencyKey(incoming), tituloIdempotencyKey(titulo));
  assert.equal(findDuplicateTitulo(incoming, [titulo])?.id, 'cr-1');
  assert.equal(assertTituloOnCreate({ record: incoming, titles: [titulo] }).reuse.id, 'cr-1');
});

test('payment of another company is blocked', () => {
  assert.throws(
    () => assertTituloOnUpdate({ before: titulo, patch: { empresa_id: '3z' } }),
    /empresa correta/,
  );
});

test('settlement permission actions include baixa aliases', () => {
  assert.deepEqual(tituloSettlementPermissionActions('ContaReceber'), ['receber', 'baixar', 'liquidar']);
  assert.deepEqual(tituloSettlementPermissionActions('ContaPagar'), ['pagar', 'baixar', 'liquidar']);
});

test('finance persistence blocks delete of settled titles and closes caixa/conciliacao fail-open', async () => {
  const client = await readFile(new URL('../src/api/localBase44Client.js', import.meta.url), 'utf8');
  const updateTransitions = await readFile(new URL('../src/api/localEntityUpdateTransitions.js', import.meta.url), 'utf8');
  const fluxo = await readFile(new URL('../src/components/lib/useFluxoPedido.jsx', import.meta.url), 'utf8');
  const lote = await readFile(new URL('../src/components/financeiro/LiquidacaoEmLote.jsx', import.meta.url), 'utf8');
  const ordens = await readFile(new URL('../src/components/financeiro/caixa-central/OrdensLiquidacaoPendentes.jsx', import.meta.url), 'utf8');
  const pdv = await readFile(new URL('../src/components/financeiro/CaixaPDVCompleto.jsx', import.meta.url), 'utf8');
  const liquidar = await readFile(new URL('../src/components/financeiro/caixa-central/LiquidarReceberPagar.jsx', import.meta.url), 'utf8');
  const conciliacao = await readFile(new URL('../src/components/financeiro/ConciliacaoEmLote.jsx', import.meta.url), 'utf8');
  const tab = await readFile(new URL('../src/components/financeiro/ConciliacaoBancariaTab.jsx', import.meta.url), 'utf8');
  const payment = await readFile(new URL('../base44/functions/paymentStatusManager/entry.ts', import.meta.url), 'utf8');
  const guard = await readFile(new URL('../base44/functions/_lib/security/entityGuardPolicy/entry.ts', import.meta.url), 'utf8');

  assert.match(client, /assertTituloOnDelete/);
  assert.match(client, /assertLocalTituloSettlementAllowed/);
  assert.match(client, /ContaReceber: \{ module: 'Financeiro'/);
  assert.match(client, /applyLocalEntityUpdateTransitions/);
  assert.match(updateTransitions, /decision\.conciliation/);
  assert.match(updateTransitions, /assertMutationAllowed\(entityName, 'conciliar'/);
  assert.match(fluxo, /origem_documento_id: `\$\{pedido\.id\}/);
  assert.match(lote, /Sem permissão para baixa manual/);
  assert.doesNotMatch(ordens, /canEdit\('Financeiro', 'Caixa'\)/);
  assert.match(ordens, /ContaReceber', 'receber'/);
  assert.doesNotMatch(pdv, /canEdit\('Financeiro', 'Contas a Receber'\)/);
  assert.match(pdv, /podeLiquidarTitulosReceber/);
  assert.doesNotMatch(liquidar, /hasPermission\("Financeiro", null, "editar"\)/);
  assert.match(conciliacao, /podeConciliar/);
  assert.match(conciliacao, /updateInContext\('ContaReceber'/);
  assert.doesNotMatch(tab, /canEdit\('Financeiro'/);
  assert.match(tab, /'conciliar'/);
  assert.match(payment, /assertFinanceSettlementPermission/);
  assert.match(payment, /Estorno deve preservar historico/);
  assert.match(guard, /'baixar'/);
});

test('escopo de cobrança exige empresa exata e rejeita grupos contraditórios', () => {
  const empresa = 'empresa-a';
  const grupo = 'grupo-a';
  const escopo = { empresa_id: empresa, grupo_id: grupo };
  assert.equal(pertenceAEmpresa(escopo, grupo, empresa), true);
  assert.equal(pertenceAEmpresa({ empresa_id: empresa }, grupo, empresa), true);
  assert.equal(pertenceAEmpresa({ ...escopo, group_id: 'grupo-b' }, grupo, empresa), false);
  assert.equal(pertenceAEmpresa({ ...escopo, grupo_empresarial_id: 'grupo-b' }, grupo, empresa), false);
  assert.equal(pertenceAEmpresa(escopo, grupo, 'empresa-b'), false);
  assert.equal(pertenceAEmpresa({ group_id: grupo }, grupo, empresa), false);
  assert.equal(pertenceAEmpresa(escopo, grupo, null), false);
});

test('canais de cobrança respeitam os toggles e distinguem consulta pendente de ausência de configuração', () => {
  const config = { habilitar_pix: false, habilitar_boleto: true };
  assert.deepEqual(canaisCobrancaDisponiveis(config, false), { pix: false, boleto: false, link: true });
  assert.deepEqual(canaisCobrancaDisponiveis(config, true), { pix: false, boleto: true, link: true });
  assert.deepEqual(canaisCobrancaDisponiveis({ habilitar_pix: "false" }, true), { pix: false, boleto: false, link: true });
  assert.deepEqual(canaisCobrancaDisponiveis(null, true), { pix: true, boleto: true, link: true });
});

test('tabela recebe apenas resumo das configurações autorizadas de cobrança', () => {
  const rows = [
    { empresa_id: 'a', group_id: 'g', ativo: true, api_key: 'sintético' },
    { empresa_id: 'b', grupo_id: 'g', ativo: false, client_secret: 'sintético' },
    { empresa_id: 'a', group_id: 'g', grupo_id: 'outro', ativo: true },
    { empresa_id: 'c', group_id: 'outro', ativo: true },
    { empresa_id: 'd', ativo: true },
  ];
  assert.deepEqual(resumirConfiguracoesCobranca(rows, 'g', 'a'), [{ empresa_id: 'a', ativo: true }]);
  assert.deepEqual(resumirConfiguracoesCobranca(rows, 'g', null), [
    { empresa_id: 'a', ativo: true }, { empresa_id: 'b', ativo: false },
  ]);
  assert.deepEqual(resumirConfiguracoesCobranca(rows, null, 'a'), []);
});

test('ação de cobrança usa o título da lista atual e rejeita outra empresa ou grupo', () => {
  const a = { id: 'a', empresa_id: 'um', group_id: 'grupo' };
  const b = { id: 'b', empresa_id: 'dois', group_id: 'grupo' };
  const c = { id: 'c', empresa_id: 'um', group_id: 'grupo', grupo_id: 'outro' };
  const rows = [a, b, c];
  assert.equal(tituloCobrancaNoEscopo(rows, 'a', 'grupo', 'um'), a);
  assert.equal(tituloCobrancaNoEscopo(rows, 'b', 'grupo', null), b);
  assert.equal(tituloCobrancaNoEscopo(rows, 'b', 'grupo', 'um'), null);
  assert.equal(tituloCobrancaNoEscopo(rows, 'c', 'grupo', 'um'), null);
  assert.equal(tituloCobrancaNoEscopo(rows, 'ausente', 'grupo', 'um'), null);
});

test('simulação exige permissões de simular e baixar, e um título simulado sem recebimento', () => {
  const permissao = (acoes) => (modulo, secao, acao) =>
    modulo === 'Financeiro' && secao === 'ContaReceber' && acoes.includes(acao);
  assert.equal(podeSimularBaixaReceber(permissao(['simular_pagamento'])), false);
  assert.equal(podeSimularBaixaReceber(permissao(['baixar'])), false);
  assert.equal(podeSimularBaixaReceber(permissao(['simular_pagamento', 'liquidar'])), true);
  const titulo = { status_cobranca: 'gerada_simulada', status: 'Pendente', valor_recebido: 0 };
  assert.equal(tituloAdmiteSimulacao(titulo), true);
  assert.equal(tituloAdmiteSimulacao({ ...titulo, valor_recebido: 10 }), false);
  assert.equal(tituloAdmiteSimulacao({ ...titulo, status: 'Recebido' }), false);
  assert.equal(tituloAdmiteSimulacao({ ...titulo, status_cobranca: 'gerada' }), false);
  assert.equal(tituloAdmiteSimulacao(null), false);
});
