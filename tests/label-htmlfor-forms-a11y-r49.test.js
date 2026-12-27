/**
 * Recorte 49 — Label htmlFor ↔ Input/Textarea id em formulários prioritários.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const FILES = [
  'src/components/comercial/ItemProducaoForm.jsx',
  'src/components/cadastros/RepresentanteFormCompleto.jsx',
  'src/components/comercial/EditarItemProducaoModal.jsx',
  'src/components/fiscal/ConfigFiscalAutomatica.jsx',
  'src/components/cadastros/TabelaFiscalForm.jsx',
  'src/components/cadastros/TransportadoraForm.jsx',
  'src/components/cadastros/GatewayPagamentoForm.jsx',
  'src/components/comercial/cliente/PrincipalTab.jsx',
  'src/components/sistema/ConfiguracaoMonitoramento.jsx',
  'src/components/agenda/EventoForm.jsx',
  'src/components/rh/ColaboradorForm.jsx',
  'src/components/crm/OportunidadeForm.jsx',
  'src/components/portal/ConfiguracoesPortal.jsx',
  'src/components/portal/ChamadosCliente.jsx',
  'src/pages/ProducaoMobile.jsx',
];

test('cada htmlFor dos formulários R49 tem id correspondente', () => {
  for (const file of FILES) {
    const src = readFileSync(file, 'utf8');
    const fors = [...src.matchAll(/htmlFor="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(fors.length > 0, `${file} sem htmlFor`);
    for (const id of fors) {
      assert.match(src, new RegExp(`id="${id}"`), `${file} falta id=${id}`);
    }
  }
});

test('amostras chave: cliente, representante, produção mobile, portal', () => {
  const principal = readFileSync('src/components/comercial/cliente/PrincipalTab.jsx', 'utf8');
  const rep = readFileSync('src/components/cadastros/RepresentanteFormCompleto.jsx', 'utf8');
  const mobile = readFileSync('src/pages/ProducaoMobile.jsx', 'utf8');
  const portal = readFileSync('src/components/portal/ConfiguracoesPortal.jsx', 'utf8');
  assert.match(principal, /htmlFor="principaltab-razao-social"/);
  assert.match(principal, /id="principaltab-razao-social"/);
  assert.match(rep, /htmlFor="representante-nome-razao-social"/);
  assert.match(mobile, /htmlFor="producaomobile-quantidade-produzida"/);
  assert.match(mobile, /id="producaomobile-quantidade-produzida"/);
  assert.match(portal, /htmlFor="configuracoesporta-nome"/);
});
