import test from 'node:test';
import assert from 'node:assert/strict';
import { extractApiBlockReason } from '../src/components/lib/apiErrorReason.js';

test('extractApiBlockReason traduz 401, 403, 409 e redige tokens Bearer', () => {
  const b403 = extractApiBlockReason({
    status: 403,
    payload: { code: 'PERMISSION_DENIED', reason: 'Perfil sem permissão Comercial.pedidos.faturar' },
  });
  assert.equal(b403.blocked, true);
  assert.equal(b403.status, 403);
  assert.equal(b403.code, 'PERMISSION_DENIED');
  assert.match(b403.reason, /Comercial\.pedidos\.faturar/);

  const b409 = extractApiBlockReason({
    status: 409,
    payload: { code: 'CONFLICT', message: 'Revisão desatualizada na empresa' },
  });
  assert.equal(b409.blocked, true);
  assert.match(b409.title, /Conflito/);
  assert.match(b409.reason, /Revisão desatualizada/);

  const b401 = extractApiBlockReason({
    status: 401,
    message: 'Token inválido Bearer eyJhbGciOiJIUzI1NiJ9.abc.def',
  });
  assert.equal(b401.blocked, true);
  assert.doesNotMatch(b401.reason, /eyJhbGci/);
  assert.match(b401.reason, /Bearer \[redacted\]/);
});
