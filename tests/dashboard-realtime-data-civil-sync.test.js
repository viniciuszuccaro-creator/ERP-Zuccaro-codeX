import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { computeRealtimeKpisFromStores } from '../src/components/lib/dashboardKpiPolicy.js';

process.env.TZ = 'America/Sao_Paulo';

// 20/12/2026 22:30 em São Paulo = 21/12/2026 01:30 UTC
const noite = new Date('2026-12-21T01:30:00Z');

test('"hoje" segue o dia civil local (SP), não o dia UTC, após 21h', () => {
  const k = computeRealtimeKpisFromStores({
    referenceDate: noite,
    pedidos: [
      { data_pedido: '2026-12-20', status: 'Aprovado', valor_total: 100 },
      { created_date: '2026-12-21T00:10:00Z', status: 'Aprovado', valor_total: 50 }, // 20/12 21:10 SP
      { data_pedido: '2026-12-21', status: 'Aprovado', valor_total: 999 },
    ],
  });
  assert.equal(k.pedidos.hoje, 2);
  assert.equal(k.pedidos.valorHoje, 150);
});

test('vencimento, previsão e meia-noite UTC de coluna date mantêm o dia do calendário', () => {
  const k = computeRealtimeKpisFromStores({
    referenceDate: noite,
    contas: [
      { data_vencimento: '2026-12-20T00:00:00.000Z', status: 'Pendente', valor: 40 },
      { data_vencimento: '2026-12-21', status: 'Pendente', valor: 7 },
    ],
    entregas: [
      { data_previsao: '2026-12-20', status: 'Em Trânsito' },
      { data_previsao: '2026-12-21', status: 'Em Trânsito' },
    ],
  });
  assert.equal(k.financeiro.vencendoHoje, 1);
  assert.equal(k.financeiro.valorHoje, 40);
  assert.equal(k.expedicao.entregasHoje, 1);
});

test('timestamps de recebimento, conclusão e entrega real usam dia civil local', () => {
  const k = computeRealtimeKpisFromStores({
    referenceDate: noite,
    contas: [{ data_recebimento: '2026-12-21T00:30:00Z', status: 'Recebido' }],
    ops: [{ data_conclusao_real: '2026-12-21T00:30:00Z', status: 'Finalizada' }],
    entregas: [{ data_entrega: '2026-12-21T00:30:00Z', status: 'Entregue' }],
  });
  assert.equal(k.financeiro.recebidosHoje, 1);
  assert.equal(k.producao.opsFinalizadasHoje, 1);
  assert.equal(k.expedicao.entregasHoje, 1);
  assert.equal(k.expedicao.realizadas, 1);
});

test('fontes rejeitadas são sinalizadas e não confundidas com zero confirmado', () => {
  assert.deepEqual(computeRealtimeKpisFromStores({ fontesIndisponiveis: ['financeiro'] }).fontesIndisponiveis, ['financeiro']);
  assert.deepEqual(computeRealtimeKpisFromStores({}).fontesIndisponiveis, []);
  const hook = readFileSync(new URL('../src/components/lib/useRealtimeData.jsx', import.meta.url), 'utf8');
  assert.match(hook, /fontesIndisponiveis/);
  const ui = readFileSync(new URL('../src/components/dashboard/DashboardTempoReal.jsx', import.meta.url), 'utf8');
  assert.match(ui, /data-realtime-sources-unavailable/);
});
