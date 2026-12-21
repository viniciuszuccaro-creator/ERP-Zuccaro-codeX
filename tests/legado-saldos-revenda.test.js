import assert from 'node:assert/strict';
import test from 'node:test';
import { preverChavesSaldoRevenda as previa } from '../scripts/legado/previa-saldos-revenda.mjs';

const origem = { codigoMaterial: '0007', hashOrigem: 'a'.repeat(64) };
const escopo = { empresa: '01', corte: '2026-01-31' };
const a = { ...escopo, codigoMaterial: '0007', titularidadeComprovada: true, unidade: 'KG', local: '002' };
const comparar = (rows, conferencia = [a], inventario = [{...a}]) =>
  previa(rows, { ...escopo, conferencia, inventario }).linhas.map(r => r.situacao);

test('224 códigos únicos com unidade cadastral ficam pendentes sem relatórios', () => {
  const rows = Array.from({ length: 224 }, (_, i) => ({
    codigoMaterial: String(i).padStart(4,'0'), hashOrigem: (i+1).toString(16).padStart(64,'0'), unidade: 'KG',
  }));
  const result = previa(rows);
  assert.equal(result.linhas.filter(r => r.situacao === 'relatorio_ausente').length,224);
  assert.equal(result.importado_operacional,false);
});

test('chaves coincidentes preservam literais sem propagar saldo ou unidade cadastral', () => {
  const rows = [{ ...origem, unidade: 'UN', saldo: '123' }];
  const result = previa(rows,{...escopo, conferencia:[a], inventario:[{...a}]});
  assert.deepEqual(result, { importado_operacional:false, linhas:[
    { ...origem, ...escopo, unidade:'KG', local:'002', situacao:'chaves_coincidentes' },
  ] });
});

test('colisões de hash ou código isolam todas as ocorrências sem deduplicar nem somar', () => {
  for (const other of [{ ...origem, hashOrigem:'b'.repeat(64) },
    { codigoMaterial:'7', hashOrigem:origem.hashOrigem.toUpperCase() }]) {
    assert.deepEqual(comparar([origem,other]), ['origem_ambigua','origem_ambigua']);
  }
  assert.deepEqual(comparar([origem],[a,{ ...a, empresa:'02' }]),['relatorio_ambiguo']);
  assert.deepEqual(comparar([origem],[a],[a,a]),['relatorio_ambiguo']);
  assert.deepEqual(comparar([{...origem,codigoMaterial:7}]),['origem_invalida']);
});

test('ambos os relatórios exigem titularidade, Empresa, corte, local e unidade do saldo', () => {
  for (const [patch,reason] of [
    [{empresa:'02'},'escopo_pendente'], [{corte:'2026-01-30'},'escopo_pendente'],
    [{titularidadeComprovada:1},'escopo_pendente'], [{local:''},'escopo_pendente'],
    [{unidade:null},'escopo_pendente'], [{unidade:'UN'},'chaves_divergentes'],
    [{local:'2'},'chaves_divergentes'], [{codigoMaterial:'7'},'relatorio_ausente'],
  ]) {
    const b = {...a,...patch};
    assert.deepEqual(comparar([origem],[a],[b]),[reason]);
    assert.deepEqual(comparar([origem],[b],[a]),[reason]);
  }
});
