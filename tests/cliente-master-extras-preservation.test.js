import { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';
const readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, fs.readFileSync(file, ...args));
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { clienteMasterExtraHunks } from './helpers/clienteMasterExtrasRemainder.js';
import { clienteMasterExtrasRemainder as historicalRemainder, clienteMasterExtrasComposition } from './helpers/clienteMasterExtrasCompositionRemainder.js';
import { clienteContatosHunks, clienteContatosRemainder } from './helpers/clienteContatosRemainder.js';
import { fornecedorHttpRemainder } from './helpers/fornecedorHttpRemainder.js';
import { consolidation81Remainder, clienteConferenciaRemainder, clienteSelectedReferenceRemainder,
  clienteConferenciaHistoricalRemainder } from './helpers/consolidation81Remainder.js';

test('composition bridge and reviewed manifest retain their complete bytes', () => {
  for (const [file, expected] of [
    ['./helpers/clienteMasterExtrasCompositionRemainder.js', 'c0f8fb8a4abb6706c1fce8707de381ddf4ba27b2ff5e275f394a32a3e5f6fe31'],
    ['./helpers/clienteMasterExtrasCompositionManifest.json', '7b87bd95567c0b94772b3c725fc2695c6b82400576f0fe42cfe76f5ac326fedc'],
  ]) {
    const source = Buffer.from(readOrganizacionalSource(new URL(file, import.meta.url), 'utf8').replace(/\r\n/g, '\n'));
    assert.equal(createHash('sha256').update(source).digest('hex'), expected);
    assert.notEqual(createHash('sha256').update(Buffer.concat([source, Buffer.from('FORGED')])).digest('hex'), expected);
  }
});

for (const [file, entry] of Object.entries(clienteMasterExtrasComposition.entries)) {
  test(file + ': keep-both bridge rejects every removed, repeated or modified composition hunk', () => {
    const current = readOrganizacionalSource(file, 'utf8').replace(/\r\n/g, '\n');
    const previous = clienteMasterExtrasRemainder(file, current);
    assert.equal(createHash('sha256').update(previous).digest('hex'), entry.hash);
    for (const [after] of entry.hunks) {
      assert.equal(current.split(after).length, 2);
      for (const mutation of [current.replace(after, ''), current + after,
        current.replace(after, () => after + '// COMPOSITION_TAMPER\n')]) {
        assert.throws(() => clienteMasterExtrasRemainder(file, mutation));
      }
    }
    assert.throws(() => clienteMasterExtrasRemainder(file, current + '// OUTSIDE\n'));
  });
}

test('new extension guard retains its complete reviewed bytes', () => {
  const source = readOrganizacionalSource(new URL('./helpers/clienteMasterExtrasRemainder.js', import.meta.url));
  const expected = '5f579b16b02e980742defc3bbfe01238fa645826efc724e3ec898f3fc2a536e3';
  assert.equal(createHash('sha256').update(source).digest('hex'), expected);
  assert.notEqual(createHash('sha256').update(Buffer.concat([source, Buffer.from('// changed')])).digest('hex'), expected);
});

// Reconstruct each reviewed version before checking the historical extensions.
const nameService = 'server/src/services/clienteLegacyNameCorrection.ts';
const nameUuidHunks = [
  ['      return r.success && r.data.operationId.toLowerCase() === command.operationId.toLowerCase();',
    '      return r.success && r.data.operationId === command.operationId;'],
  ["        return r.success && r.data.mode === 'apply' && r.data.operationId.toLowerCase() === command.originalOperationId.toLowerCase();",
    "        return r.success && r.data.mode === 'apply' && r.data.operationId === command.originalOperationId;"],
];

const contactsUuidHunks = nameUuidHunks.map(pair => pair.map(line =>
  'const r = contactsReceipt.safeParse(e.afterData);\n' + line));
const registrationUuidHunks = nameUuidHunks.map(pair => pair.map(line =>
  'const r = registrationReceipt.safeParse(e.afterData);\n' + line));

