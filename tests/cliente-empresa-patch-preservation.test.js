import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import test from 'node:test';
import {
  clienteEmpresaPatchHunks, clienteEmpresaPatchRemainder, organizacionalSourceForPath, organizacionalRemainder,
} from './helpers/organizacionalRemainder.js';

test('Cliente–Empresa PATCH, unblock and restore preserve every original byte outside the reviewed changes', () => {
  const file = 'server/src/repositories/postgresClienteRepository.ts';
  const raw = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const prior = execFileSync('git', ['show', '283178ab0b7eafb0609ebc630be11601546eaa0a:' + file], { encoding: 'utf8' }).replace(/\r\n/g, '\n');
  const verify = text => {
    assert.equal(clienteEmpresaPatchRemainder(text), prior);
    assert.equal(organizacionalSourceForPath(file, text), organizacionalRemainder(file, prior));
  };
  verify(raw);
  verify(raw.replace(/\n/g, '\r\n'));
  assert.throws(() => verify(prior));
  assert.throws(() => verify(raw + '// outside PATCH\n'));
  for (const { after, before } of clienteEmpresaPatchHunks) {
    for (const altered of ['', before, after + after, after.slice(0, 4) + ' ' + after.slice(4)]) {
      assert.throws(() => verify(raw.replace(after, () => altered)));
    }
  }
});
