import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('finance alerts query only authorized sources in the current scope', () => {
  const source = readFileSync('src/components/financeiro/AlertasFinanceirosEmpresa.jsx', 'utf8');
  assert.match(source, /user\?\.id && contextoValido && !isLoading/);
  assert.match(source, /scopeKey = \[user\?\.id, groupId, empresaId, scopeType, filtroEmpresa\]/);
  assert.match(source, /queryKey: \['alertas-financeiros', entity, \.\.\.scopeKey\]/);
  assert.match(source, /queryFn: \(\) => filterInContext\(entity, criteria\)/);
  assert.match(source, /enabled: podeConsultar && allowed/);
  assert.match(source, /fontes\[index\]\.allowed && consulta\.isSuccess/);
  assert.match(source, /podeExibir && !carregando && !falha && alertas\.every/);
  assert.doesNotMatch(source, /base44\.entities/);
});