function beforeNameUuidLookup(source) {
  for (const [after, before] of contactsUuidHunks) {
    assert.equal(source.split(after).length, 2, 'Expected exactly one contacts UUID comparison');
    source = source.replace(after, () => before);
  }
  const digest = text => createHash('sha256').update(text).digest('hex');
  assert.equal(digest(source), 'c55b15879c3712d6c7192dd3b3ce9624d233be3b9f1a9791e0d5066f2bd29a99');
  for (const [after, before] of registrationUuidHunks) {
    assert.equal(source.split(after).length, 2, 'Expected exactly one registration UUID comparison');
    source = source.replace(after, () => before);
  }
  let previous = source;
  for (const [after, before] of nameUuidHunks) {
    assert.equal(previous.split(after).length, 2, 'Expected exactly one reviewed UUID comparison');
    previous = previous.replace(after, () => before);
  }
  assert.equal(digest(previous), '7d9b7bbfd7e05bb6afc5a5058e752eb2b5b5e4494c0872aa576f6ef9dc51c97d');
  assert.equal(digest(source), '937f9a4b28a5b90313c241e6a668985356da3c9e56186e3c06db6f38e653a7c5');
  return previous;
}

function clienteMasterExtrasRemainder(file, source) {
  // The round-trip check below also passes the fully reconstructed ancestor.
  if (file === nameService && createHash('sha256').update(source).digest('hex') !== clienteMasterExtraHunks[file].hash) {
    return historicalRemainder(file, beforeNameUuidLookup(source));
  }
  return historicalRemainder(file, source);
}

test('name, registration and contacts receipt lookup rejects partial, duplicate and unrelated changes', () => {
  const source = readOrganizacionalSource(nameService, 'utf8').replace(/\r\n/g, '\n');
  beforeNameUuidLookup(source);
  for (const [after, before] of [...nameUuidHunks, ...registrationUuidHunks, ...contactsUuidHunks]) {
    assert.throws(() => beforeNameUuidLookup(source.replace(after, before)));
    assert.throws(() => beforeNameUuidLookup(source + after));
  }
  assert.throws(() => beforeNameUuidLookup(source + '// OUTSIDE\n'));
});

for (const [file, entry] of Object.entries(clienteMasterExtraHunks)) {
  test(file + ': entire previous source survives only the exact reviewed extensions', () => {
    const current = readOrganizacionalSource(file, 'utf8').replace(/\r\n/g, '\n');
    const before = clienteMasterExtrasRemainder(file, current);
    const composed = clienteMasterExtrasComposition.entries[file];
    assert.equal(createHash('sha256').update(before).digest('hex'), composed?.hash ?? entry.hash);
    assert.throws(() => clienteMasterExtrasRemainder(file, current + '\nconst unrelatedMutation = true;\n'));
    const [hunk] = (composed ?? entry).hunks[0];
    assert.throws(() => clienteMasterExtrasRemainder(file, current.replace(hunk, hunk + '// changed reviewed code\n')));
    assert.equal(clienteMasterExtrasRemainder(file, before), before);
  });
}

for (const file of Object.keys(clienteMasterExtraHunks).filter(file => clienteContatosHunks[file])) {
  test(file + ': actual composed source still rejects mutations through every historical entry point', () => {
    const current = readOrganizacionalSource(file, 'utf8').replace(/\r\n/g, '\n');
    const [hunk] = (clienteMasterExtrasComposition.entries[file] ?? clienteMasterExtraHunks[file]).hunks[0];
    const mutations = [current + '\nconst unrelated = true;\n', current.replace(hunk, ''), current + hunk,
      current.replace(hunk, hunk + '// changed extension\n')];
    for (const mutation of mutations) {
      assert.notEqual(mutation, current);
      for (const peel of [clienteContatosRemainder, fornecedorHttpRemainder, clienteConferenciaRemainder,
        clienteSelectedReferenceRemainder, clienteConferenciaHistoricalRemainder,
        (path,text) => consolidation81Remainder(path,text,false)]) {
        assert.throws(() => peel(file, mutation));
      }
    }
  });
}
