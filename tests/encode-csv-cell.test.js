import assert from 'node:assert/strict';
import test from 'node:test';
import { encodeCsvCell } from '../src/components/lib/encodeCsvCell.js';

test('CSV preserves delimiters and quotes while treating formula-like values as text', () => {
  assert.equal(encodeCsvCell('nome; "filial"'), '"nome; ""filial"""');
  assert.equal(encodeCsvCell(null), '""');
  for (const value of ['=1+1', '  +1', '-1', '@A1', '\ttexto', '\ntexto']) {
    assert.equal(encodeCsvCell(value), '"' + "'" + value + '"');
  }
});
