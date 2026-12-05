import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const caixaSrc = readFileSync(
  new URL('../src/components/financeiro/CaixaCentralLiquidacao.jsx', import.meta.url),
  'utf8',
);

describe('CaixaCentralLiquidacao — tiles sensíveis fail-closed', () => {
  it('aguarda perfil antes de liberar visão e baixa', () => {
    assert.match(caixaSrc, /isLoading:\s*permissionsLoading/);
    assert.match(caixaSrc, /canViewCaixa = !permissionsLoading && \(/);
    assert.match(caixaSrc, /canOpenSensitive = !permissionsLoading && \(/);
    assert.match(caixaSrc, /bloqueado = permissionsLoading \|\| !contextoValido/);
  });

  it('esconde tiles sensíveis sem permissão (não deixa disabled visível)', () => {
    assert.match(caixaSrc, /visibleModules = modules\.filter\(\(module\) => !module\.sensitive \|\| canOpenSensitive\)/);
    assert.match(caixaSrc, /<CaixaModulosGrid modules=\{visibleModules\}/);
    assert.match(caixaSrc, /bloqueado_permissoes_carregando/);
  });

  it('preserva Liquidacao em Lote e bloqueio de contexto', () => {
    assert.match(caixaSrc, /Liquidacao em Lote/);
    assert.match(caixaSrc, /data-action=["']caixa-contexto-bloqueado["']/);
    assert.match(caixaSrc, /cancelFinanceiroQueriesOnScopeSwitch/);
  });
});
