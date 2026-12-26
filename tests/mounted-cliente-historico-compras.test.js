import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

function resolveChromeBinary() {
  const cache = path.join(os.homedir(), '.cache', 'ms-playwright');
  const installed = existsSync(cache)
    ? readdirSync(cache)
      .filter((n) => /^chromium-\d+$/.test(n))
      .flatMap((n) => ['chrome-linux/chrome', 'chrome-linux64/chrome'].map((f) => path.join(cache, n, f)))
    : [];
  return (
    process.env.CHROME_BIN
    || (process.platform === 'win32'
      ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
      : ['/usr/local/bin/google-chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', ...installed].find(existsSync))
  );
}

test('Chrome montado: Histórico de Compras no detalhe do Cliente (sob demanda, paginação, filtros, detalhe oficial, retorno preservado, vazio/indisponível/restrito)', { timeout: 60000 }, async (t) => {
  const binary = resolveChromeBinary();
  if (!binary || !existsSync(binary)) {
    t.skip('Chromium/Chrome indisponível neste ambiente');
    return;
  }

  const entry = `
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import CadastroClienteCompleto from './src/components/cadastros/CadastroClienteCompleto.jsx';

window.IS_REACT_ACT_ENVIRONMENT = true;
window.__pedidosCalls = [];
window.__mode = 'normal'; // normal | empty | error503 | error403
window.__contexto = 'empresa'; // empresa | grupo
window.__empresaId = 'emp-cpa';
window.__canViewPedidos = true;
window.__openedDetailIds = [];

const rootEl = document.getElementById('root');
const root = createRoot(rootEl);
const createQC = () => new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 0, gcTime: 0 } } });
const checks = [];
const check = (name, cond, detail = '') => {
  checks.push(name);
  if (!cond) throw new Error('FAIL:' + name + (detail ? ' -> ' + detail : ''));
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const setInput = async (el, value) => {
  check('input_exists_' + (el?.id || el?.getAttribute?.('data-filter') || 'unknown'), Boolean(el));
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
};
const clickBtn = async (predicate, label) => {
  const btn = [...document.querySelectorAll('button')].find(predicate);
  check('btn_exists_' + label, Boolean(btn));
  await act(async () => { btn.click(); });
};

const clienteSintetico = {
  id: 'cli-sint-hist-1',
  group_id: 'grp-sint-cpa',
  empresa_id: 'emp-cpa',
  codigo: '00501',
  tipo: 'Pessoa Jurídica',
  status: 'Ativo',
  nome: 'CONSTRUTORA HORIZONTE SINTETICA LTDA',
  razao_social: 'CONSTRUTORA HORIZONTE SINTETICA LTDA',
  documento: '12.345.678/0001-90',
  email: 'suprimentos@horizonte-sintetico.test',
  telefone: '(11) 3123-4567',
};

let qc = createQC();
const renderCadastro = async (keySuffix = '') => {
  await act(async () => {
    root.render(
      <QueryClientProvider client={qc}>
        <div className="min-h-screen bg-slate-50 p-4">
          <div className="max-w-5xl mx-auto bg-white border rounded-lg shadow-sm overflow-hidden">
            <CadastroClienteCompleto key={'cli-hist' + keySuffix} cliente={clienteSintetico} windowMode />
          </div>
        </div>
      </QueryClientProvider>
    );
  });
};

async function run() {
  // 1) Monta o cadastro na aba padrão (Dados Gerais) e prova ZERO chamadas de histórico antes de abrir a aba
  await renderCadastro('-1');
  await act(async () => { await sleep(60); });
  check('lazy_zero_pedidos_calls_before_open', window.__pedidosCalls.length === 0, 'calls=' + window.__pedidosCalls.length);

  // 2) Abre a aba Histórico -> carrega pedidos paginados com Data, Código, Empresa, Situação e Valor
  await clickBtn((b) => /Histórico/i.test(b.textContent || ''), 'tab_historico');
  await act(async () => { await sleep(80); });
  check('open_triggers_pedidos_fetch', window.__pedidosCalls.length === 1, 'calls=' + window.__pedidosCalls.length);
  const firstCall = window.__pedidosCalls[0];
  check('fetch_passes_cliente_and_pagination', firstCall.clienteId === 'cli-sint-hist-1' && firstCall.limit === 20 && firstCall.offset === 0, JSON.stringify(firstCall));
  const sec = document.querySelector('[data-section="cliente-historico-compras"]');
  check('estado_ok_loaded', sec?.getAttribute('data-historico-estado') === 'ok', sec?.getAttribute('data-historico-estado'));
  check('shows_codigo_and_empresa_and_money', (sec.textContent || '').includes('PED-2026-009') && (sec.textContent || '').includes('CPA Matriz') && (sec.textContent || '').includes('R$'), sec.textContent?.slice(0, 300));
  check('shows_confirmed_zero_vs_missing_dash', (sec.textContent || '').includes('0,00') && (sec.textContent || '').includes('—'));
  check('shows_total_badge_25', document.querySelector('[data-historico-total]')?.getAttribute('data-historico-total') === '25');

  // 3) Paginação (página 2 -> offset=20)
  const nextPageBtn = [...document.querySelectorAll('button')].find((b) => /próxima|next/i.test(b.getAttribute('aria-label') || b.title || b.textContent || ''));
  if (nextPageBtn) {
    await act(async () => { nextPageBtn.click(); });
    await act(async () => { await sleep(80); });
    const page2Call = window.__pedidosCalls.at(-1);
    check('pagination_page_2_offset_20', page2Call.offset === 20, JSON.stringify(page2Call));
    check('pagination_page_2_renders_row', (sec.textContent || '').includes('PED-2026-021'));
    const prevPageBtn = [...document.querySelectorAll('button')].find((b) => /anterior|previous/i.test(b.getAttribute('aria-label') || b.title || b.textContent || ''));
    if (prevPageBtn) {
      await act(async () => { prevPageBtn.click(); });
      await act(async () => { await sleep(60); });
    }
  }

  // 4b) Período na página 2 deve resetar para página 1 e nunca esconder PaginationControls quando página atual não tem matches mas existem outras páginas
  check('date_civil_no_tz_shift', (sec.textContent || '').includes(window.__expectedD5Br), 'expected ' + window.__expectedD5Br);
  if (nextPageBtn) {
    // Ir para página 2 (onde só há pedidos antigos fora de 30d) e trocar período
    await act(async () => { nextPageBtn.click(); });
    await act(async () => { await sleep(60); });
    const per30Btn = [...document.querySelectorAll('[data-block="historico-compras-filtros"] button')].find((b) => /Últimos 30 dias/i.test(b.textContent || ''));
    check('filter_periodo_30d_btn_exists', Boolean(per30Btn));
    await act(async () => { per30Btn.click(); });
    await act(async () => { await sleep(60); });
    check('periodo_resets_to_page_1', window.__pedidosCalls.at(-1).offset === 0, JSON.stringify(window.__pedidosCalls.at(-1)));
    // Avançar para página 2 com Últimos 30 dias ativo: página 2 tem 0 matches mas paginação deve permanecer visível!
    const nextBtnForPer = [...document.querySelectorAll('[data-pagination="true"] button')].find((b) => /próxima/i.test(b.textContent || ''));
    if (nextBtnForPer) {
      await act(async () => { nextBtnForPer.click(); });
      await act(async () => { await sleep(60); });
      check('periodo_empty_page_keeps_pagination', Boolean(document.querySelector('[data-historico-mensagem="pagina-sem-periodo"]')) && Boolean(document.querySelector('[data-pagination="true"]')));
    }
    const todosPerBtn = [...document.querySelectorAll('[data-block="historico-compras-filtros"] button')].find((b) => /Todos os períodos/i.test(b.textContent || ''));
    if (todosPerBtn) {
      await act(async () => { todosPerBtn.click(); });
      await act(async () => { await sleep(40); });
    }
  }

  // 4) Filtros (busca + situação + período) -> abrir detalhe oficial -> voltar preservando tudo
  await setInput(document.querySelector('[data-filter="historico-busca"]'), 'PED-2026-009');
  await act(async () => { await sleep(60); });
  const searchCall = window.__pedidosCalls.at(-1);
  check('filter_search_sent_to_contract', searchCall.search === 'PED-2026-009', JSON.stringify(searchCall));

  // Selecionar situação EM_PRODUCAO
  const sitBtn = [...document.querySelectorAll('[data-block="historico-compras-filtros"] button')].find((b) => /Em Produção/i.test(b.textContent || ''));
  check('filter_situacao_btn_exists', Boolean(sitBtn));
  await act(async () => { sitBtn.click(); });
  await act(async () => { await sleep(60); });
  check('filter_status_sent_to_contract', window.__pedidosCalls.at(-1).status === 'EM_PRODUCAO', JSON.stringify(window.__pedidosCalls.at(-1)));

  // Selecionar período Últimos 90 dias
  const perBtn = [...document.querySelectorAll('[data-block="historico-compras-filtros"] button')].find((b) => /Últimos 90 dias/i.test(b.textContent || ''));
  check('filter_periodo_btn_exists', Boolean(perBtn));
  await act(async () => { perBtn.click(); });
  await act(async () => { await sleep(40); });

  // Abrir detalhe oficial do pedido PED-2026-009
  const openBtn = document.querySelector('[data-action="historico-abrir-pedido"][data-historico-pedido-id="ped-sint-009"]');
  check('open_detail_btn_exists', Boolean(openBtn));
  await act(async () => { openBtn.click(); });
  await act(async () => { await sleep(60); });
  check('detail_opened_official_panel', document.querySelector('[data-section="cliente-historico-compras"]')?.getAttribute('data-historico-estado') === 'detalhe');
  check('detail_panel_received_id', window.__openedDetailIds.includes('ped-sint-009'));
  check('detail_panel_received_detail_only', window.__lastDetailOnly === true);

  // 1o Escape com diálogo filho (ex.: pedido-cancel-dialog) aberto NÃO fecha o detalhe do Histórico
  const childCancelEl = document.createElement('div');
  childCancelEl.setAttribute('data-testid', 'pedido-cancel-dialog');
  document.body.appendChild(childCancelEl);
  await act(async () => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await sleep(40);
  });
  check('escape_with_child_dialog_keeps_detail_open', document.querySelector('[data-section="cliente-historico-compras"]')?.getAttribute('data-historico-estado') === 'detalhe');
  check('escape_with_child_dialog_closed_child', !document.querySelector('[data-testid="pedido-cancel-dialog"]'));

  // 2o Escape com pedido-detail-dialog aberto fecha o detalhe e retorna imediatamente à lista via onDetailClosed preservando filtros e foco
  await act(async () => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await sleep(60);
  });
  check('return_from_detail_back_to_list', document.querySelector('[data-section="cliente-historico-compras"]')?.getAttribute('data-historico-estado') === 'ok');
  check('return_preserves_search_filter', document.querySelector('[data-filter="historico-busca"]')?.value === 'PED-2026-009');
  check('return_restores_focus_to_pedido', document.activeElement?.getAttribute?.('data-historico-pedido-id') === 'ped-sint-009');

  // 5) Estado VAZIO confirmado (200 sem linhas)
  qc = createQC();
  window.__mode = 'empty';
  await renderCadastro('-empty');
  await clickBtn((b) => /Histórico/i.test(b.textContent || ''), 'tab_historico_empty');
  await act(async () => { await sleep(60); });
  check('estado_vazio_confirmado', document.querySelector('[data-section="cliente-historico-compras"]')?.getAttribute('data-historico-estado') === 'vazio');

  // 6) Estado INDISPONÍVEL (503) — nunca aparece como vazio
  qc = createQC();
  window.__mode = 'error503';
  await renderCadastro('-503');
  await clickBtn((b) => /Histórico/i.test(b.textContent || ''), 'tab_historico_503');
  await act(async () => { await sleep(60); });
  check('estado_indisponivel_503', document.querySelector('[data-section="cliente-historico-compras"]')?.getAttribute('data-historico-estado') === 'indisponivel');
  check('indisponivel_has_retry_btn', Boolean(document.querySelector('[data-action="historico-compras-tentar-novamente"]')));

  // 7) Estado RESTRITO por HTTP 403
  qc = createQC();
  window.__mode = 'error403';
  await renderCadastro('-403');
  await clickBtn((b) => /Histórico/i.test(b.textContent || ''), 'tab_historico_403');
  await act(async () => { await sleep(60); });
  check('estado_restrito_403', document.querySelector('[data-section="cliente-historico-compras"]')?.getAttribute('data-historico-estado') === 'restrito');

  // 8) Estado RESTRITO por permissão (fail-closed: ZERO chamadas de rede!)
  qc = createQC();
  window.__mode = 'normal';
  window.__canViewPedidos = false;
  const callsBeforeDenied = window.__pedidosCalls.length;
  await renderCadastro('-rbac-denied');
  await clickBtn((b) => /Histórico/i.test(b.textContent || ''), 'tab_historico_denied');
  await act(async () => { await sleep(60); });
  check('estado_restrito_rbac', document.querySelector('[data-section="cliente-historico-compras"]')?.getAttribute('data-historico-estado') === 'restrito');
  check('restrito_rbac_zero_network', window.__pedidosCalls.length === callsBeforeDenied);

  // 9) Escopo GRUPO: exige escolha de Empresa autorizada no contrato atual e depois carrega 3Z
  qc = createQC();
  window.__canViewPedidos = true;
  window.__contexto = 'grupo';
  window.__empresaId = null;
  const callsBeforeGrupo = window.__pedidosCalls.length;
  await renderCadastro('-grupo');
  await clickBtn((b) => /Histórico/i.test(b.textContent || ''), 'tab_historico_grupo');
  await act(async () => { await sleep(60); });
  check('grupo_without_empresa_indisponivel', document.querySelector('[data-section="cliente-historico-compras"]')?.getAttribute('data-historico-estado') === 'indisponivel');
  check('grupo_without_empresa_zero_call', window.__pedidosCalls.length === callsBeforeGrupo);
  const emp3zBtn = [...document.querySelectorAll('[data-block="historico-compras-filtros"] button')].find((b) => /3Z Indústria/i.test(b.textContent || ''));
  check('grupo_empresa_3z_option_exists', Boolean(emp3zBtn));
  await act(async () => { emp3zBtn.click(); });
  await act(async () => { await sleep(80); });
  check('grupo_after_select_3z_loaded', document.querySelector('[data-section="cliente-historico-compras"]')?.getAttribute('data-historico-estado') === 'ok' && (document.querySelector('[data-section="cliente-historico-compras"]')?.textContent || '').includes('3Z Indústria'));

  // Estado final limpo para captura sintética (Empresa CPA com tabela paginada visível)
  qc = createQC();
  window.__contexto = 'empresa';
  window.__empresaId = 'emp-cpa';
  window.__mode = 'normal';
  await renderCadastro('-final-shot');
  await clickBtn((b) => /Histórico/i.test(b.textContent || ''), 'tab_historico_final');
  await act(async () => { await sleep(80); });

  return { checks };
}

run()
  .then((r) => fetch('/result', { method: 'POST', body: JSON.stringify(r) }))
  .catch((e) => fetch('/result', { method: 'POST', body: JSON.stringify({ error: String(e), stack: e?.stack, checks }) }));
`;

  const plugin = {
    name: 'mounted-cliente-historico-boundaries',
    setup(b) {
      b.onResolve({ filter: /^@\/api\/base44Client$/ }, () => ({ path: 'api', namespace: 'boundary' }));
      b.onResolve({ filter: /^@\/api\/runtimeBackend$/ }, () => ({ path: 'runtime', namespace: 'boundary' }));
      b.onResolve({ filter: /^@\/api\/erpHttpSession$/ }, () => ({ path: 'session', namespace: 'boundary' }));
      b.onResolve({ filter: /^@\/api\/httpApiClient$/ }, () => ({ path: 'httpApi', namespace: 'boundary' }));
      b.onResolve({ filter: /^@\/components\/lib\/useContextoVisual$/ }, () => ({ path: 'context', namespace: 'boundary' }));
      b.onResolve({ filter: /^@\/components\/lib\/usePermissions$/ }, () => ({ path: 'permissions', namespace: 'boundary' }));
      b.onResolve({ filter: /^@\/components\/lib\/useWindow$/ }, () => ({ path: 'useWindow', namespace: 'boundary' }));
      b.onResolve({ filter: /^sonner$/ }, () => ({ path: 'sonner', namespace: 'boundary' }));
      b.onResolve({ filter: /PedidoCanonicoPanel$/ }, () => ({ path: 'pedidoPanel', namespace: 'boundary' }));
      b.onResolve({ filter: /(?:GerenciarContatosClienteForm|GerenciarEnderecosClienteForm|ClienteLocaisRevisao|HistoricoOrigemCliente|TimelineCliente|BuscaDadosPublicos)$/ }, () => ({ path: 'child', namespace: 'boundary' }));
      b.onResolve({ filter: /^@\/components\/ui\// }, (args) => ({ path: args.path.split('/').at(-1), namespace: 'boundary' }));
      b.onLoad({ filter: /.*/, namespace: 'boundary' }, (args) => {
        if (args.path === 'api') {
          return { loader: 'jsx', resolveDir: process.cwd(), contents: `export const isHttpBackendMode = true; export const base44 = { auth: { me: async () => ({ id: 'actor-sint', email: 'sint@erp.test' }) } };` };
        }
        if (args.path === 'runtime') {
          return { loader: 'jsx', resolveDir: process.cwd(), contents: `export const resolveErpBackendMode = () => 'http';` };
        }
        if (args.path === 'session') {
          return { loader: 'jsx', resolveDir: process.cwd(), contents: `export const HTTP_CONTEXT_CHANGED = 'erp-http-context-changed'; export const readErpHttpSession = () => ({ actorId: 'actor-sint', email: 'sint@erp.test', groupId: 'grp-sint-cpa', empresaId: window.__empresaId, token: 'tok-sint-hist' });` };
        }
        if (args.path === 'httpApi') {
          return {
            loader: 'jsx',
            resolveDir: process.cwd(),
            contents: `
              export const isHttpApiError = (e) => Boolean(e && typeof e === 'object' && 'status' in e);
              const civilIsoDaysAgo = (days) => {
                const d = new Date();
                d.setHours(0, 0, 0, 0);
                d.setDate(d.getDate() - days);
                const y = d.getFullYear();
                const m = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                return { iso: y + '-' + m + '-' + day + 'T00:00:00Z', br: day + '/' + m + '/' + y };
              };
              const D5 = civilIsoDaysAgo(5);
              window.__expectedD5Br = D5.br;
              const BASE_ROWS = [
                { id: 'ped-sint-009', numero: 'PED-2026-009', empresa_id: 'emp-cpa', status: 'EM_PRODUCAO', total: 14850.5, data_pedido: D5.iso },
                { id: 'ped-sint-008', numero: 'PED-2026-008', empresa_id: 'emp-cpa', status: 'FINALIZADO', total: 0, data_pedido: civilIsoDaysAgo(12).iso },
                { id: 'ped-sint-007', numero: 'PED-2026-007', empresa_id: 'emp-cpa', status: 'APROVADO', total: null, data_pedido: civilIsoDaysAgo(25).iso },
              ];
              const PAGE2_ROWS = [
                { id: 'ped-sint-021', numero: 'PED-2026-021', empresa_id: 'emp-cpa', status: 'FINALIZADO', total: 6320.0, data_pedido: civilIsoDaysAgo(110).iso },
              ];
              const EMP3Z_ROWS = [
                { id: 'ped-3z-001', numero: 'PED-3Z-001', empresa_id: 'emp-3z', status: 'FINALIZADO', total: 9120.0, data_pedido: civilIsoDaysAgo(3).iso },
              ];
              export const createHttpApiClient = ({ getScope } = {}) => ({
                clientes: {
                  listLocais: async () => [],
                  sugestaoVinculo: async () => ({ data: { sugestao: false } }),
                },
                pedidos: {
                  list: async ({ clienteId, limit = 20, offset = 0, search, status } = {}) => {
                    const scope = getScope ? getScope() : {};
                    window.__pedidosCalls.push({ clienteId, limit, offset, search: search || null, status: status || null, empresaId: scope.empresaId || null });
                    if (window.__mode === 'error503') {
                      throw Object.assign(new Error('Serviço de pedidos indisponível'), { status: 503, code: 'SERVICE_UNAVAILABLE' });
                    }
                    if (window.__mode === 'error403') {
                      throw Object.assign(new Error('Sem permissão para listar pedidos'), { status: 403, code: 'FORBIDDEN' });
                    }
                    if (window.__mode === 'empty') {
                      return { data: [], meta: { limit, offset, total: 0, hasMore: false } };
                    }
                    if (scope.empresaId === 'emp-3z') {
                      return { data: EMP3Z_ROWS, meta: { limit, offset, total: 1, hasMore: false } };
                    }
                    if (offset >= 20) {
                      return { data: PAGE2_ROWS, meta: { limit, offset, total: 25, hasMore: false } };
                    }
                    let rows = BASE_ROWS;
                    if (search) rows = rows.filter((r) => r.numero.toLowerCase().includes(search.toLowerCase()));
                    if (status) rows = rows.filter((r) => r.status === status);
                    const total = (search || status) ? rows.length : 25;
                    return { data: rows, meta: { limit, offset, total, hasMore: offset + rows.length < total } };
                  },
                },
              });
            `,
          };
        }
        if (args.path === 'context') {
          return {
            loader: 'jsx',
            resolveDir: process.cwd(),
            contents: `
              const EMPRESAS = [
                { id: 'emp-cpa', nome_fantasia: 'CPA Matriz', group_id: 'grp-sint-cpa' },
                { id: 'emp-3z', nome_fantasia: '3Z Indústria', group_id: 'grp-sint-cpa' },
              ];
              export const useContextoVisual = () => ({
                contexto: window.__contexto,
                grupoAtual: { id: 'grp-sint-cpa', nome_do_grupo: 'Grupo CPA' },
                empresaAtual: EMPRESAS.find((e) => e.id === window.__empresaId) || null,
                empresasDoGrupo: EMPRESAS,
                filterInContext: async () => [],
                createInContext: async () => ({}),
                updateInContext: async () => ({}),
                deleteInContext: async () => ({}),
              });
              export default useContextoVisual;
            `,
          };
        }
        if (args.path === 'permissions') {
          return {
            loader: 'jsx',
            resolveDir: process.cwd(),
            contents: `
              export default () => ({
                isLoading: false,
                canCreate: () => true,
                canEdit: () => true,
                canDelete: () => false,
                hasPermission: (a, b, c) => {
                  const key = [a, b, c].filter(Boolean).join('.');
                  if (/Pedido|visualizar_pedido/i.test(key)) return Boolean(window.__canViewPedidos);
                  return true;
                },
              });
            `,
          };
        }
        if (args.path === 'useWindow') {
          return { loader: 'jsx', resolveDir: process.cwd(), contents: `export const useWindow = () => ({ openWindow: () => {} });` };
        }
        if (args.path === 'sonner') {
          return { loader: 'jsx', resolveDir: process.cwd(), contents: `export const toast = { error: () => {}, success: () => {}, info: () => {} };` };
        }
        if (args.path === 'pedidoPanel') {
          return {
            loader: 'jsx',
            resolveDir: process.cwd(),
            contents: `
              import React, { useEffect, useState } from 'react';
              export default function PedidoCanonicoPanelMock({ initialSelectedId, onDetailClosed, detailOnly }) {
                const [detailOpen, setDetailOpen] = useState(Boolean(initialSelectedId));
                useEffect(() => {
                  window.__lastDetailOnly = detailOnly;
                  if (initialSelectedId) {
                    window.__openedDetailIds.push(initialSelectedId);
                    setDetailOpen(true);
                  }
                }, [initialSelectedId, detailOnly]);
                useEffect(() => {
                  if (!detailOpen) return undefined;
                  const onEscape = (event) => {
                    if (event.key !== 'Escape' || event.defaultPrevented) return;
                    const child = document.querySelector('[data-testid="pedido-cancel-dialog"]');
                    if (child) {
                      event.preventDefault();
                      event.stopPropagation();
                      child.remove();
                      return;
                    }
                    event.preventDefault();
                    setDetailOpen(false);
                    onDetailClosed?.();
                  };
                  window.addEventListener('keydown', onEscape, true);
                  return () => window.removeEventListener('keydown', onEscape, true);
                }, [detailOpen, onDetailClosed]);
                return (
                  <div data-official-pedido-panel={initialSelectedId}>
                    {detailOpen && <div data-testid="pedido-detail-dialog">Painel Oficial do Pedido {initialSelectedId}</div>}
                  </div>
                );
              }
            `,
          };
        }
        if (args.path === 'child') {
          return { loader: 'jsx', resolveDir: process.cwd(), contents: `export default () => null; export const ResumoHistorico = () => null; export const BotaoBuscaAutomatica = () => null;` };
        }
        if (args.path === 'use-toast') {
          return { loader: 'jsx', resolveDir: process.cwd(), contents: `export const useToast = () => ({ toast: () => {} });` };
        }
        if (args.path === 'PaginationControls') {
          return {
            loader: 'jsx',
            resolveDir: process.cwd(),
            contents: `
              import React from 'react';
              export default function PaginationControls({ currentPage, totalItems, itemsPerPage, onPageChange }) {
                const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
                return (
                  <div className="flex items-center justify-between text-xs pt-2" data-pagination="true">
                    <span>Página {currentPage} de {totalPages} ({totalItems} registros)</span>
                    <div className="flex gap-1">
                      <button type="button" aria-label="Anterior" disabled={currentPage <= 1} onClick={() => onPageChange(currentPage - 1)}>Anterior</button>
                      <button type="button" aria-label="Próxima" disabled={currentPage >= totalPages} onClick={() => onPageChange(currentPage + 1)}>Próxima</button>
                    </div>
                  </div>
                );
              }
            `,
          };
        }
        return {
          loader: 'jsx',
          resolveDir: process.cwd(),
          contents: `
            import React, { createContext, useContext } from 'react';
            const TabsCtx = createContext({ value: 'dados-gerais', onValueChange: () => {} });
            const SelectCtx = createContext({ value: '', onValueChange: () => {}, disabled: false });
            const Part = (tag) => React.forwardRef(({ children, ...props }, ref) => React.createElement(tag, { ...props, ref }, children));
            export const Input = Part('input');
            export const Textarea = Part('textarea');
            export const Label = Part('label');
            export const Button = React.forwardRef(({ children, type = 'button', ...props }, ref) => React.createElement('button', { type, ...props, ref }, children));
            export const Dialog = ({ open, children }) => (open ? React.createElement('div', { 'data-dialog': 'open' }, children) : null);
            export const DialogContent = Part('div');
            export const DialogHeader = Part('div');
            export const DialogTitle = Part('h3');
            export const ScrollArea = Part('div');
            export const Tabs = ({ value, onValueChange, children, className }) => (
              <TabsCtx.Provider value={{ value, onValueChange }}>
                <div className={className}>{children}</div>
              </TabsCtx.Provider>
            );
            export const TabsList = Part('div');
            export const TabsTrigger = ({ value, children, disabled, className }) => {
              const ctx = useContext(TabsCtx);
              return (
                <button type="button" disabled={disabled} className={className} data-tab-trigger={value} onClick={() => ctx.onValueChange?.(value)}>
                  {children}
                </button>
              );
            };
            export const TabsContent = ({ value, children, className }) => {
              const ctx = useContext(TabsCtx);
              return ctx.value === value ? <div className={className} data-tab-content={value}>{children}</div> : null;
            };
            export const Badge = Part('span');
            export const Card = Part('div');
            export const CardHeader = Part('div');
            export const CardTitle = Part('h3');
            export const CardContent = Part('div');
            export const Alert = Part('div');
            export const AlertDescription = Part('div');
            export const Table = Part('table');
            export const TableHeader = Part('thead');
            export const TableBody = Part('tbody');
            export const TableRow = Part('tr');
            export const TableHead = Part('th');
            export const TableCell = Part('td');
            export const Select = ({ value, onValueChange, disabled, children }) => (
              <SelectCtx.Provider value={{ value, onValueChange, disabled }}>
                <div>{children}</div>
              </SelectCtx.Provider>
            );
            export const SelectTrigger = ({ children, ...rest }) => <div {...rest}>{children}</div>;
            export const SelectValue = ({ placeholder }) => {
              const ctx = useContext(SelectCtx);
              return <span>{ctx.value || placeholder || ''}</span>;
            };
            export const SelectContent = ({ children }) => <div>{children}</div>;
            export const SelectItem = ({ value, children }) => {
              const ctx = useContext(SelectCtx);
              return (
                <button type="button" onClick={() => !ctx.disabled && ctx.onValueChange?.(value)}>
                  {children}
                </button>
              );
            };
            export default Part('div');
          `,
        };
      });
    },
  };

  const bundle = await build({
    stdin: { contents: entry, resolveDir: process.cwd(), loader: 'jsx' },
    bundle: true,
    write: false,
    format: 'iife',
    jsx: 'automatic',
    plugins: [plugin],
    logLevel: 'silent',
    define: { 'import.meta.env': '{}' },
  });

  let cssText = '';
  const distAssets = path.join(process.cwd(), 'dist', 'assets');
  if (existsSync(distAssets)) {
    const cssFile = readdirSync(distAssets).find((f) => f.endsWith('.css'));
    if (cssFile) cssText = await readFile(path.join(distAssets, cssFile), 'utf8');
  }

  let finish;
  const result = new Promise((r) => { finish = r; });
  const server = createServer((req, res) => {
    if (req.url === '/result') {
      let body = '';
      req.on('data', (d) => { body += d; });
      req.on('end', () => { res.end('ok'); finish(JSON.parse(body)); });
    } else if (req.url === '/bundle.js') {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.end(bundle.outputFiles[0].contents);
    } else if (req.url === '/app.css') {
      res.setHeader('Content-Type', 'text/css; charset=utf-8');
      res.end(cssText);
    } else {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end('<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>');
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}`;
  const profile = await mkdtemp(path.join(os.tmpdir(), 'erp-cliente-historico-'));
  const screenshotPath = process.env.SAVE_SCREENSHOT || '';
  const child = spawn(binary, [
    screenshotPath ? '--headless=new' : '--headless',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1440,1200',
    '--user-data-dir=' + profile,
    ...(screenshotPath ? [`--screenshot=${screenshotPath}`, '--virtual-time-budget=2000'] : []),
    url,
  ], { stdio: 'ignore', windowsHide: true });
  const exitDone = new Promise((r) => child.on('exit', r));
  child.on('error', (e) => finish({ error: e.code }));
  const timer = setTimeout(() => finish({ error: 'CLIENTE_HISTORICO_MOUNTED_TIMEOUT' }), 45000);
  try {
    const report = await result;
    if (screenshotPath) {
      await Promise.race([exitDone, new Promise((r) => setTimeout(r, 5000))]);
    }
    assert.equal(report.error, undefined, JSON.stringify(report));
    assert.ok(Array.isArray(report.checks) && report.checks.length >= 25, `Expected >= 25 checks, got ${report.checks?.length}`);
  } finally {
    clearTimeout(timer);
    child.kill('SIGKILL');
    await Promise.race([exitDone, new Promise((r) => setTimeout(r, 1000))]);
    await new Promise((r) => server.close(r));
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }).catch(() => {});
  }
});

test('Chrome montado: PedidoCanonicoPanel REAL com detailOnly=true (sem listagem geral/flash, fechar Editar retorna ao detalhe, Escape fecha detalhe via onDetailClosed)', { timeout: 60000 }, async (t) => {
  const binary = resolveChromeBinary();
  if (!binary || !existsSync(binary)) { t.skip('no chrome binary'); return; }

  const PEDIDO_UUID = '11111111-1111-4111-8111-111111111111';
  const GRP_UUID = '22222222-2222-4222-8222-222222222222';
  const EMP_UUID = '33333333-3333-4333-8333-333333333333';
  const ACT_UUID = '44444444-4444-4444-8444-444444444444';
  const CLI_EMP_UUID = '55555555-5555-4555-8555-555555555555';
  const PROD_UUID = '66666666-6666-4666-8666-666666666666';
  const UN_UUID = '77777777-7777-4777-8777-777777777777';
  const COND_UUID = '88888888-8888-4888-8888-888888888888';

  const entry = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import PedidoCanonicoPanel from '@/components/comercial/PedidoCanonicoPanel';

window.__listCalls = 0;
window.__detailClosedCount = 0;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const checks = [];
const check = (name, cond, detail = '') => {
  checks.push({ name, ok: Boolean(cond), detail });
  if (!cond) throw new Error('FAIL:' + name + (detail ? ' -> ' + detail : ''));
};

async function run() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const root = createRoot(document.getElementById('root'));

  await act(async () => {
    root.render(
      <QueryClientProvider client={qc}>
        <PedidoCanonicoPanel
          groupId="${GRP_UUID}"
          empresaId="${EMP_UUID}"
          actorId="${ACT_UUID}"
          actorEmail="op@cpa.test"
          sessionToken="tok-detail-only"
          hasPermission={() => true}
          filterInContext={async () => []}
          empresaAtual={{ id: "${EMP_UUID}", nome_fantasia: 'CPA Matriz' }}
          empresas={[{ id: "${EMP_UUID}", nome_fantasia: 'CPA Matriz' }]}
          initialSelectedId="${PEDIDO_UUID}"
          detailOnly={true}
          onDetailClosed={() => { window.__detailClosedCount += 1; }}
        />
      </QueryClientProvider>
    );
  });

  // Aguarda detalhe abrir
  for (let i = 0; i < 40; i++) {
    if (document.querySelector('[data-testid="pedido-detail-dialog"]')) break;
    await act(async () => { await sleep(30); });
  }
  check('detail_dialog_opened', Boolean(document.querySelector('[data-testid="pedido-detail-dialog"]')));
  check('detail_only_zero_list_calls', window.__listCalls === 0, 'listCalls=' + window.__listCalls);
  check('detail_only_no_novo_pedido_btn', !(document.body.textContent || '').includes('Novo pedido'));
  check('detail_only_no_company_table', !document.querySelector('[data-block="central360-pedidos-tabela"]'));

  // Clicar Editar -> abre pedido-form-dialog sem disparar onDetailClosed
  const editBtn = [...document.querySelectorAll('[data-testid="pedido-detail-dialog"] button')].find((b) => /Editar/i.test(b.textContent || ''));
  check('edit_btn_exists', Boolean(editBtn));
  await act(async () => { editBtn.click(); });
  await act(async () => { await sleep(60); });
  check('form_dialog_opened', Boolean(document.querySelector('[data-testid="pedido-form-dialog"]')));
  check('open_edit_did_not_fire_onDetailClosed', window.__detailClosedCount === 0, 'count=' + window.__detailClosedCount);

  // Fechar pedido-form-dialog (botão Fechar) -> retorna ao pedido-detail-dialog SEM sair do histórico!
  const closeFormBtn = [...document.querySelectorAll('[data-testid="pedido-form-dialog"] button')].find((b) => /^Fechar$/i.test((b.textContent || '').trim()));
  check('form_close_btn_exists', Boolean(closeFormBtn));
  await act(async () => { closeFormBtn.click(); });
  await act(async () => { await sleep(60); });
  check('form_close_keeps_detail_open', Boolean(document.querySelector('[data-testid="pedido-detail-dialog"]')));
  check('form_close_did_not_fire_onDetailClosed', window.__detailClosedCount === 0, 'count=' + window.__detailClosedCount);

  // Agora pressionar Escape no detalhe -> fecha detalhe, dispara onDetailClosed=1 e nunca exibe listagem geral da empresa
  await act(async () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await sleep(60);
  });
  check('escape_closes_detail_dialog', !document.querySelector('[data-testid="pedido-detail-dialog"]'));
  check('escape_fires_onDetailClosed_once', window.__detailClosedCount === 1, 'count=' + window.__detailClosedCount);
  check('after_close_zero_company_list_flash', !(document.body.textContent || '').includes('Novo pedido') && !document.querySelector('[data-block="central360-pedidos-tabela"]'));
  check('after_close_still_zero_list_calls', window.__listCalls === 0, 'listCalls=' + window.__listCalls);

  fetch('/result', { method: 'POST', body: JSON.stringify({ ok: true, checks }) });
}
run().catch((err) => fetch('/result', { method: 'POST', body: JSON.stringify({ error: String(err?.stack || err), checks }) }));
`;

  const aliasPlugin = {
    name: 'pedido-detail-only-mocks',
    setup(b) {
      b.onResolve({ filter: /^@\/api\/httpApiClient$/ }, () => ({ path: 'httpApiClient', namespace: 'mock' }));
      b.onResolve({ filter: /^@\/api\/erpHttpSession$/ }, () => ({ path: 'erpHttpSession', namespace: 'mock' }));
      b.onResolve({ filter: /PedidoTitulosHttp(?:\.jsx?)?$/ }, () => ({ path: 'titulosHttp', namespace: 'mock' }));
      b.onResolve({ filter: /usePermissions(?:\.jsx?)?$/ }, () => ({ path: 'permissions', namespace: 'mock' }));
      b.onResolve({ filter: /UserContext(?:\.jsx?)?$/ }, () => ({ path: 'userCtx', namespace: 'mock' }));
      b.onResolve({ filter: /^sonner$/ }, () => ({ path: 'sonner', namespace: 'mock' }));

      b.onLoad({ filter: /.*/, namespace: 'mock' }, (args) => {
        if (args.path === 'erpHttpSession') {
          return {
            loader: 'js',
            resolveDir: process.cwd(),
            contents: `
              export const HTTP_CONTEXT_CHANGED = 'erp-http-context-changed';
              export const readErpHttpSession = () => ({
                token: 'tok-detail-only',
                groupId: '${GRP_UUID}',
                empresaId: '${EMP_UUID}',
                actorId: '${ACT_UUID}',
                email: 'op@cpa.test',
              });
            `,
          };
        }
        if (args.path === 'httpApiClient') {
          return {
            loader: 'js',
            resolveDir: process.cwd(),
            contents: `
              export const central360SessionKey = (token) => token || 'anon';
              const PEDIDO_ROW = {
                id: '${PEDIDO_UUID}',
                numero: 'PED-DETAIL-001',
                status: 'EM_ABERTO',
                tipo_operacao: 'RETIRADA',
                empresa_id: '${EMP_UUID}',
                cliente_empresa_id: '${CLI_EMP_UUID}',
                condicao_pagamento_id: '${COND_UUID}',
                data_entrega_solicitada: '2026-12-05',
                created_at: '2026-11-28T10:00:00Z',
                total: '1500.00',
                itens: [{ id: 'it-1', produto_id: '${PROD_UUID}', unidade_id: '${UN_UUID}', descricao: 'Item Teste', unidade_sigla: 'UN', quantidade: '1', preco_unitario: '1500', desconto: '0', total: '1500', requer_producao: false }],
              };
              export const createHttpApiClient = () => ({
                pedidos: {
                  list: async () => { window.__listCalls += 1; return { data: [], meta: { total: 0 } }; },
                  get: async () => PEDIDO_ROW,
                  history: async () => [],
                },
                comercialMasters: {
                  list: async () => ({
                    clientesEmpresa: [{ id: '${CLI_EMP_UUID}', cliente_id: 'cli-1', group_id: '${GRP_UUID}', empresa_id: '${EMP_UUID}' }],
                    clientes: [{ id: 'cli-1', razao_social: 'Cliente Teste DetailOnly', codigo: '000999' }],
                    condicoes: [{ id: '${COND_UUID}', codigo: '30D', nome: '30 Dias' }],
                    produtos: [{ id: '${PROD_UUID}', codigo: 'PRD-1', descricao: 'Item Teste', unidade_medida_id: '${UN_UUID}' }],
                    unidades: [{ id: '${UN_UUID}', sigla: 'UN' }],
                    tabelas: [],
                  }),
                  resolveClienteEmpresa: async () => ({ clientesEmpresa: [], clientes: [] }),
                  listClienteLocais: async () => [],
                  listObras: async () => [],
                },
              });
            `,
          };
        }
        if (args.path === 'titulosHttp') {
          return { loader: 'jsx', resolveDir: process.cwd(), contents: `export default function PedidoTitulosHttpMock() { return null; }` };
        }
        if (args.path === 'permissions') {
          return { loader: 'js', resolveDir: process.cwd(), contents: `export default function usePermissions() { return { isLoading: false, hasPermission: () => true, canCreate: () => true, canEdit: () => true, canDelete: () => true }; }` };
        }
        if (args.path === 'userCtx') {
          return { loader: 'js', resolveDir: process.cwd(), contents: `export const useUser = () => ({ user: { id: '${ACT_UUID}', email: 'op@cpa.test' } });` };
        }
        if (args.path === 'sonner') {
          return { loader: 'js', resolveDir: process.cwd(), contents: `export const toast = { error: () => {}, success: () => {}, info: () => {} };` };
        }
        return null;
      });
    },
  };

  const bundle = await build({
    stdin: { contents: entry, resolveDir: process.cwd(), loader: 'jsx' },
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    plugins: [aliasPlugin],
    define: { 'import.meta.env': '{}' },
  });

  let finish;
  const result = new Promise((r) => { finish = r; });
  const server = createServer((req, res) => {
    if (req.url === '/result') {
      let body = '';
      req.on('data', (d) => { body += d; });
      req.on('end', () => { res.end('ok'); finish(JSON.parse(body)); });
    } else if (req.url === '/bundle.js') {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.end(bundle.outputFiles[0].contents);
    } else {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end('<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>');
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}`;
  const profile = await mkdtemp(path.join(os.tmpdir(), 'erp-pedido-detail-only-'));
  const child = spawn(binary, ['--headless', '--disable-gpu', '--no-sandbox', '--no-first-run', '--no-default-browser-check', '--user-data-dir=' + profile, url], { stdio: 'ignore', windowsHide: true });
  const exitDone = new Promise((r) => child.on('exit', r));
  child.on('error', (e) => finish({ error: e.code }));
  const timer = setTimeout(() => finish({ error: 'PEDIDO_DETAIL_ONLY_TIMEOUT' }), 30000);
  try {
    const report = await result;
    assert.equal(report.error, undefined, JSON.stringify(report));
    assert.ok(Array.isArray(report.checks) && report.checks.length >= 12, `Expected >= 12 checks, got ${report.checks?.length}`);
  } finally {
    clearTimeout(timer);
    child.kill('SIGKILL');
    await Promise.race([exitDone, new Promise((r) => setTimeout(r, 1000))]);
    await new Promise((r) => server.close(r));
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }).catch(() => {});
  }
});
