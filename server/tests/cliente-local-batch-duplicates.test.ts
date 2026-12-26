import assert from 'node:assert/strict';
import test from 'node:test';
import { AppError } from '../src/api/errors.ts';
import { parseLocalBatch } from '../src/services/clienteLocalBatch.ts';

const version = 'a'.repeat(64);
const first = '11111111-1111-4111-8111-111111111111';
const second = '22222222-2222-4222-8222-222222222222';
const update = (id: string, numero: string) => ({ op: 'update', id, data: { numero } });

test('one batch rejects two valid updates to the same address even with different numbers', () => {
  const operations = [update(first, '42'), update(first, '43')];
  for (const op of operations) {
    assert.deepEqual(parseLocalBatch({ version, operations: [op] }).operations, [op]);
  }
  assert.throws(() => parseLocalBatch({ version, operations }), (error: unknown) =>
    error instanceof AppError && error.statusCode === 400 && error.code === 'VALIDATION_ERROR');
});

test('one batch preserves updates to distinct addresses in input order', () => {
  const operations = [update(second, '43'), update(first, '42')];
  assert.deepEqual(parseLocalBatch({ version, operations }).operations, operations);
});

test('one batch accepts an update followed by a purpose change on the same address', () => {
  const operations = [
    update(first, '42'),
    { op: 'purposes', id: first, finalidades: [{ finalidade: 'FISCAL', principal: false }] },
  ];
  assert.deepEqual(parseLocalBatch({ version, operations }).operations, operations);
});
