import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { clienteMasterExtrasRemainder as historical } from './clienteMasterExtrasRemainder.js';

// Exact composition layer; the original extension helper and its golden stay untouched.
export const clienteMasterExtrasComposition = JSON.parse(fs.readFileSync(
  new URL('./clienteMasterExtrasCompositionManifest.json', import.meta.url), 'utf8'));
const hash = source => createHash('sha256').update(source).digest('hex');
const countOnlyHunks = {
  'server/src/services/clienteService.ts': [
    ['const limit = !options.operacao && options.limit === 0 ? 0 : Math.min(Math.max(options.limit ?? 50, 1), 200);',
      'const limit = Math.min(Math.max(options.limit ?? 50, 1), 200);'],
    ['hasMore: limit > 0 && offset + page.rows.length < page.total,', 'hasMore: offset + page.rows.length < page.total,'],
  ],
  'server/src/repositories/postgresClienteRepository.ts': [
    ['    if (!filter.operacao && !exportOptions && filter.limit === 0) return { rows: [], total };\n', ''],
  ],
  'server/src/repositories/inMemoryClienteRepository.ts': [
    ['    if (!filter.operacao && filter.limit === 0) return { rows: [], total: all.length };\n', ''],
  ],
};

export function clienteMasterExtrasRemainder(file, text) {
  const entry = clienteMasterExtrasComposition.entries[file];
  const newline = text.includes('\r\n') ? '\r\n' : '\n';
  for (const [after, before] of countOnlyHunks[file] ?? []) {
    const exact = after.replaceAll('\n', newline);
    if (!text.includes(exact)) continue;
    assert.equal(text.split(exact).length, 2, `${file}: exact count-only hunk`);
    text = text.replace(exact, () => before.replaceAll('\n', newline));
  }
  const source = text.replace(/\r\n/g, '\n');
  if (!entry) return historical(file, text);
  if (hash(source) === entry.hash) return text;
  if (!entry.hunks.some(([after]) => source.includes(after))) {
    const previous = historical(file, text);
    assert.ok(entry.ancestorHashes.includes(hash(previous.replace(/\r\n/g, '\n'))),
      `${file}: reviewed ancestor required; malformed composition cannot bypass the guard`);
    return previous;
  }
  let before = source;
  for (const [after, previous] of entry.hunks) {
    assert.equal(before.split(after).length, 2, `${file}: exact keep-both composition hunk`);
    before = before.replace(after, () => previous);
  }
  assert.equal(hash(before), entry.hash, `${file}: entire reviewed pre-composition source`);
  return text.includes('\r\n') ? before.replace(/\n/g, '\r\n') : before;
}
