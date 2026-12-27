import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { previewSciReceivables } from '../scripts/legado/sci-receivables-preview.mjs';

const scope = { empresa: 'Empresa sintética', modalidade: 'duplicata', corte: '2028-02-29' };
const preview = data => previewSciReceivables(scope, data);
function sample() {
  const key = { ...scope, titulo: '001', parcela: '01' };
  const item = {
    ...key, documento: 'doc', clienteOrigem: '0001', clienteId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    movimento: '2028-02-01', vencimento: '2028-03-10', originalCentavos: 10000, saldoCentavos: 6500,
  };
  const payment = { ...key, tipo: 'baixa', evento: 'B', efetiva: '2028-02-12', valorCentavos: 4000, retorno: 'ret' };
  const reversal = { ...key, tipo: 'estorno', evento: 'E', baixaOriginal: 'B', efetiva: scope.corte, valorCentavos: 500 };
  return {
    ...scope, relatorio: 'sintetico', filtros: 'todos',
    parcelas: [item, { ...item, parcela: '02', saldoCentavos: 10000 }],
    eventos: [reversal, payment],
    totais: { titulos: 1, parcelas: 2, originalCentavos: 20000, baixasCentavos: 4000, estornosCentavos: 500, saldoCentavos: 16500 },
  };
}

test('SCI corte inclusivo, vencimento futuro e eventos fora de ordem, sem mutação ou dados individuais no resultado', () => {
  const data = sample();
  const before = structuredClone(data);
  assert.deepEqual(preview(data), {
    confere: true, executavel: false, conciliadas: 2, divergentes: 0, parcelasComFechamentoNegativo: 0, totaisDivergentes: [],
    eventosUnicos: 2, eventosRepetidos: 0, parcelasRepetidas: 0,
  });
  assert.deepEqual(data, before);
});

test('SCI reenvio idêntico da obrigação e dos eventos conta uma vez', () => {
  const data = sample();
  data.parcelas.push({ ...data.parcelas[0] });
  data.eventos.push(...structuredClone(data.eventos));
  assert.deepEqual(preview(data), { ...preview(sample()), parcelasRepetidas: 1, eventosRepetidos: 2 });
});

test('SCI preserva identidade literal e detecta saldos divergentes em um centavo, inclusive compensados', () => {
  const data = sample();
  data.parcelas[0].saldoCentavos++;
  assert.equal(preview(data).divergentes, 1);
  data.parcelas[1].saldoCentavos--;
  assert.equal(preview(data).divergentes, 2);
  assert.equal(preview(data).confere, false);
  for (const event of data.eventos) event.parcela = '1';
  assert.throws(() => preview(data), /SCI_PARCELA_AUSENTE/);
});

test('SCI valida individualmente cada total informado', () => {
  for (const field of Object.keys(sample().totais)) {
    const data = sample();
    data.totais[field]++;
    assert.deepEqual(preview(data).totaisDivergentes, [field]);
    assert.equal(preview(data).confere, false);
  }
});

test('SCI proíbe mistura entre recibo, escopo externo, parcela e evento', () => {
  for (const field of Object.keys(scope)) {
    for (const target of [d => d, d => d.parcelas[1], d => d.eventos[0]]) {
      const data = sample();
      target(data)[field] = field === 'corte' ? '2028-03-01' : 'outro';
      assert.throws(() => preview(data), { message: 'SCI_ESCOPO' });
    }
  }
});

