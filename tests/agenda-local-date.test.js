import test from 'node:test';
import assert from 'node:assert/strict';
import { formatAgendaEventDate, formatAgendaDate, parseAgendaDate, parseAgendaEventDate } from '../src/components/agenda/agendaLocalDate.js';

test('Agenda restaura a data civil na meia-noite local', () => {
  const selected = parseAgendaDate('2028-02-29');
  assert.equal(formatAgendaDate(selected), '2028-02-29');
  assert.equal(selected.getHours(), 0);
});

test('Agenda mantém o dia local perto da virada UTC', () => {
  assert.equal(formatAgendaDate(new Date(2026, 11, 30, 0, 15)), '2026-12-30');
  assert.equal(formatAgendaDate(new Date(2026, 11, 30, 23, 45)), '2026-12-30');
});

test('Agenda rejeita datas civis inexistentes e valores inválidos', () => {
  for (const invalid of ['2026-02-29', '2026-13-01', '2026-1-01', 'texto']) {
    assert.ok(Number.isNaN(parseAgendaDate(invalid).getTime()));
  }
  assert.equal(formatAgendaDate(new Date(NaN)), '');
});

test('eventos legados preservam a data civil e horários explícitos mantêm o instante', () => {
  assert.equal(formatAgendaDate(parseAgendaEventDate('2026-12-30')), '2026-12-30');
  assert.equal(parseAgendaEventDate('2026-12-30').getHours(), 0);
  assert.equal(parseAgendaEventDate('2026-12-30T01:15:00Z').toISOString(), '2026-12-30T01:15:00.000Z');
  assert.ok(Number.isNaN(parseAgendaEventDate(null).getTime()));
  assert.ok(Number.isNaN(parseAgendaEventDate('2026-02-29').getTime()));
});

test('Agenda diferencia data sem horário, evento de dia inteiro e data indisponível', () => {
  assert.equal(formatAgendaEventDate('2026-12-30'), '30/12/2026');
  assert.equal(formatAgendaEventDate('2026-12-30T11:20:00', true), '30/12/2026');
  assert.equal(formatAgendaEventDate('2026-12-30T11:20:00'), '30/12/2026 · 11:20');
  assert.equal(formatAgendaEventDate('2026-02-29'), 'Data indisponível');
  assert.equal(formatAgendaEventDate(null), 'Data indisponível');
});
