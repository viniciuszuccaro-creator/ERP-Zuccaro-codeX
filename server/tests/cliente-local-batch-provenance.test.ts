import assert from 'node:assert/strict';
import test from 'node:test';
import { AppError } from '../src/api/errors.ts';
import { clienteLocalUpdateSchema } from '../src/repositories/clienteLocalTypes.ts';
import { parseLocalBatch } from '../src/services/clienteLocalBatch.ts';

const id = '11111111-1111-4111-8111-111111111111';
const edit = { numero: '42' };

function review(data: Record<string, string>) {
  return parseLocalBatch({
    version: 'a'.repeat(64),
    review_version: 'b'.repeat(64),
    operations: [{ op: 'review', id, data }],
  });
}

test('address review accepts a number edit without activating the address', () => {
  assert.deepEqual(review(edit).operations, [{ op: 'review', id, data: edit, activate: false }]);
});

const provenance = {
  origem: 'ERP',
  legacy_code: '00042',
  source_system: 'SYNTHETIC',
  migration_batch: 'synthetic-batch',
  imported_at: '2026-11-12T00:00:00Z',
};

for (const [field, value] of Object.entries(provenance)) {
  test(`address review rejects a well-formed change to ${field}`, () => {
    const data = { ...edit, [field]: value };
    assert.deepEqual(clienteLocalUpdateSchema.parse(data), data);
    assert.throws(() => review(data), (error: unknown) =>
      error instanceof AppError && error.statusCode === 400 && error.code === 'VALIDATION_ERROR');
  });
}
