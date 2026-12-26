import assert from 'node:assert/strict';
import test from 'node:test';
import { formatarDataCadastro } from '../src/components/cadastros/formatarDataCadastro.js';

test('datas sem hora preservam o dia civil e rejeitam datas impossíveis', () => {
  assert.equal(formatarDataCadastro('2026-01-01'), '01/01/2026');
  assert.equal(formatarDataCadastro('2024-02-29'), '29/02/2024');
  assert.equal(formatarDataCadastro('2026-02-29'), null);
  assert.equal(formatarDataCadastro(null), null);
});

test('instantes continuam usando o fuso do navegador', () => {
  const instante = '2026-01-01T03:00:00Z';
  assert.equal(formatarDataCadastro(instante), new Date(instante).toLocaleDateString('pt-BR'));
  if (['UTC', 'America/Sao_Paulo'].includes(process.env.TZ)) {
    assert.equal(formatarDataCadastro(instante), '01/01/2026');
  }
});
