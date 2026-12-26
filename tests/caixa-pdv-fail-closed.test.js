import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const pdvSrc = readFileSync(
  new URL('../src/components/financeiro/CaixaPDVCompleto.jsx', import.meta.url),
  'utf8',
);

describe('CaixaPDVCompleto — controles sensíveis fail-closed', () => {
  it('aguarda perfil e aceita grants canônicos contas_receber/pagar', () => {
    assert.match(pdvSrc, /isLoading:\s*permissionsLoading/);
    assert.match(pdvSrc, /!permissionsLoading &&/);
    assert.match(pdvSrc, /contas_receber/);
    assert.match(pdvSrc, /contas_pagar/);
    assert.match(pdvSrc, /hasTituloGrant/);
  });

  it('esconde NF-e, boleto e botões de baixa sem permissão (não só disabled)', () => {
    assert.match(pdvSrc, /\{podeEmitirNFePDV \? \(/);
    assert.match(pdvSrc, /\{podeCriarReceberPDV \? \(/);
    assert.match(pdvSrc, /\{podeLiquidarTitulosReceber \? \(/);
    assert.match(pdvSrc, /\{podeLiquidarTitulosPagar \? \(/);
    assert.match(pdvSrc, /data-action="PDV\.nfe\.marcar"/);
    assert.match(pdvSrc, /data-action="PDV\.receber\.pix"/);
  });
});
