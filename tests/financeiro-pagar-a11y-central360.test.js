/**
 * Recorte 25 — a11y Contas a Pagar + busca tipada na Central 360.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { contaPagarMatchesSearch } from '../src/components/financeiro/financeiroLaunchpadAccess.js';

test('contaPagarMatchesSearch cobre id/fornecedor/documento/pedido', () => {
  const row = {
    id: 'cp-9',
    fornecedor: 'Fornecedor Demo',
    numero_documento: 'NF-44',
    pedido_id: 'ped-77',
    favorecido_cpf_cnpj: '12345678000199',
    status: 'Pendente',
  };
  assert.equal(contaPagarMatchesSearch(row, 'cp-9'), true);
  assert.equal(contaPagarMatchesSearch(row, 'ped-77'), true);
  assert.equal(contaPagarMatchesSearch(row, '12345678'), true);
  assert.equal(contaPagarMatchesSearch(row, 'inexistente'), false);
  assert.equal(contaPagarMatchesSearch(row, ''), true);
});

test('FiltrosPagar e ContasPagarTab: busca tipada + limpeza na troca de escopo', () => {
  const filtros = readFileSync('src/components/financeiro/contas-pagar/FiltrosPagar.jsx', 'utf8');
  const tab = readFileSync('src/components/financeiro/ContasPagarTab.jsx', 'utf8');
  const receber = readFileSync('src/components/financeiro/contas-receber/FiltrosReceber.jsx', 'utf8');
  assert.match(filtros, /type="search"/);
  assert.match(filtros, /aria-label="Buscar títulos a pagar por fornecedor, documento, pedido ou id"/);
  assert.match(filtros, /placeholder="Buscar por fornecedor, documento, pedido, id…"/);
  assert.match(filtros, /aria-label="Filtrar status dos títulos a pagar"/);
  assert.match(tab, /contaPagarMatchesSearch/);
  assert.match(tab, /setSearchTerm\(''\)/);
  assert.match(tab, /setStatusFilter\('todos'\)/);
  assert.match(receber, /aria-label="Filtrar status dos títulos a receber"/);
});

test('Central 360: pesquisa universal e responsável com type=search', () => {
  const shell = readFileSync('src/components/comercial/CentralVendas360Shell.jsx', 'utf8');
  assert.match(shell, /data-action="central360-pesquisa-universal"/);
  assert.match(shell, /type="search"/);
  assert.match(shell, /spellCheck=\{false\}/);
  assert.match(shell, /autoComplete="off"/);
  assert.match(shell, /aria-label="Pesquisa universal da Central por código e nome"/);
});
