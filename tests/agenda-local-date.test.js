import test from 'node:test';
import assert from 'node:assert/strict';
import { formatAgendaDate, parseAgendaDate } from '../src/components/agenda/agendaLocalDate.js';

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
