/**
 * Recorte 22 — deep-link Comercial 360 → Financeiro (pedido/título/aba).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  parseFinanceiroComercialDeepLink,
  resolveFinanceiroDeepLinkModuleTitle,
  buildFinanceiroDeepLinkSearchTerm,
  evaluateFinanceiroDeepLinkGate,
  contaReceberMatchesDeepLinkSearch,
  buildFinanceiroDeepLinkEmptyMessage,
} from '../src/components/financeiro/financeiroLaunchpadAccess.js';

test('parseFinanceiroComercialDeepLink lê pedido/conta/aba oficiais do 360', () => {
  const link = parseFinanceiroComercialDeepLink(
    '?pedido_id=ped-1&numero=PV-9&conta_receber_id=cr-1&parcela=2&aba=contas_receber&group_id=g1&empresa_id=emp-cpa&scope_type=empresa',
  );
  assert.equal(link.pedidoId, 'ped-1');
  assert.equal(link.numero, 'PV-9');
  assert.equal(link.contaReceberId, 'cr-1');
  assert.equal(link.parcela, '2');
  assert.equal(link.aba, 'contas_receber');
  assert.equal(link.groupId, 'g1');
  assert.equal(link.empresaId, 'emp-cpa');
  assert.equal(link.scopeType, 'empresa');
  assert.equal(parseFinanceiroComercialDeepLink('?tab=caixa'), null);
});

test('resolve/searchTerm e gate fail-closed por contexto/permissão', () => {
  assert.equal(resolveFinanceiroDeepLinkModuleTitle('contas_receber'), 'Contas a Receber');
  assert.equal(resolveFinanceiroDeepLinkModuleTitle('contas_pagar'), 'Contas a Pagar');
  const link = parseFinanceiroComercialDeepLink('?pedido_id=ped-1&conta_receber_id=cr-9&aba=contas_receber&empresa_id=emp-cpa&group_id=g1&scope_type=empresa');
  assert.equal(buildFinanceiroDeepLinkSearchTerm(link), 'cr-9');
  assert.equal(
    evaluateFinanceiroDeepLinkGate({ link, contextoValido: false, canOpenModule: true }).kind,
    'sem_contexto',
  );
  assert.equal(
    evaluateFinanceiroDeepLinkGate({ link, contextoValido: true, canOpenModule: false }).kind,
    'sem_acesso',
  );
  assert.equal(
    evaluateFinanceiroDeepLinkGate({
      link,
      contextoValido: true,
      canOpenModule: true,
      activeGroupId: 'g1',
      activeEmpresaId: 'emp-3z',
      activeScopeType: 'empresa',
    }).kind,
    'contexto_incompativel',
  );
  assert.equal(
    evaluateFinanceiroDeepLinkGate({
      link,
      contextoValido: true,
      canOpenModule: true,
      activeGroupId: 'g1',
      activeEmpresaId: 'emp-cpa',
      activeScopeType: 'empresa',
    }).ok,
    true,
  );
});

test('contaReceberMatchesDeepLinkSearch cobre id/pedido/parcela sem inventar quitação', () => {
  const row = {
    id: 'cr-syn-101',
    pedido_id: 'ped-2026-501',
    numero_pedido: 'PV-501',
    parcela: 1,
    cliente: 'Cliente Demo',
    status: 'Pendente',
  };
  assert.equal(contaReceberMatchesDeepLinkSearch(row, 'cr-syn-101'), true);
  assert.equal(contaReceberMatchesDeepLinkSearch(row, 'ped-2026-501'), true);
  assert.equal(contaReceberMatchesDeepLinkSearch(row, 'PV-501'), true);
  assert.equal(contaReceberMatchesDeepLinkSearch(row, 'inexistente'), false);
  assert.equal(contaReceberMatchesDeepLinkSearch(row, ''), true);
});

test('Financeiro e ContasReceber consomem deep-link com banner e limpeza na troca de escopo', () => {
  const page = readFileSync('src/pages/Financeiro.jsx', 'utf8');
  const tab = readFileSync('src/components/financeiro/ContasReceberTab.jsx', 'utf8');
  const filtros = readFileSync('src/components/financeiro/contas-receber/FiltrosReceber.jsx', 'utf8');
  assert.match(page, /parseFinanceiroComercialDeepLink/);
  assert.match(page, /evaluateFinanceiroDeepLinkGate/);
  assert.match(page, /financeiro-launchpad-deeplink-notice/);
  assert.match(page, /uniqueKey: `financeiro-contas-a-receber-\$\{contextKey\}-deeplink`/);
  assert.match(tab, /initialSearchTerm/);
  assert.match(tab, /deepLinkFocus/);
  assert.match(tab, /financeiro-deeplink-banner/);
  assert.match(tab, /financeiro-deeplink-empty/);
  assert.match(tab, /buildFinanceiroDeepLinkEmptyMessage/);
  assert.match(tab, /contaReceberMatchesDeepLinkSearch/);
  assert.match(tab, /setDeepLinkBanner\(null\)/);
  assert.match(filtros, /aria-label="Buscar títulos a receber por cliente, documento, pedido ou id"/);
  assert.match(filtros, /placeholder="Buscar por cliente, documento, pedido, id…"/);
});

test('empty deep-link message nunca presume quitação', () => {
  const msg = buildFinanceiroDeepLinkEmptyMessage({
    contaReceberId: 'cr-missing',
    pedidoId: 'ped-1',
    numero: 'PV-1',
  });
  assert.match(msg, /cr-missing/);
  assert.match(msg, /sem presumir quitação/i);
  assert.equal(buildFinanceiroDeepLinkEmptyMessage(null), null);
});

test('deep-link with an explicit group or company waits for matching active IDs', () => {
  const link = parseFinanceiroComercialDeepLink('?pedido_id=synthetic&group_id=g1&empresa_id=e1');
  const context = {link, contextoValido: true, canOpenModule: true, activeScopeType: 'empresa'};
  assert.equal(evaluateFinanceiroDeepLinkGate({...context, activeEmpresaId: 'e1'}).ok, false);
  assert.equal(evaluateFinanceiroDeepLinkGate({...context, activeGroupId: 'g1'}).ok, false);
  assert.equal(evaluateFinanceiroDeepLinkGate({...context, activeGroupId: 'g1', activeEmpresaId: 'e1'}).ok, true);
});