for (const [name, change, error] of [
  ['evento com valor diferente', d => d.eventos.push({ ...d.eventos[1], valorCentavos: 4001 }), 'EVENTO_AMBIGUO'],
  ['evento com retorno diferente', d => d.eventos.push({ ...d.eventos[1], retorno: 'outro' }), 'EVENTO_AMBIGUO'],
  ['parcela ambígua', d => d.parcelas.push({ ...d.parcelas[0], clienteOrigem: 'outro' }), 'PARCELA_AMBIGUA'],
  ['estorno sem baixa', d => d.eventos.pop(), 'REFERENCIA_ESTORNO'],
  ['estorno de estorno', d => { d.eventos[0].baixaOriginal = 'E'; }, 'REFERENCIA_ESTORNO'],
  ['estorno em outra parcela', d => { d.eventos[0].parcela = '02'; }, 'REFERENCIA_ESTORNO'],
  ['estorno anterior à baixa', d => { d.eventos[0].efetiva = '2028-02-11'; }, 'REFERENCIA_ESTORNO'],
  ['soma dos estornos excede a baixa', d => d.eventos.push({ ...d.eventos[0], evento: 'E2', valorCentavos: 3501 }), 'ESTORNO_EXCEDENTE'],
  ['evento depois do corte', d => { d.eventos[0].efetiva = '2028-03-01'; }, 'CORTE'],
  ['movimento depois do corte', d => { d.parcelas[1].movimento = '2028-03-01'; }, 'CORTE'],
  ['data inexistente', d => { d.eventos[0].efetiva = '2028-02-30'; }, 'FORMATO'],
  ['centavo fracionário', d => { d.eventos[1].valorCentavos = 1.2; }, 'FORMATO'],
  ['valor negativo', d => { d.eventos[1].valorCentavos = -1; }, 'FORMATO'],
  ['inteiro inseguro', d => { d.totais.saldoCentavos = 2 ** 53; }, 'FORMATO'],
  ['retorno sem baixa comprovada', d => { d.eventos[1].tipo = 'retorno'; }, 'FORMATO'],
  ['juros sem regra', d => { d.parcelas[0].jurosCentavos = 1; }, 'FORMATO'],
  ['desconto sem regra', d => { d.totais.descontosCentavos = 1; }, 'FORMATO'],
]) {
  test('SCI rejeita ' + name, () => {
    const data = sample();
    change(data);
    assert.throws(() => preview(data), { message: 'SCI_' + error });
  });
}

function excessPayment() {
  const data = sample();
  // R$ 100,00 − R$ 105,00 + R$ 5,00, com o estorno recebido antes da baixa no arquivo.
  data.eventos[1].valorCentavos = 10500;
  data.parcelas[0].saldoCentavos = 0;
  data.totais.baixasCentavos = 10500;
  data.totais.saldoCentavos = 10000;
  return data;
}

test('SCI identifica fechamento negativo mesmo quando o estorno posterior recompõe o saldo final', () => {
  const data = excessPayment();
  for (const eventos of [data.eventos, [...data.eventos].reverse()]) {
    const result = preview({ ...data, eventos });
    assert.equal(result.confere, false);
    assert.equal(result.parcelasComFechamentoNegativo, 1);
    assert.equal(result.divergentes, 1);
    assert.equal(result.conciliadas, 1);
    assert.deepEqual(result.totaisDivergentes, []);
  }
});

test('SCI fecha eventos do mesmo dia em conjunto sem inferir ordem intradiária', () => {
  const data = excessPayment();
  data.eventos[0].efetiva = data.eventos[1].efetiva;
  for (const eventos of [data.eventos, [...data.eventos].reverse()]) {
    const result = preview({ ...data, eventos });
    assert.equal(result.confere, true);
    assert.equal(result.parcelasComFechamentoNegativo, 0);
  }
});

test('CLI SCI entrega conciliação sanitizada e sinaliza divergência ou entrada inválida', (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'erp-sci-preview-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const scopeFile = join(directory, 'escopo.json');
  const receiptFile = join(directory, 'extrato.json');
  writeFileSync(scopeFile, JSON.stringify(scope));
  const run = (contents) => {
    writeFileSync(receiptFile, contents);
    return spawnSync(process.execPath, ['scripts/legado/sci-receivables-preview.mjs', scopeFile, receiptFile],
      { encoding: 'utf8' });
  };

  const ok = run(JSON.stringify(sample()));
  assert.equal(ok.status, 0, ok.stderr);
  assert.deepEqual(JSON.parse(ok.stdout), preview(sample()));
  assert.doesNotMatch(ok.stdout, /Empresa sintética|aaaaaaaa|clienteOrigem/);

  const divergent = sample();
  divergent.totais.saldoCentavos++;
  const mismatch = run(JSON.stringify(divergent));
  assert.equal(mismatch.status, 1);
  assert.deepEqual(JSON.parse(mismatch.stdout).totaisDivergentes, ['saldoCentavos']);

  const invalid = run('conteúdo privado');
  assert.equal(invalid.status, 2);
  assert.equal(JSON.parse(invalid.stderr).erro, 'SCI_ENTRADA_INVALIDA');
  assert.doesNotMatch(invalid.stderr, /conteúdo privado|erp-sci-preview-/);
});
