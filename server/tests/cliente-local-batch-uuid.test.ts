import assert from 'node:assert/strict';
import test from 'node:test';
import { AppError } from '../src/api/errors.ts';
import { parseLocalBatch } from '../src/services/clienteLocalBatch.ts';

const version = 'a'.repeat(64);
const lower = 'abcde123-4567-489a-8bcd-123456789abc';
const upper = lower.toUpperCase();
const update = (id: string, numero: string) => ({ op: 'update', id, data: { numero } });

test('changing UUID case cannot bypass duplicate address update validation', () => {
  const operations = [update(upper, '42'), update(lower, '43')];
  for (const op of operations) {
    assert.deepEqual(parseLocalBatch({ version, operations: [structuredClone(op)] }).operations, [op]);
  }
  assert.throws(() => parseLocalBatch({ version, operations }), (error: unknown) =>
    error instanceof AppError && error.statusCode === 400 && error.code === 'VALIDATION_ERROR'
    && error.message === 'Duplicate batch operation');
});

test('distinct UUIDs retain their original case and update order', () => {
  const other = 'abcde123-4567-489a-8bcd-123456789abd';
  const operations = [update(other, '43'), update(upper, '42')];
  assert.deepEqual(parseLocalBatch({ version, operations: structuredClone(operations) }).operations, operations);
});

test('an update and a purpose change can target the same UUID in different cases', () => {
  const operations = [
    update(lower, '42'),
    { op: 'purposes', id: upper, finalidades: [{ finalidade: 'ENTREGA', principal: false }] },
  ];
  assert.deepEqual(parseLocalBatch({ version, operations: structuredClone(operations) }).operations, operations);
});
