import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('Dashboard conta canais inativos com histórico no mesmo universo do gráfico e da participação', () => {
  const source = readFileSync(new URL('../src/components/cadastros/DashboardCanaisOrigem.jsx', import.meta.url), 'utf8');
  const trecho = source.match(/( {2}const canaisComHistorico = Object.values\(metricas\);[\s\S]*?)\n {2}const dadosExportacao/);
  assert.ok(trecho);
  const metricas = {
    ativo: { canal: 'ativo', ativo: true, totalPedidos: 1, valorTotal: 100, taxaConversao: 100 },
    inativo: { canal: 'inativo', ativo: false, totalPedidos: 2, valorTotal: 200, taxaConversao: 50 },
    vazio: { canal: 'vazio', ativo: true, totalPedidos: 0, valorTotal: 0, taxaConversao: 0 },
  };
  const resumo = new Function('metricas', `${trecho[1]}\nreturn { canaisAtivos, totalGeralPedidos, totalGeralValor, dadosPizza, conversaoMedia };`)(metricas);
  assert.equal(resumo.canaisAtivos.length, 2);
  assert.equal(resumo.totalGeralPedidos, 3);
  assert.equal(resumo.totalGeralValor, 300);
  assert.equal(resumo.conversaoMedia, 75);
  const soInativo = new Function('metricas', `${trecho[1]}\nreturn conversaoMedia;`)({ inativo: metricas.inativo });
  assert.equal(soInativo, 50);
  assert.deepEqual(resumo.dadosPizza.map(({ value }) => value), [1, 2]);
  assert.equal(resumo.dadosPizza.reduce((total, { value }) => total + value, 0) / resumo.totalGeralPedidos * 100, 100);
});
