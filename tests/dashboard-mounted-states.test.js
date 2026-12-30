import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

function resolveChromeBinary() {
  const cache = join(homedir(), ".cache", "ms-playwright");
  const installed = existsSync(cache)
    ? readdirSync(cache)
      .filter((name) => /^chromium-\d+$/.test(name))
      .flatMap((name) => ["chrome-linux/chrome", "chrome-linux64/chrome"].map((file) => join(cache, name, file)))
    : [];
  return (
    process.env.CHROME_BIN
    || (process.platform === "win32"
      ? "C:/Program Files/Google/Chrome/Application/chrome.exe"
      : ["/usr/local/bin/google-chrome", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", ...installed].find(existsSync))
  );
}

test("Dashboard montado no Chrome: Grupo, troca CPA -> 3Z, perfil restrito, erro, zero confirmado, agregado sintético e drill-down", { timeout: 30000 }, async (t) => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), "Chrome existente necessario; nenhum browser sera instalado");

  const bundle = await build({
    stdin: {
      loader: "jsx",
      resolveDir: process.cwd(),
      contents: `
        import React, { useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import { MemoryRouter, useLocation } from 'react-router-dom';
        import Dashboard from './src/pages/Dashboard.jsx';
        import { __setDashboardTestScenario } from '@/components/lib/useContextoVisual';

        window.addEventListener('error', (event) => {
          fetch('/result', { method: 'POST', body: JSON.stringify({ error: event.message }) });
        });

        function LocationTracker() {
          const loc = useLocation();
          window.__lastLocation = loc.pathname + loc.search;
          return null;
        }

        class CatchBoundary extends React.Component {
          constructor(props) { super(props); this.state = { err: null }; }
          static getDerivedStateFromError(err) { return { err }; }
          componentDidCatch(err) { window.__renderError = String(err && err.stack || err); }
          render() { return this.state.err ? <pre>{String(this.state.err)}</pre> : this.props.children; }
        }

        function TestHarness() {
          const [version, setVersion] = useState(0);
          const [ctxTick, setCtxTick] = useState(0);
          const [aggregate, setAggregate] = useState(null);
          const sharedClientRef = React.useRef(null);
          if (!sharedClientRef.current) {
            sharedClientRef.current = new QueryClient({
              defaultOptions: { queries: { retry: false, gcTime: 0 } },
            });
          }
          window.__rerender = (scenario, agg = null) => {
            __setDashboardTestScenario(scenario);
            setAggregate(agg);
            sharedClientRef.current = new QueryClient({
              defaultOptions: { queries: { retry: false, gcTime: 0 } },
            });
            setVersion((v) => v + 1);
          };
          window.__switchContextInPlace = (scenario, agg = null) => {
            __setDashboardTestScenario(scenario);
            setAggregate(agg);
            setCtxTick((t) => t + 1);
          };
          return (
            <CatchBoundary>
              <QueryClientProvider client={sharedClientRef.current}>
                <MemoryRouter initialEntries={['/Dashboard']}>
                  <LocationTracker />
                  <Dashboard key={version} data-ctx-tick={ctxTick} aggregateOverride={aggregate} />
                </MemoryRouter>
              </QueryClientProvider>
            </CatchBoundary>
          );
        }

        const rootEl = document.querySelector('#root');
        createRoot(rootEl).render(<TestHarness />);

        const wait = async (predicate, label) => {
          for (let i = 0; i < 80; i++) {
            if (predicate()) return;
            await new Promise((r) => setTimeout(r, 25));
          }
          const chip = rootEl.querySelector('[data-kpi-key="vendas_periodo"]');
          const state = chip ? chip.getAttribute('data-indicator-state') : 'NO_CHIP';
          throw new Error('Timeout waiting for: ' + label + ' | chipState=' + state + ' | text=' + (rootEl.textContent || '').slice(0, 300));
        };

        async function run() {
          await wait(() => typeof window.__rerender === 'function', 'harness ready');
          const results = {};
          const seedScopeStorage = ({ groupId, empresaId = null, scopeType = 'empresa' }) => {
            window.localStorage.setItem('group_atual_id', groupId);
            window.localStorage.setItem('contexto_atual', scopeType === 'grupo' ? 'grupo' : 'empresa');
            if (empresaId) window.localStorage.setItem('empresa_atual_id', empresaId);
            else window.localStorage.removeItem('empresa_atual_id');
          };

          // 1) Grupo CPA Consolidado
          seedScopeStorage({ groupId: 'grp-cpa', scopeType: 'grupo' });
          window.__rerender({
            contexto: 'grupo',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA Sintetico' },
            empresaAtual: null,
            empresasDoGrupo: [
              { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
              { id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' },
            ],
            permissions: { all: true },
            counts: { Cliente: 142, Produto: 512, Colaborador: 28 },
            failEntities: [],
            data: {
              Pedido: [
                { id: 'p1', status: 'Faturado', valor_total: 15000, data_pedido: new Date().toISOString() },
                { id: 'p2', status: 'Aprovado', valor_total: 10000, data_pedido: new Date().toISOString() },
                { id: 'p3', status: 'Cancelado', valor_total: 90000, data_pedido: new Date().toISOString() },
              ],
              ContaReceber: [
                { id: 'cr1', status: 'Pendente', valor: 8000 },
                { id: 'cr2', status: 'Vencido', valor: 2000 },
              ],
              ContaPagar: [{ id: 'cp1', status: 'Pendente', valor: 3000 }],
              Produto: [{ id: 'pr1', estoque_atual: 1, estoque_minimo: 10 }],
              Entrega: [{ id: 'e1', status: 'Em Trânsito' }],
              OrdemProducao: [{ id: 'op1', status: 'Em Produção' }],
              Oportunidade: [{ id: 'o1', status: 'Aberto', valor_estimado: 20000 }],
            },
          });

          await wait(() => {
            const chip = rootEl.querySelector('[data-kpi-key="vendas_periodo"]');
            return chip && chip.getAttribute('data-indicator-state') === 'ok';
          }, 'grupo faturamento ok');

          const bannerGrupo = rootEl.querySelector('[data-block="dashboard-multiempresa-banner"]');
          const headerScopeBadge = rootEl.querySelector('[data-dashboard-scope-badge]');
          const headerPeriodBadge = rootEl.querySelector('[data-dashboard-period-range]');
          const stripFatGrupo = rootEl.querySelector('[data-kpi-key="vendas_periodo"]');
          const stripCliGrupo = rootEl.querySelector('[data-kpi-key="clientes_canonico"]');
          const execSepBlock = rootEl.querySelector('[data-block="dashboard-executive-separation"]');
          const finSepBlock = rootEl.querySelector('[data-block="dashboard-financial-separation"]');
          results.grupo = {
            bannerScope: bannerGrupo?.getAttribute('data-scope-type'),
            bannerText: bannerGrupo?.textContent || '',
            headerScopeBadge: headerScopeBadge?.getAttribute('data-dashboard-scope-badge'),
            headerScopeText: headerScopeBadge?.textContent || '',
            headerPeriodRange: headerPeriodBadge?.getAttribute('data-dashboard-period-range'),
            faturamentoState: stripFatGrupo?.getAttribute('data-indicator-state'),
            faturamentoLabel: stripFatGrupo?.textContent || '',
            faturamentoDrillDown: stripFatGrupo?.getAttribute('data-drilldown-url'),
            clientesState: stripCliGrupo?.getAttribute('data-indicator-state'),
            clientesText: stripCliGrupo?.textContent || '',
            executiveSeparationDomains: execSepBlock
              ? Array.from(execSepBlock.querySelectorAll('[data-executive-domain]')).map((el) => el.getAttribute('data-executive-domain'))
              : [],
            executiveNfeDrillDown: execSepBlock?.querySelector('[data-executive-domain="faturamento_nfe"]')?.getAttribute('data-drilldown-url') || '',
            executiveRecebDrillDown: execSepBlock?.querySelector('[data-executive-domain="recebimentos"]')?.getAttribute('data-drilldown-url') || '',
            financialCardsCount: finSepBlock ? finSepBlock.querySelectorAll('[data-financial-card]').length : 0,
            financialDomains: finSepBlock
              ? Array.from(finSepBlock.querySelectorAll('[data-financial-card]')).map((el) => el.getAttribute('data-financial-card'))
              : [],
          };

          const atalhosGrupo = rootEl.querySelector('[data-block="dashboard-acoes-rapidas"]');
          const atalhoComercialGrupo = rootEl.querySelector('[data-action="Dashboard.atalho.comercial"]');
          const atalhoRelatoriosGrupo = rootEl.querySelector('[data-action="Dashboard.atalho.relatorios"]');
          results.atalhosGrupo = {
            present: Boolean(atalhosGrupo),
            comercialUrl: atalhoComercialGrupo?.getAttribute('data-drilldown-url') || '',
            relatoriosUrl: atalhoRelatoriosGrupo?.getAttribute('data-drilldown-url') || '',
            keys: atalhosGrupo
              ? Array.from(atalhosGrupo.querySelectorAll('[data-action^="Dashboard.atalho."]')).map((el) => el.getAttribute('data-action'))
              : [],
          };

          // Prova de navegação real do atalho (ainda em /Dashboard) preservando período/contexto do Grupo
          await wait(() => {
            const btn = rootEl.querySelector('[data-action="Dashboard.atalho.comercial"]');
            return Boolean(btn) && !btn.disabled && /scopeType=grupo/.test(btn.getAttribute('data-drilldown-url') || '');
          }, 'atalho comercial Grupo habilitado');
          rootEl.querySelector('[data-action="Dashboard.atalho.comercial"]').click();
          await wait(
            () => String(window.__lastLocation || '').startsWith('/Comercial?')
              && String(window.__lastLocation || '').includes('periodo=mes')
              && String(window.__lastLocation || '').includes('scopeType=grupo')
              && String(window.__lastLocation || '').includes('group_id=grp-cpa')
              && !String(window.__lastLocation || '').includes('empresa_id='),
            'atalho comercial Grupo navega com período/contexto',
          );
          results.atalhosGrupo.comercialLocation = window.__lastLocation;

          // Clique de drill-down deve navegar para /Relatorios com filtros iguais
          stripFatGrupo.click();
          await wait(() => String(window.__lastLocation || '').startsWith('/Relatorios?'), 'drilldown navigation');
          results.drillDownLocation = window.__lastLocation;

          // 2) Troca de contexto para Empresa CPA + preservação de período na ida ao Relatório e volta ao Dashboard
          window.localStorage.setItem('dashboard_periodo', 'trimestre');
          seedScopeStorage({ groupId: 'grp-cpa', empresaId: 'emp-cpa', scopeType: 'empresa' });
          const cpaScenario = {
            contexto: 'empresa',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA Sintetico' },
            empresaAtual: { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
            empresasDoGrupo: [
              { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
              { id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' },
            ],
            permissions: { all: true },
            counts: { Cliente: 90, Produto: 300, Colaborador: 18 },
            failEntities: [],
            data: {
              Pedido: [{ id: 'p1', status: 'Faturado', valor_total: 12000, data_pedido: new Date().toISOString() }],
              ContaReceber: [], ContaPagar: [], Produto: [], Entrega: [], OrdemProducao: [], Oportunidade: [],
            },
          };
          window.__rerender(cpaScenario);

          await wait(() => {
            const b = rootEl.querySelector('[data-block="dashboard-multiempresa-banner"]');
            return b && b.getAttribute('data-scope-type') === 'empresa' && b.textContent.includes('CPA Matriz');
          }, 'empresa CPA');

          const cpaVendasCard = rootEl.querySelector('[data-kpi-key="vendas_periodo"]');
          const cpaDrillDownBefore = cpaVendasCard?.getAttribute('data-drilldown-url') || '';
          cpaVendasCard.click();
          await wait(() => String(window.__lastLocation || '').includes('periodo=trimestre'), 'cpa drilldown trimestre');
          const cpaReportLocation = window.__lastLocation;

          // Volta para /Dashboard: deve preservar periodo=trimestre e contexto emp-cpa
          window.__rerender(cpaScenario);
          await wait(() => {
            const b = rootEl.querySelector('[data-block="dashboard-multiempresa-banner"]');
            return b && b.getAttribute('data-scope-type') === 'empresa' && b.textContent.includes('CPA Matriz');
          }, 'volta dashboard preserva filtros');

          await wait(() => {
            const btn = rootEl.querySelector('[data-action="Dashboard.atalho.comercial"]');
            const fin = rootEl.querySelector('[data-action="Dashboard.atalho.financeiro"]');
            const url = btn?.getAttribute('data-drilldown-url') || '';
            const finUrl = fin?.getAttribute('data-drilldown-url') || '';
            return Boolean(btn) && !btn.disabled
              && /periodo=trimestre/.test(url)
              && /empresa_id=emp-cpa/.test(url)
              && /periodo=trimestre/.test(finUrl)
              && /empresa_id=emp-cpa/.test(finUrl);
          }, 'atalhos CPA prontos com trimestre');
          const atalhoComercialUrlCpa = rootEl.querySelector('[data-action="Dashboard.atalho.comercial"]')?.getAttribute('data-drilldown-url') || '';
          const atalhoFinanceiroUrlCpa = rootEl.querySelector('[data-action="Dashboard.atalho.financeiro"]')?.getAttribute('data-drilldown-url') || '';
          const quickAccessComercialCpa = rootEl.querySelector('[data-action="Dashboard.abrir.Comercial e Vendas"]')?.getAttribute('data-drilldown-url') || '';
          const quickAccessFinanceiroCpa = rootEl.querySelector('[data-action="Dashboard.abrir.Financeiro e Contábil"]')?.getAttribute('data-drilldown-url') || '';

          results.cpa = {
            bannerScope: rootEl.querySelector('[data-block="dashboard-multiempresa-banner"]')?.getAttribute('data-scope-type'),
            drillDown: cpaDrillDownBefore,
            reportLocation: cpaReportLocation,
            preservedDrillDownAfterReturn: rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.getAttribute('data-drilldown-url') || '',
            preservedPeriodBadge: rootEl.querySelector('[data-dashboard-period-range]')?.getAttribute('data-dashboard-period-range') || '',
            atalhoComercialUrl: atalhoComercialUrlCpa,
            atalhoFinanceiroUrl: atalhoFinanceiroUrlCpa,
            quickAccessComercialUrl: quickAccessComercialCpa,
            quickAccessFinanceiroUrl: quickAccessFinanceiroCpa,
          };
          window.localStorage.setItem('dashboard_periodo', 'mes');

          // 3) Troca de contexto para Empresa 3Z com zero confirmado em vendas e clientes
          seedScopeStorage({ groupId: 'grp-cpa', empresaId: 'emp-3z', scopeType: 'empresa' });
          window.__rerender({
            contexto: 'empresa',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA Sintetico' },
            empresaAtual: { id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' },
            empresasDoGrupo: [
              { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
              { id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' },
            ],
            permissions: { all: true },
            counts: { Cliente: 0, Produto: 212, Colaborador: 10 },
            failEntities: [],
            data: {
              Pedido: [], ContaReceber: [], ContaPagar: [], Produto: [], Entrega: [], OrdemProducao: [], Oportunidade: [],
            },
          });

          await wait(() => {
            const b = rootEl.querySelector('[data-block="dashboard-multiempresa-banner"]');
            const c = rootEl.querySelector('[data-kpi-key="clientes_canonico"]');
            return b && b.textContent.includes('3Z Filial') && c && c.getAttribute('data-indicator-state') === 'zero_confirmado';
          }, 'empresa 3Z zero confirmado');

          const atalhoComercial3z = rootEl.querySelector('[data-action="Dashboard.atalho.comercial"]');
          const atalhoCadastros3z = rootEl.querySelector('[data-action="Dashboard.atalho.cadastros"]');
          const quickAccessComercial3z = rootEl.querySelector('[data-action="Dashboard.abrir.Comercial e Vendas"]')?.getAttribute('data-drilldown-url') || '';
          results.empresa3z = {
            bannerText: rootEl.querySelector('[data-block="dashboard-multiempresa-banner"]')?.textContent || '',
            faturamentoState: rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.getAttribute('data-indicator-state'),
            clientesState: rootEl.querySelector('[data-kpi-key="clientes_canonico"]')?.getAttribute('data-indicator-state'),
            drillDown: rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.getAttribute('data-drilldown-url'),
            atalhoComercialUrl: atalhoComercial3z?.getAttribute('data-drilldown-url') || '',
            atalhoCadastrosUrl: atalhoCadastros3z?.getAttribute('data-drilldown-url') || '',
            quickAccessComercialUrl: quickAccessComercial3z,
          };

          // 4) Perfil restrito (sem permissão Comercial/Financeiro)
          window.__rerender({
            contexto: 'empresa',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA Sintetico' },
            empresaAtual: { id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' },
            empresasDoGrupo: [{ id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' }],
            permissions: { all: false, allowed: ['Dashboard', 'Estoque', 'Cadastros', 'Relatorios'] },
            counts: { Cliente: 5, Produto: 15, Colaborador: 2 },
            failEntities: [],
            data: { Pedido: [], ContaReceber: [], ContaPagar: [], Produto: [], Entrega: [], OrdemProducao: [], Oportunidade: [] },
          });

          await wait(() => {
            const fat = rootEl.querySelector('[data-kpi-key="vendas_periodo"]');
            const produtos = rootEl.querySelector('[data-kpi-key="produtos_canonico"]');
            const estadoProdutos = produtos?.getAttribute('data-indicator-state');
            return fat?.getAttribute('data-indicator-state') === 'sem_acesso'
              && estadoProdutos && estadoProdutos !== 'carregando';
          }, 'perfil restrito e consulta de produtos concluída');

          results.restrito = {
            faturamentoState: rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.getAttribute('data-indicator-state'),
            saldoState: rootEl.querySelector('[data-kpi-key="contas_receber"]')?.getAttribute('data-indicator-state'),
            produtosState: rootEl.querySelector('[data-kpi-key="produtos_canonico"]')?.getAttribute('data-indicator-state'),
          };

          // 5) Erro de consulta nunca mascara como zero
          window.__rerender({
            contexto: 'empresa',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA Sintetico' },
            empresaAtual: { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
            empresasDoGrupo: [{ id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' }],
            permissions: { all: true },
            counts: { Cliente: 10, Produto: 20, Colaborador: 5 },
            failEntities: ['Pedido', 'Cliente'],
            data: { Pedido: [], ContaReceber: [], ContaPagar: [], Produto: [], Entrega: [], OrdemProducao: [], Oportunidade: [] },
          });

          await wait(() => {
            const fat = rootEl.querySelector('[data-kpi-key="vendas_periodo"]');
            const cli = rootEl.querySelector('[data-kpi-key="clientes_canonico"]');
            const errBanner = rootEl.querySelector('[data-block="dashboard-error-banner"]');
            return (
              fat && fat.getAttribute('data-indicator-state') === 'erro' &&
              cli && cli.getAttribute('data-indicator-state') === 'erro' &&
              Boolean(errBanner)
            );
          }, 'erro consulta', 8000);

          results.erro = {
            faturamentoState: rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.getAttribute('data-indicator-state'),
            clientesState: rootEl.querySelector('[data-kpi-key="clientes_canonico"]')?.getAttribute('data-indicator-state'),
            hasErrorBanner: Boolean(rootEl.querySelector('[data-block="dashboard-error-banner"]')),
          };

          // 6) Contrato oficial de agregado (sintético)
          window.__rerender({
            contexto: 'grupo',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA Sintetico' },
            empresaAtual: null,
            empresasDoGrupo: [{ id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' }],
            permissions: { all: true },
            counts: { Cliente: 50, Produto: 100, Colaborador: 10 },
            failEntities: [],
            data: { Pedido: [], ContaReceber: [], ContaPagar: [], Produto: [], Entrega: [], OrdemProducao: [], Oportunidade: [] },
          }, {
            contractVersion: 'v1',
            counts: { Cliente: 50, Produto: 100, Colaborador: 10 },
            operational: { totalVendas: 98765, pedidosPeriodoCount: 12, ticketMedio: 8230.42, otd: 97.5 },
          });

          await wait(() => {
            const banner = rootEl.querySelector('[data-block="dashboard-multiempresa-banner"]');
            return banner && banner.textContent.includes('Agregados oficiais');
          }, 'agregados oficiais');

          results.agregado = {
            bannerText: rootEl.querySelector('[data-block="dashboard-multiempresa-banner"]')?.textContent || '',
            faturamentoText: rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.textContent || '',
          };

          // 7) Limite canônico de 200 registros (201 elegiveis / 200 retornados) propaga estado 'parcial' ate o componente real
          const cappedPedidos = Array.from({ length: 200 }, (_, idx) => ({
            id: 'cap-' + idx,
            status: 'Faturado',
            valor_total: 100,
            data_pedido: new Date().toISOString(),
          }));
          window.__rerender({
            contexto: 'empresa',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA Sintetico' },
            empresaAtual: { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
            empresasDoGrupo: [
              { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
              { id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' },
            ],
            permissions: { all: true },
            counts: { Cliente: 90, Produto: 300, Colaborador: 18 },
            failEntities: [],
            data: {
              Pedido: cappedPedidos,
              ContaReceber: [{ id: 'cr-ok', status: 'Pendente', valor: 4500 }],
              ContaPagar: [],
              Produto: [],
              Entrega: [],
              OrdemProducao: [],
              Oportunidade: [],
            },
          });

          await wait(() => {
            const fat = rootEl.querySelector('[data-kpi-key="vendas_periodo"]');
            const partialBadge = rootEl.querySelector('[data-dashboard-partial="true"]');
            return fat && fat.getAttribute('data-indicator-state') === 'parcial' && Boolean(partialBadge);
          }, 'amostra parcial no Dashboard real');

          results.parcial = {
            faturamentoState: rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.getAttribute('data-indicator-state'),
            faturamentoText: rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.textContent || '',
            pedidosState: rootEl.querySelector('[data-kpi-key="pedidos_periodo"]')?.getAttribute('data-indicator-state'),
            contasReceberState: rootEl.querySelector('[data-kpi-key="contas_receber"]')?.getAttribute('data-indicator-state'),
            hasPartialBannerBadge: Boolean(rootEl.querySelector('[data-dashboard-partial="true"]')),
          };

          // 8) Contrato oficial de Pedidos do Codex (meta.resumo em escopo empresa: 201 elegiveis) supera pagina de 200 mas mantem Financeiro parcial
          const cappedContasReceber = Array.from({ length: 200 }, (_, idx) => ({
            id: 'cr-cap-' + idx,
            status: 'Pendente',
            valor: 50,
          }));
          window.__rerender({
            contexto: 'empresa',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA Sintetico' },
            empresaAtual: { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
            empresasDoGrupo: [{ id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' }],
            permissions: { all: true },
            counts: { Cliente: 90, Produto: 300, Colaborador: 18 },
            failEntities: [],
            data: {
              Pedido: cappedPedidos,
              ContaReceber: cappedContasReceber,
              ContaPagar: [],
              Produto: [],
              Entrega: [],
              OrdemProducao: [],
              Oportunidade: [],
            },
          }, {
            data: [],
            meta: {
              total: 201,
              resumo: {
                estado: 'confirmado',
                fonte: 'Pedido',
                natureza: 'valor_de_pedidos',
                escopo: 'empresa',
                quantidade: 201,
                valor_total: '42500.000000',
                ticket_medio: '211.442786',
                periodo: {
                  inicio: '2026-11-01T00:00:00-03:00',
                  fim: '2026-11-30T00:00:00-03:00',
                  fim_exclusivo: true,
                },
                excluir_cancelados: true,
              },
            },
          });

          await wait(() => {
            const aggBadge = rootEl.querySelector('[data-aggregate-source]');
            const fat = rootEl.querySelector('[data-kpi-key="vendas_periodo"]');
            const cr = rootEl.querySelector('[data-kpi-key="contas_receber"]');
            return (
              aggBadge &&
              aggBadge.getAttribute('data-aggregate-source') === 'pedidos-official-plus-derived' &&
              fat &&
              fat.getAttribute('data-indicator-state') === 'ok' &&
              cr &&
              cr.getAttribute('data-indicator-state') === 'parcial'
            );
          }, 'resumo oficial de Pedidos do Codex');

          results.pedidosOficialCodex = {
            aggregateSource: rootEl.querySelector('[data-aggregate-source]')?.getAttribute('data-aggregate-source'),
            faturamentoState: rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.getAttribute('data-indicator-state'),
            faturamentoText: rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.textContent || '',
            faturamentoSource: rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.getAttribute('data-indicator-source'),
            pedidosText: rootEl.querySelector('[data-kpi-key="pedidos_periodo"]')?.textContent || '',
            contasReceberState: rootEl.querySelector('[data-kpi-key="contas_receber"]')?.getAttribute('data-indicator-state'),
          };

          // 8b) Contrato oficial de Pedidos no GRUPO (meta.modo='somente_resumo', data:[], decomposicao por Empresa)
          window.__switchedEmpresas = [];
          window.__rerender({
            contexto: 'grupo',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA Sintetico' },
            empresaAtual: null,
            empresasDoGrupo: [
              { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
              { id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' },
            ],
            permissions: { all: true },
            counts: { Cliente: 142, Produto: 512, Colaborador: 28 },
            failEntities: [],
            data: {
              Pedido: [],
              ContaReceber: [],
              ContaPagar: [],
              Produto: [],
              Entrega: [],
              OrdemProducao: [],
              Oportunidade: [],
            },
          }, {
            data: [],
            meta: {
              modo: 'somente_resumo',
              total: 201,
              limit: 0,
              offset: 0,
              resumo: {
                estado: 'confirmado',
                fonte: 'Pedido',
                natureza: 'valor_de_pedidos',
                escopo: 'grupo',
                consistencia: 'snapshot_unico',
                quantidade: 201,
                valor_total: '250000.500000',
                ticket_medio: '1243.783582',
                periodo: {
                  inicio: '2026-11-01T00:00:00-03:00',
                  fim: '2026-11-30T00:00:00-03:00',
                  fim_exclusivo: true,
                },
                excluir_cancelados: true,
                empresas: [
                  { empresa_id: 'emp-cpa', quantidade: 150, valor_total: '200000.250000', ticket_medio: '1333.335000' },
                  { empresa_id: 'emp-3z', quantidade: 51, valor_total: '50000.250000', ticket_medio: '980.397059' },
                ],
              },
            },
          });

          await wait(() => {
            const decomp = rootEl.querySelector('[data-block="dashboard-grupo-pedidos-decomposicao"]');
            const fat = rootEl.querySelector('[data-kpi-key="vendas_periodo"]');
            return Boolean(decomp && fat && fat.getAttribute('data-indicator-state') === 'ok' && (fat.textContent || '').includes('250.000'));
          }, 'resumo oficial de Pedidos do Grupo com decomposicao por empresa');

          const btn3z = rootEl.querySelector('[data-grupo-empresa-resumo="emp-3z"]');
          if (btn3z) btn3z.click();

          results.grupoPedidosOficial = {
            faturamentoState: rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.getAttribute('data-indicator-state'),
            faturamentoSource: rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.getAttribute('data-indicator-source'),
            faturamentoText: rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.textContent || '',
            decomposicaoCount: rootEl.querySelectorAll('[data-grupo-empresa-resumo]').length,
            decomposicaoText: rootEl.querySelector('[data-block="dashboard-grupo-pedidos-decomposicao"]')?.textContent || '',
            switchedTo3z: window.__switchedEmpresas.includes('emp-3z'),
          };

          // 9) Resposta atrasada na troca CPA -> 3Z (mesma instancia React Query) nao sobrescreve 3Z
          let resolveLateCpa;
          const lateCpaPromise = new Promise((resolve) => { resolveLateCpa = resolve; });
          window.__rerender({
            contexto: 'empresa',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA Sintetico' },
            empresaAtual: { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
            empresasDoGrupo: [
              { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
              { id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' },
            ],
            permissions: { all: true },
            counts: { Cliente: 90, Produto: 300, Colaborador: 18 },
            failEntities: [],
            delayedByEmpresa: { 'emp-cpa:Pedido': lateCpaPromise },
            data: { Pedido: [], ContaReceber: [], ContaPagar: [], Produto: [], Entrega: [], OrdemProducao: [], Oportunidade: [] },
          });

          await new Promise((r) => setTimeout(r, 40));

          window.__switchContextInPlace({
            contexto: 'empresa',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA Sintetico' },
            empresaAtual: { id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' },
            empresasDoGrupo: [
              { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
              { id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' },
            ],
            permissions: { all: true },
            counts: { Cliente: 12, Produto: 40, Colaborador: 6 },
            failEntities: [],
            delayedByEmpresa: {},
            data: {
              Pedido: [{ id: 'p-3z', status: 'Faturado', valor_total: 7777, data_pedido: new Date().toISOString() }],
              ContaReceber: [], ContaPagar: [], Produto: [], Entrega: [], OrdemProducao: [], Oportunidade: [],
            },
          });

          await wait(() => {
            const fat = rootEl.querySelector('[data-kpi-key="vendas_periodo"]');
            return fat && fat.getAttribute('data-indicator-state') === 'ok' && (fat.textContent || '').includes('7.777');
          }, '3Z carregado antes da resposta atrasada da CPA');

          // Agora chega a resposta atrasada da CPA com 999.999
          resolveLateCpa([{ id: 'p-cpa-late', status: 'Faturado', valor_total: 999999, data_pedido: new Date().toISOString() }]);
          await new Promise((r) => setTimeout(r, 150));

          results.respostaAtrasada = {
            bannerText: rootEl.querySelector('[data-block="dashboard-multiempresa-banner"]')?.textContent || '',
            faturamentoText: rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.textContent || '',
          };

          // 9b) CPA -> 3Z -> CPA (A -> B -> A) com resposta tardia da primeira CPA nao sobrescreve a segunda CPA
          let resolveFirstCpa;
          const firstCpaPromise = new Promise((resolve) => { resolveFirstCpa = resolve; });
          window.__rerender({
            contexto: 'empresa',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA Sintetico' },
            empresaAtual: { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
            empresasDoGrupo: [
              { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
              { id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' },
            ],
            permissions: { all: true },
            counts: { Cliente: 90, Produto: 300, Colaborador: 18 },
            failEntities: [],
            delayedByEmpresa: { 'emp-cpa:Pedido': firstCpaPromise },
            data: { Pedido: [], ContaReceber: [], ContaPagar: [], Produto: [], Entrega: [], OrdemProducao: [], Oportunidade: [] },
          });
          await wait(() => {
            const kpi = rootEl.querySelector('[data-kpi-key="vendas_periodo"]');
            const sep = rootEl.querySelector('[data-executive-domain="valor_pedidos"]');
            return (
              kpi && kpi.getAttribute('data-indicator-state') === 'carregando' &&
              sep && sep.getAttribute('data-indicator-state') === 'carregando'
            );
          }, 'estado carregando visivel enquanto requisicao esta pendente');

          results.carregando = {
            kpiState: rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.getAttribute('data-indicator-state'),
            kpiText: rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.textContent || '',
            sepState: rootEl.querySelector('[data-executive-domain="valor_pedidos"]')?.getAttribute('data-indicator-state'),
            sepText: rootEl.querySelector('[data-executive-domain="valor_pedidos"]')?.textContent || '',
          };

          // Validar layout responsivo em tela menor (390px) sem estouro horizontal
          rootEl.style.width = '390px';
          rootEl.style.maxWidth = '390px';
          rootEl.style.overflowX = 'auto';
          await new Promise((r) => setTimeout(r, 40));
          const headerEl = rootEl.querySelector('[data-block="dashboard-header"]');
          const sepEl = rootEl.querySelector('[data-block="dashboard-executive-separation"]');
          results.narrowViewport = {
            containerWidth: Math.round(rootEl.getBoundingClientRect().width),
            headerWidth: headerEl ? Math.round(headerEl.getBoundingClientRect().width) : 0,
            sepWidth: sepEl ? Math.round(sepEl.getBoundingClientRect().width) : 0,
            scrollWidth: rootEl.scrollWidth,
          };
          rootEl.style.width = '';
          rootEl.style.maxWidth = '';
          rootEl.style.overflowX = '';

          // B: troca para 3Z + dispara HTTP_CONTEXT_CHANGED (como o switcher real faz)
          window.dispatchEvent(new Event('erp-http-context-changed'));
          window.__switchContextInPlace({
            contexto: 'empresa',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA Sintetico' },
            empresaAtual: { id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' },
            empresasDoGrupo: [
              { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
              { id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' },
            ],
            permissions: { all: true },
            counts: { Cliente: 12, Produto: 40, Colaborador: 6 },
            failEntities: [],
            delayedByEmpresa: {},
            data: { Pedido: [{ id: 'p-3z-aba', status: 'Faturado', valor_total: 3333, data_pedido: new Date().toISOString() }], ContaReceber: [], ContaPagar: [], Produto: [], Entrega: [], OrdemProducao: [], Oportunidade: [] },
          });
          await wait(() => (rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.textContent || '').includes('3.333'), '3Z na ida A->B');

          // Volta para A (CPA) com nova geracao de contexto e dados frescos 55.555
          window.dispatchEvent(new Event('erp-http-context-changed'));
          window.__switchContextInPlace({
            contexto: 'empresa',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA Sintetico' },
            empresaAtual: { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
            empresasDoGrupo: [
              { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
              { id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' },
            ],
            permissions: { all: true },
            counts: { Cliente: 90, Produto: 300, Colaborador: 18 },
            failEntities: [],
            delayedByEmpresa: {},
            data: { Pedido: [{ id: 'p-cpa-fresh', status: 'Faturado', valor_total: 55555, data_pedido: new Date().toISOString() }], ContaReceber: [], ContaPagar: [], Produto: [], Entrega: [], OrdemProducao: [], Oportunidade: [] },
          });
          await wait(() => (rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.textContent || '').includes('55.555'), 'CPA fresca no retorno A->B->A');

          // Resposta tardia da PRIMEIRA CPA chega agora com 888.888 e NAO pode contaminar
          resolveFirstCpa([{ id: 'p-cpa-stale', status: 'Faturado', valor_total: 888888, data_pedido: new Date().toISOString() }]);
          await new Promise((r) => setTimeout(r, 120));

          results.abaAtrasada = {
            faturamentoText: rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.textContent || '',
          };

          // 9c) Revogacao do perfil em runtime: Comercial revogado -> fail-closed imediato para sem_acesso sem vazar 55.555
          window.__switchContextInPlace({
            contexto: 'empresa',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA Sintetico' },
            empresaAtual: { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
            empresasDoGrupo: [{ id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' }],
            permissions: { all: false, allowed: ['Dashboard', 'Estoque'] },
            counts: { Cliente: 90, Produto: 300, Colaborador: 18 },
            failEntities: [],
            delayedByEmpresa: {},
            data: { Pedido: [{ id: 'p-cpa-fresh', status: 'Faturado', valor_total: 55555, data_pedido: new Date().toISOString() }], ContaReceber: [], ContaPagar: [], Produto: [], Entrega: [], OrdemProducao: [], Oportunidade: [] },
          });
          await wait(() => rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.getAttribute('data-indicator-state') === 'sem_acesso', 'revogacao perfil Comercial');

          results.revogacaoPerfil = {
            vendasState: rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.getAttribute('data-indicator-state'),
            vendasText: rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.textContent || '',
          };

          // 9c2) Revogacao total do Dashboard -> ProtectedSection oculta tudo sem vazar indicadores
          window.__switchContextInPlace({
            contexto: 'empresa',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA Sintetico' },
            empresaAtual: { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
            empresasDoGrupo: [{ id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' }],
            permissions: { all: false, allowed: [] },
            counts: { Cliente: 90, Produto: 300, Colaborador: 18 },
            failEntities: [],
            delayedByEmpresa: {},
            data: { Pedido: [{ id: 'p-cpa-fresh', status: 'Faturado', valor_total: 55555, data_pedido: new Date().toISOString() }], ContaReceber: [], ContaPagar: [], Produto: [], Entrega: [], OrdemProducao: [], Oportunidade: [] },
          });
          await wait(() => !rootEl.querySelector('[data-kpi-key="vendas_periodo"]'), 'revogacao total do Dashboard');
          results.revogacaoTotal = {
            hasVendasKpi: Boolean(rootEl.querySelector('[data-kpi-key="vendas_periodo"]')),
            textLength: (rootEl.textContent || '').trim().length,
          };

          // 9d) Contrato incompleto com campos nulos (contraprova Codex): rejeitado fail-closed, exibe Indisponivel e NUNCA R$ 0,00
          window.__rerender({
            contexto: 'empresa',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA Sintetico' },
            empresaAtual: { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
            empresasDoGrupo: [{ id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' }],
            permissions: { all: true },
            counts: { Cliente: 90, Produto: 300, Colaborador: 18 },
            failEntities: [],
            data: { Pedido: [], ContaReceber: [], ContaPagar: [], Produto: [], Entrega: [], OrdemProducao: [], Oportunidade: [] },
          }, {
            operational: {
              totalVendas: null,
              pedidosPeriodoCount: null,
              ticketMedio: null,
            },
          });
          await wait(() => rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.getAttribute('data-indicator-state') === 'erro', 'campos nulos exibem Indisponivel');

          results.camposNulos = {
            vendasState: rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.getAttribute('data-indicator-state'),
            vendasText: rootEl.querySelector('[data-kpi-key="vendas_periodo"]')?.textContent || '',
            pedidosState: rootEl.querySelector('[data-kpi-key="pedidos_periodo"]')?.getAttribute('data-indicator-state'),
            pedidosText: rootEl.querySelector('[data-kpi-key="pedidos_periodo"]')?.textContent || '',
          };

          return results;
        }

        run()
          .then((res) => fetch('/result', { method: 'POST', body: JSON.stringify(res) }))
          .catch((err) => fetch('/result', { method: 'POST', body: JSON.stringify({ error: String(err && err.stack || err) }) }));
      `,
    },
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    define: { "import.meta.env": "{}" },
    plugins: [
      {
        name: "dashboard-synthetic-mocks",
        setup(b) {
          const modules = {
            context: `
              let current = {
                contexto: 'grupo',
                grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA Sintetico' },
                empresaAtual: null,
                empresasDoGrupo: [],
                permissions: { all: true },
                counts: { Cliente: 0, Produto: 0, Colaborador: 0 },
                failEntities: [],
                data: {},
              };
              export const __setDashboardTestScenario = (next) => { current = { ...current, ...next }; };
              export const __getDashboardTestScenario = () => current;
              export const useContextoVisual = () => ({
                contexto: current.contexto,
                grupoAtual: current.grupoAtual,
                empresaAtual: current.empresaAtual,
                empresasDoGrupo: current.empresasDoGrupo || [],
                estaNoGrupo: current.contexto === 'grupo',
                alternarContexto: (ctx, emp) => {
                  if (ctx === 'empresa' && emp?.id && Array.isArray(window.__switchedEmpresas)) {
                    window.__switchedEmpresas.push(emp.id);
                  }
                },
                getFiltroContexto: () => (current.contexto === 'grupo' ? { group_id: current.grupoAtual?.id } : { group_id: current.grupoAtual?.id, empresa_id: current.empresaAtual?.id }),
                filterInContext: async (entityName) => {
                  const snapEmpresaId = current.empresaAtual?.id || '';
                  const delayedKey = snapEmpresaId + ':' + entityName;
                  if (current.delayedByEmpresa && current.delayedByEmpresa[delayedKey]) {
                    return await current.delayedByEmpresa[delayedKey];
                  }
                  if ((current.failEntities || []).includes(entityName)) {
                    throw new Error('Synthetic query error for ' + entityName);
                  }
                  return current.data?.[entityName] || [];
                },
                createInContext: async () => ({}),
              });
              export default useContextoVisual;
            `,
            permissions: `
              import { __getDashboardTestScenario } from '@/components/lib/useContextoVisual';
              export default function usePermissions() {
                const s = __getDashboardTestScenario();
                const all = s.permissions?.all !== false;
                const allowed = new Set(s.permissions?.allowed || []);
                return {
                  user: { id: 'synthetic-user' },
                  isLoading: false,
                  isAdmin: () => all,
                  hasPermission: (mod) => all || allowed.has(mod),
                  hasPermissionKey: (key) => all || allowed.has(String(key).split('.')[0]),
                };
              }
            `,
            base44: `
              import { __getDashboardTestScenario } from '@/components/lib/useContextoVisual';
              export const isHttpBackendMode = false;
              export const isHttpProdutoEnabled = false;
              export const getHttpProdutoApi = () => null;
              export const isApiKeyMode = false;
              export const isLocalOnlyMode = false;
              export const localApiUser = null;
              export const base44 = {
                functions: {
                  invoke: async (fn, payload) => {
                    const s = __getDashboardTestScenario();
                    if (fn === 'entityGuard') {
                      const all = s.permissions?.all !== false;
                      const allowedSet = new Set(s.permissions?.allowed || []);
                      const ok = all || allowedSet.has(payload?.module);
                      return { data: { allowed: ok } };
                    }
                    if (fn === 'countEntities') {
                      if ((s.failEntities || []).includes(payload?.entityName)) {
                        throw new Error('Synthetic count failure');
                      }
                      return { data: { count: s.counts?.[payload?.entityName] ?? 0 } };
                    }
                    return { data: {} };
                  },
                },
                entities: {},
              };
            `,
            widget: `import React from 'react'; export default function WidgetStub() { return <div data-testid="widget-stub" />; }`,
            recharts: `
              import React from 'react';
              const Box = ({ children }) => <div>{children}</div>;
              export const ResponsiveContainer = Box;
              export const BarChart = Box;
              export const Bar = () => null;
              export const AreaChart = Box;
              export const Area = () => null;
              export const LineChart = Box;
              export const Line = () => null;
              export const PieChart = Box;
              export const Pie = () => null;
              export const Cell = () => null;
              export const XAxis = () => null;
              export const YAxis = () => null;
              export const CartesianGrid = () => null;
              export const Tooltip = () => null;
              export const Legend = () => null;
            `,
            toast: `export const useToast = () => ({ toast: () => {} });`,
            user: `export const useUser = () => ({ user: { id: 'synthetic-user', full_name: 'Operador Sintetico', email: 'sintetico@exemplo.local' } });`,
            emptyCss: `export default {};`,
          };

          b.onResolve({ filter: /\.css$/ }, () => ({ namespace: "dash-mock", path: "emptyCss" }));
          b.onResolve({ filter: /^recharts$/ }, () => ({ namespace: "dash-mock", path: "recharts" }));
          b.onResolve(
            { filter: /(?:^|\/)(useContextoVisual|usePermissions|UserContext|base44Client|use-toast|WidgetFechamentoPedidos|CentralAcoesRapidas|PainelOperacoes3D|DashboardFinanceiroMestre|DashboardBI|DashboardVendas|DashboardLogistico|DashboardProducao|DashboardOperacionalBI|DashboardExecutivo)(?:\.[\w]+)?$/ },
            ({ path }) => {
              const name = path.split("/").pop().split(".")[0];
              const map = {
                useContextoVisual: "context",
                usePermissions: "permissions",
                UserContext: "user",
                base44Client: "base44",
                "use-toast": "toast",
                WidgetFechamentoPedidos: "widget",
                CentralAcoesRapidas: "widget",
                PainelOperacoes3D: "widget",
                DashboardFinanceiroMestre: "widget",
                DashboardBI: "widget",
                DashboardVendas: "widget",
                DashboardLogistico: "widget",
                DashboardProducao: "widget",
                DashboardOperacionalBI: "widget",
                DashboardExecutivo: "widget",
              };
              return { namespace: "dash-mock", path: map[name] };
            },
          );
          b.onLoad({ filter: /.*/, namespace: "dash-mock" }, ({ path }) => ({
            contents: modules[path],
            loader: "jsx",
            resolveDir: process.cwd(),
          }));
        },
      },
    ],
  });

  let finish;
  const report = new Promise((resolve) => { finish = resolve; });
  const server = createServer((req, res) => {
    if (req.url === "/result") {
      let body = "";
      req.on("data", (chunk) => { body += chunk; });
      req.on("end", () => { res.end("ok"); finish(JSON.parse(body)); });
    } else if (req.url === "/bundle.js") {
      res.setHeader("Content-Type", "application/javascript");
      res.end(bundle.outputFiles[0].contents);
    } else {
      res.end('<!doctype html><div id="root"></div><script src="/bundle.js"></script>');
    }
  });

  const profile = await mkdtemp(join(tmpdir(), "erp-dashboard-browser-"));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const child = spawn(
    binary,
    ["--headless", "--disable-gpu", "--no-first-run", "--no-default-browser-check", `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}`],
    { stdio: "ignore", windowsHide: true },
  );
  child.on("error", (error) => finish({ error: error.code }));
  const timer = setTimeout(() => finish({ error: "DASHBOARD_BROWSER_TIMEOUT" }), 25000);

  try {
    const res = await report;
    assert.equal(res.error, undefined, JSON.stringify(res));

    // Grupo CPA
    assert.equal(res.grupo.bannerScope, "grupo");
    assert.match(res.grupo.bannerText, /Grupo CPA Sintetico/);
    assert.equal(res.grupo.headerScopeBadge, "grupo");
    assert.match(res.grupo.headerScopeText, /Grupo.*Grupo CPA Sintetico/);
    assert.match(res.grupo.headerPeriodRange, /^\d{4}-\d{2}-\d{2}:\d{4}-\d{2}-\d{2}$/);
    assert.equal(res.grupo.faturamentoState, "ok");
    assert.match(res.grupo.faturamentoLabel, /Valor de Pedidos/);
    assert.deepEqual(res.grupo.executiveSeparationDomains, ["valor_pedidos", "faturamento_nfe", "recebimentos"]);
    assert.match(res.grupo.executiveNfeDrillDown, /tab=fiscal.*scopeType=grupo/);
    assert.match(res.grupo.executiveRecebDrillDown, /tab=financeiro.*scopeType=grupo/);
    assert.equal(res.grupo.financialCardsCount, 5);
    assert.deepEqual(res.grupo.financialDomains, ["valor_pedidos", "faturamento_nfe", "titulos_receber", "titulos_pagar", "recebimentos"]);
    assert.equal(res.grupo.clientesState, "ok");
    assert.match(res.grupo.clientesText, /142/);
    assert.match(res.grupo.faturamentoDrillDown, /tab=vendas/);
    assert.match(res.grupo.faturamentoDrillDown, /scopeType=grupo/);
    assert.match(res.drillDownLocation, /^\/Relatorios\?.*tab=vendas.*group_id=grp-cpa/);

    // Atalhos do Dashboard no Grupo preservam período/contexto (sem empresa_id)
    assert.equal(res.atalhosGrupo.present, true);
    assert.match(res.atalhosGrupo.comercialUrl, /^\/Comercial\?/);
    assert.match(res.atalhosGrupo.comercialUrl, /origem=dashboard/);
    assert.match(res.atalhosGrupo.comercialUrl, /periodo=mes/);
    assert.match(res.atalhosGrupo.comercialUrl, /scopeType=grupo/);
    assert.match(res.atalhosGrupo.comercialUrl, /group_id=grp-cpa/);
    assert.doesNotMatch(res.atalhosGrupo.comercialUrl, /empresa_id=/);
    assert.match(res.atalhosGrupo.relatoriosUrl, /^\/Relatorios\?/);
    assert.match(res.atalhosGrupo.relatoriosUrl, /periodo=mes/);
    assert.ok(res.atalhosGrupo.keys.includes("Dashboard.atalho.comercial"));
    assert.ok(res.atalhosGrupo.keys.includes("Dashboard.atalho.relatorios"));
    assert.match(res.atalhosGrupo.comercialLocation, /^\/Comercial\?/);
    assert.match(res.atalhosGrupo.comercialLocation, /periodo=mes/);
    assert.match(res.atalhosGrupo.comercialLocation, /scopeType=grupo/);
    assert.match(res.atalhosGrupo.comercialLocation, /group_id=grp-cpa/);
    assert.doesNotMatch(res.atalhosGrupo.comercialLocation, /empresa_id=/);

    // Troca para Empresa CPA + ida a /Relatorios e volta preservando periodo=trimestre e contexto
    assert.equal(res.cpa.bannerScope, "empresa");
    assert.match(res.cpa.drillDown, /empresa_id=emp-cpa/);
    assert.match(res.cpa.drillDown, /periodo=trimestre/);
    assert.match(res.cpa.reportLocation, /^\/Relatorios\?.*periodo=trimestre.*empresa_id=emp-cpa/);
    assert.match(res.cpa.preservedDrillDownAfterReturn, /periodo=trimestre/);
    assert.match(res.cpa.preservedDrillDownAfterReturn, /empresa_id=emp-cpa/);
    assert.match(res.cpa.atalhoComercialUrl, /^\/Comercial\?/);
    assert.match(res.cpa.atalhoComercialUrl, /periodo=trimestre/);
    assert.match(res.cpa.atalhoComercialUrl, /empresa_id=emp-cpa/);
    assert.match(res.cpa.atalhoFinanceiroUrl, /^\/Financeiro\?/);
    assert.match(res.cpa.atalhoFinanceiroUrl, /periodo=trimestre/);
    assert.match(res.cpa.atalhoFinanceiroUrl, /empresa_id=emp-cpa/);
    // Cards Acesso Rápido (Recorte 16/17) — mesma query de período/contexto que a barra de atalhos
    assert.match(res.cpa.quickAccessComercialUrl, /^\/Comercial\?/);
    assert.match(res.cpa.quickAccessComercialUrl, /periodo=trimestre/);
    assert.match(res.cpa.quickAccessComercialUrl, /empresa_id=emp-cpa/);
    assert.match(res.cpa.quickAccessComercialUrl, /origem=dashboard/);
    assert.match(res.cpa.quickAccessFinanceiroUrl, /^\/Financeiro\?/);
    assert.match(res.cpa.quickAccessFinanceiroUrl, /periodo=trimestre/);
    assert.match(res.cpa.quickAccessFinanceiroUrl, /empresa_id=emp-cpa/);

    // Troca para Empresa 3Z + zero confirmado
    assert.match(res.empresa3z.bannerText, /3Z Filial/);
    assert.equal(res.empresa3z.faturamentoState, "zero_confirmado");
    assert.equal(res.empresa3z.clientesState, "zero_confirmado");
    assert.match(res.empresa3z.drillDown, /empresa_id=emp-3z/);
    assert.match(res.empresa3z.atalhoComercialUrl, /empresa_id=emp-3z/);
    assert.match(res.empresa3z.atalhoComercialUrl, /periodo=mes/);
    assert.match(res.empresa3z.atalhoCadastrosUrl, /^\/Cadastros\?/);
    assert.match(res.empresa3z.atalhoCadastrosUrl, /empresa_id=emp-3z/);
    assert.match(res.empresa3z.quickAccessComercialUrl, /^\/Comercial\?/);
    assert.match(res.empresa3z.quickAccessComercialUrl, /empresa_id=emp-3z/);
    assert.match(res.empresa3z.quickAccessComercialUrl, /periodo=mes/);
    assert.match(res.empresa3z.quickAccessComercialUrl, /origem=dashboard/);

    // Perfil restrito
    assert.equal(res.restrito.faturamentoState, "sem_acesso");
    assert.equal(res.restrito.saldoState, "sem_acesso");
    assert.equal(res.restrito.produtosState, "ok");

    // Erro de consulta != zero
    assert.equal(res.erro.faturamentoState, "erro");
    assert.equal(res.erro.clientesState, "erro");
    assert.equal(res.erro.hasErrorBanner, true);

    // Contrato agregado oficial sintético
    assert.match(res.agregado.bannerText, /Agregados oficiais/);
    assert.match(res.agregado.faturamentoText, /98\.765/);

    // Amostra limitada propaga estado 'parcial' ate o componente real
    assert.equal(res.parcial.faturamentoState, "parcial");
    assert.match(res.parcial.faturamentoText, /Parcial/);
    assert.equal(res.parcial.pedidosState, "parcial");
    assert.equal(res.parcial.contasReceberState, "ok");
    assert.equal(res.parcial.hasPartialBannerBadge, true);

    // Resumo oficial de Pedidos do Codex (meta.resumo: 201 pedidos) supera pagina de 200 e convive com Financeiro parcial
    assert.equal(res.pedidosOficialCodex.aggregateSource, "pedidos-official-plus-derived");
    assert.equal(res.pedidosOficialCodex.faturamentoState, "ok");
    assert.equal(res.pedidosOficialCodex.faturamentoSource, "official");
    assert.match(res.pedidosOficialCodex.faturamentoText, /42\.500/);
    assert.match(res.pedidosOficialCodex.pedidosText, /201/);
    assert.equal(res.pedidosOficialCodex.contasReceberState, "parcial");

    // Resumo oficial de Pedidos no GRUPO (meta.modo='somente_resumo', data:[], decomposicao por Empresa)
    assert.equal(res.grupoPedidosOficial.faturamentoState, "ok");
    assert.equal(res.grupoPedidosOficial.faturamentoSource, "official");
    assert.match(res.grupoPedidosOficial.faturamentoText, /250\.000/);
    assert.equal(res.grupoPedidosOficial.decomposicaoCount, 2);
    assert.match(res.grupoPedidosOficial.decomposicaoText, /CPA Matriz/);
    assert.match(res.grupoPedidosOficial.decomposicaoText, /3Z Filial/);
    assert.equal(res.grupoPedidosOficial.switchedTo3z, true);

    // Resposta atrasada da CPA nao contamina 3Z
    assert.match(res.respostaAtrasada.bannerText, /3Z Filial/);
    assert.match(res.respostaAtrasada.faturamentoText, /7\.777/);
    assert.doesNotMatch(res.respostaAtrasada.faturamentoText, /999\.999/);

    // Estado carregando explicito (distinto de zero, erro, parcial e sem_acesso) + tela menor 390px
    assert.equal(res.carregando.kpiState, "carregando");
    assert.match(res.carregando.kpiText, /Carregando/i);
    assert.equal(res.carregando.sepState, "carregando");
    assert.match(res.carregando.sepText, /Carregando/i);
    assert.ok(res.narrowViewport.containerWidth <= 395, "viewport estreito deve medir ~390px");
    assert.ok(res.narrowViewport.headerWidth <= 395, "DashboardHeader deve caber em 390px");
    assert.ok(res.narrowViewport.sepWidth <= 395, "Separacao Pedidos/NF-e/Recebimentos deve caber em 390px");

    // CPA -> 3Z -> CPA (A -> B -> A) com resposta tardia da primeira CPA nao sobrescreve a segunda CPA
    assert.match(res.abaAtrasada.faturamentoText, /55\.555/);
    assert.doesNotMatch(res.abaAtrasada.faturamentoText, /888\.888/);

    // Revogacao de perfil em runtime transiciona imediatamente para sem_acesso sem vazar 55.555
    assert.equal(res.revogacaoPerfil.vendasState, "sem_acesso");
    assert.match(res.revogacaoPerfil.vendasText, /Sem acesso/);
    assert.doesNotMatch(res.revogacaoPerfil.vendasText, /55\.555/);

    // Revogacao total de Dashboard oculta o painel inteiro (ProtectedSection fail-closed)
    assert.equal(res.revogacaoTotal.hasVendasKpi, false);

    // Contrato incompleto com campos nulos mostra Indisponivel, nunca R$ 0,00
    assert.equal(res.camposNulos.vendasState, "erro");
    assert.match(res.camposNulos.vendasText, /Indisponível/);
    assert.doesNotMatch(res.camposNulos.vendasText, /R\$\s*0,00/);
    assert.equal(res.camposNulos.pedidosState, "erro");
    assert.match(res.camposNulos.pedidosText, /Indisponível/);

    t.diagnostic("Mounted Dashboard browser scenarios passed: Grupo, CPA, 3Z, restrito, erro, zero_confirmado, parcial, pedidos_oficial_codex, resposta_atrasada, agregado, drill-down");
  } finally {
    clearTimeout(timer);
    if (child.pid && child.exitCode === null && child.signalCode === null) {
      const exited = new Promise((resolve) => child.once("exit", resolve));
      child.kill();
      await exited;
    }
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
});

test("Dashboard montado no Chrome com cliente oficial real (Dashboard -> dashboardPedidoResumoClient -> createHttpApiClient -> pedidos.list -> window.fetch, sem aggregateOverride)", { timeout: 30000 }, async (t) => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), "Chrome existente necessario; nenhum browser sera instalado");

  const bundle = await build({
    stdin: {
      loader: "jsx",
      resolveDir: process.cwd(),
      contents: `
        import React, { useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import { MemoryRouter } from 'react-router-dom';
        import Dashboard from './src/pages/Dashboard.jsx';
        import { __setDashboardTestScenario } from '@/components/lib/useContextoVisual';
        import {
          clearErpHttpSession,
          HTTP_CONTEXT_CHANGED,
          persistErpHttpSession,
          switchErpHttpSessionEmpresa,
        } from '@/api/erpHttpSession.js';

        const GRP_UUID = '11111111-1111-4111-8111-111111111111';
        const EMP_CPA_UUID = '22222222-2222-4222-8222-222222222222';
        const EMP_3Z_UUID = '33333333-3333-4333-8333-333333333333';
        const ACTOR_UUID = '44444444-4444-4444-8444-444444444444';
        const SYNTH_TOKEN = 'tok-synthetic-mounted-dashboard-proof';

        const origFetch = window.fetch.bind(window);
        const sentPedidoFetches = [];
        let pedidoFetchHandler = null;

        window.fetch = async (input, init = {}) => {
          const url = typeof input === 'string' ? input : (input && input.url ? input.url : String(input));
          if (url.includes('/api/v1/pedidos')) {
            const parsed = new URL(url, window.location.origin);
            const headersObj = init && init.headers ? { ...init.headers } : {};
            const entry = {
              url,
              pathname: parsed.pathname,
              limit: parsed.searchParams.get('limit'),
              offset: parsed.searchParams.get('offset'),
              incluir_resumo: parsed.searchParams.get('incluir_resumo'),
              excluir_cancelados: parsed.searchParams.get('excluir_cancelados'),
              periodo_inicio: parsed.searchParams.get('periodo_inicio'),
              periodo_fim: parsed.searchParams.get('periodo_fim'),
              hasAuth: Boolean(headersObj.Authorization),
              groupHeader: headersObj['X-Group-Id'] || null,
              empresaHeader: headersObj['X-Empresa-Id'] || null,
            };
            sentPedidoFetches.push(entry);
            if (!pedidoFetchHandler) {
              return new Response(JSON.stringify({ error: { code: 'UNCONFIGURED_HANDLER' } }), {
                status: 500,
                headers: { 'Content-Type': 'application/json' },
              });
            }
            return pedidoFetchHandler(entry, init);
          }
          return origFetch(input, init);
        };

        window.addEventListener('error', (event) => {
          origFetch('/result', { method: 'POST', body: JSON.stringify({ error: event.message }) });
        });

        class CatchBoundary extends React.Component {
          constructor(props) { super(props); this.state = { err: null }; }
          static getDerivedStateFromError(err) { return { err }; }
          componentDidCatch(err) { window.__renderError = String(err && err.stack || err); }
          render() { return this.state.err ? <pre>{String(this.state.err)}</pre> : this.props.children; }
        }

        function TestHarness() {
          const [version, setVersion] = useState(0);
          const [ctxTick, setCtxTick] = useState(0);
          const sharedClientRef = React.useRef(null);
          if (!sharedClientRef.current) {
            sharedClientRef.current = new QueryClient({
              defaultOptions: { queries: { retry: false, gcTime: 0 } },
            });
          }
          window.__remount = (scenario) => {
            __setDashboardTestScenario(scenario);
            sharedClientRef.current = new QueryClient({
              defaultOptions: { queries: { retry: false, gcTime: 0 } },
            });
            setVersion((v) => v + 1);
          };
          window.__switchInPlace = (scenario) => {
            __setDashboardTestScenario(scenario);
            setCtxTick((t) => t + 1);
          };
          return (
            <CatchBoundary>
              <QueryClientProvider client={sharedClientRef.current}>
                <MemoryRouter initialEntries={['/Dashboard']}>
                  <Dashboard key={version} data-ctx-tick={ctxTick} />
                </MemoryRouter>
              </QueryClientProvider>
            </CatchBoundary>
          );
        }

        const rootEl = document.querySelector('#root');
        createRoot(rootEl).render(<TestHarness />);

        const wait = async (predicate, label) => {
          for (let i = 0; i < 120; i++) {
            if (predicate()) return;
            await new Promise((r) => setTimeout(r, 25));
          }
          const chip = rootEl.querySelector('[data-kpi-key="vendas_periodo"]');
          const state = chip ? chip.getAttribute('data-indicator-state') : 'NO_CHIP';
          throw new Error('Timeout waiting for: ' + label + ' | state=' + state + ' | text=' + (rootEl.textContent || '').slice(0, 320));
        };

        const makeJson = (body, status = 200) => new Response(JSON.stringify(body), {
          status,
          headers: { 'Content-Type': 'application/json' },
        });

        const makeOfficialEmpresaBody = (entry, { quantidade, valorTotal, ticketMedio }) => ({
          data: quantidade > 0 ? [{ id: 'ped-synthetic-1' }] : [],
          meta: {
            total: quantidade,
            limit: 1,
            offset: 0,
            resumo: {
              estado: 'confirmado',
              fonte: 'Pedido',
              escopo: 'empresa',
              natureza: 'valor_de_pedidos',
              quantidade,
              valor_total: valorTotal,
              ticket_medio: ticketMedio,
              excluir_cancelados: true,
              periodo: {
                inicio: entry.periodo_inicio,
                fim: entry.periodo_fim,
                fim_exclusivo: true,
              },
            },
          },
        });

        const empresasList = [
          { id: EMP_CPA_UUID, group_id: GRP_UUID, nome_fantasia: 'CPA Matriz', razao_social: 'CPA Matriz' },
          { id: EMP_3Z_UUID, group_id: GRP_UUID, nome_fantasia: '3Z Filial', razao_social: '3Z Filial' },
        ];

        const baseScenario = (overrides = {}) => ({
          contexto: 'empresa',
          grupoAtual: { id: GRP_UUID, nome_do_grupo: 'Grupo CPA Sintetico' },
          empresaAtual: { id: EMP_CPA_UUID, group_id: GRP_UUID, nome_fantasia: 'CPA Matriz' },
          empresasDoGrupo: empresasList,
          permissions: { all: true },
          data: {
            Pedido: Array.from({ length: 200 }, (_, i) => ({
              id: 'ped-cpa-' + i,
              empresa_id: EMP_CPA_UUID,
              data_pedido: new Date().toISOString().slice(0, 10),
              valor_total: 100,
              status: 'Aprovado',
            })),
            ContaReceber: Array.from({ length: 200 }, (_, i) => ({
              id: 'cr-cpa-' + i,
              empresa_id: EMP_CPA_UUID,
              valor: 50,
              status: 'Pendente',
              data_vencimento: new Date().toISOString().slice(0, 10),
            })),
            ContaPagar: [],
            NotaFiscal: [],
            Cliente: [],
            Entrega: [],
            OrdemProducao: [],
            Oportunidade: [],
            Produto: [],
          },
          counts: { Pedido: 201, Cliente: 20, Produto: 15, Fornecedor: 5 },
          ...overrides,
        });

        async function run() {
          await wait(() => typeof window.__remount === 'function', 'harness ready');
          const results = {};
          const expiresAt = new Date(Date.now() + 3600_000).toISOString();

          // 1) EMPRESA CPA (201 pedidos via HTTP real -> Oficial; Financeiro continua Parcial com 200)
          persistErpHttpSession({
            accessToken: SYNTH_TOKEN,
            groupId: GRP_UUID,
            empresaId: EMP_CPA_UUID,
            actorId: ACTOR_UUID,
            profileEmpresaId: null,
            scopeType: 'empresa',
            expiresAt,
            empresas: empresasList,
          });
          pedidoFetchHandler = async (entry) => makeJson(makeOfficialEmpresaBody(entry, {
            quantidade: 201,
            valorTotal: '251250.500000',
            ticketMedio: '1250.002488',
          }));
          window.__remount(baseScenario());
          await wait(() => {
            const vendas = rootEl.querySelector('[data-kpi-key="vendas_periodo"]');
            const cr = rootEl.querySelector('[data-kpi-key="contas_receber"]');
            return vendas && vendas.getAttribute('data-indicator-state') === 'ok'
              && /251\.250,50/.test(vendas.textContent || '')
              && cr && cr.getAttribute('data-indicator-state') === 'parcial';
          }, 'empresa CPA official HTTP');
          results.empresaCpa = {
            fetchCount: sentPedidoFetches.length,
            lastFetch: sentPedidoFetches[sentPedidoFetches.length - 1],
            vendasState: rootEl.querySelector('[data-kpi-key="vendas_periodo"]').getAttribute('data-indicator-state'),
            vendasText: rootEl.querySelector('[data-kpi-key="vendas_periodo"]').textContent,
            pedidosText: rootEl.querySelector('[data-kpi-key="pedidos_periodo"]').textContent,
            financeiroState: rootEl.querySelector('[data-kpi-key="contas_receber"]').getAttribute('data-indicator-state'),
          };

          // 2) GRUPO CPA (somente_resumo: limit=0, offset=0, data:[], sem X-Empresa-Id, decomposição por Empresa)
          switchErpHttpSessionEmpresa({ empresaId: null });
          pedidoFetchHandler = async (entry) => makeJson({
            data: [],
            meta: {
              modo: 'somente_resumo',
              total: 201,
              limit: 0,
              offset: 0,
              resumo: {
                estado: 'confirmado',
                fonte: 'Pedido',
                escopo: 'grupo',
                natureza: 'valor_de_pedidos',
                consistencia: 'snapshot_unico',
                quantidade: 201,
                valor_total: '251250.500000',
                ticket_medio: '1250.002488',
                excluir_cancelados: true,
                periodo: {
                  inicio: entry.periodo_inicio,
                  fim: entry.periodo_fim,
                  fim_exclusivo: true,
                },
                empresas: [
                  { empresa_id: EMP_CPA_UUID, quantidade: 120, valor_total: '170250.500000', ticket_medio: '1418.754167' },
                  { empresa_id: EMP_3Z_UUID, quantidade: 81, valor_total: '81000.000000', ticket_medio: '1000.000000' },
                ],
              },
            },
          });
          window.__remount(baseScenario({ contexto: 'grupo', empresaAtual: null }));
          await wait(() => {
            const decomp = rootEl.querySelector('[data-block="dashboard-grupo-pedidos-decomposicao"]');
            return decomp && /CPA Matriz/.test(decomp.textContent || '') && /3Z Filial/.test(decomp.textContent || '');
          }, 'grupo somente_resumo decomposition');
          results.grupo = {
            lastFetch: sentPedidoFetches[sentPedidoFetches.length - 1],
            vendasState: rootEl.querySelector('[data-kpi-key="vendas_periodo"]').getAttribute('data-indicator-state'),
            vendasText: rootEl.querySelector('[data-kpi-key="vendas_periodo"]').textContent,
            decompText: rootEl.querySelector('[data-block="dashboard-grupo-pedidos-decomposicao"]').textContent,
          };

          // 3) EMPRESA 3Z (zero confirmado oficial)
          switchErpHttpSessionEmpresa({ empresaId: EMP_3Z_UUID });
          pedidoFetchHandler = async (entry) => makeJson(makeOfficialEmpresaBody(entry, {
            quantidade: 0,
            valorTotal: '0.000000',
            ticketMedio: '0.000000',
          }));
          window.__remount(baseScenario({
            empresaAtual: { id: EMP_3Z_UUID, group_id: GRP_UUID, nome_fantasia: '3Z Filial' },
            data: { Pedido: [], ContaReceber: [], ContaPagar: [], NotaFiscal: [], Cliente: [], Entrega: [], OrdemProducao: [], Oportunidade: [], Produto: [] },
            counts: { Pedido: 0, Cliente: 0, Produto: 0, Fornecedor: 0 },
          }));
          await wait(() => {
            const vendas = rootEl.querySelector('[data-kpi-key="vendas_periodo"]');
            return vendas && vendas.getAttribute('data-indicator-state') === 'zero_confirmado';
          }, 'empresa 3Z zero confirmado');
          results.empresa3z = {
            lastFetch: sentPedidoFetches[sentPedidoFetches.length - 1],
            vendasState: rootEl.querySelector('[data-kpi-key="vendas_periodo"]').getAttribute('data-indicator-state'),
            vendasText: rootEl.querySelector('[data-kpi-key="vendas_periodo"]').textContent,
          };

          // 4) CAMPOS NULOS NO CONTRATO (503 PEDIDO_RESUMO_UNAVAILABLE -> Indisponível, nunca R$ 0,00)
          switchErpHttpSessionEmpresa({ empresaId: EMP_CPA_UUID });
          pedidoFetchHandler = async () => makeJson({
            data: [],
            meta: {
              total: 10,
              limit: 1,
              offset: 0,
              resumo: {
                estado: 'confirmado',
                fonte: 'Pedido',
                escopo: 'empresa',
                natureza: 'valor_de_pedidos',
                quantidade: null,
                valor_total: null,
                ticket_medio: null,
              },
            },
          });
          window.__remount(baseScenario({
            data: { Pedido: [], ContaReceber: [], ContaPagar: [], NotaFiscal: [], Cliente: [], Entrega: [], OrdemProducao: [], Oportunidade: [], Produto: [] },
          }));
          await wait(() => {
            const vendas = rootEl.querySelector('[data-kpi-key="vendas_periodo"]');
            return vendas && vendas.getAttribute('data-indicator-state') === 'erro';
          }, 'campos nulos indisponivel');
          results.camposNulos = {
            vendasState: rootEl.querySelector('[data-kpi-key="vendas_periodo"]').getAttribute('data-indicator-state'),
            vendasText: rootEl.querySelector('[data-kpi-key="vendas_periodo"]').textContent,
            pedidosState: rootEl.querySelector('[data-kpi-key="pedidos_periodo"]').getAttribute('data-indicator-state'),
          };

          // 5) HTTP 403 FORBIDDEN -> Sem acesso
          pedidoFetchHandler = async () => makeJson({ error: { code: 'FORBIDDEN', message: 'Sem permissão para Pedidos' } }, 403);
          window.__remount(baseScenario());
          await wait(() => {
            const vendas = rootEl.querySelector('[data-kpi-key="vendas_periodo"]');
            return vendas && vendas.getAttribute('data-indicator-state') === 'sem_acesso';
          }, 'http 403 sem acesso');
          results.http403 = {
            vendasState: rootEl.querySelector('[data-kpi-key="vendas_periodo"]').getAttribute('data-indicator-state'),
            vendasText: rootEl.querySelector('[data-kpi-key="vendas_periodo"]').textContent,
          };

          // 6) PERFIL RESTRITO (sem permissão Comercial -> 0 fetches para /api/v1/pedidos + Sem acesso)
          const fetchesBeforeRestricted = sentPedidoFetches.length;
          window.__remount(baseScenario({
            permissions: { all: false, allowed: ['Dashboard', 'Financeiro'] },
          }));
          await wait(() => {
            const vendas = rootEl.querySelector('[data-kpi-key="vendas_periodo"]');
            return vendas && vendas.getAttribute('data-indicator-state') === 'sem_acesso';
          }, 'perfil restrito sem acesso');
          results.perfilRestrito = {
            fetchesDelta: sentPedidoFetches.length - fetchesBeforeRestricted,
            vendasState: rootEl.querySelector('[data-kpi-key="vendas_periodo"]').getAttribute('data-indicator-state'),
          };

          // 7) CPA -> 3Z -> CPA (A -> B -> A) com resposta HTTP tardia da primeira CPA
          let resolveLateCpa1 = null;
          let cpaCallIndex = 0;
          pedidoFetchHandler = (entry) => {
            if (entry.empresaHeader === EMP_CPA_UUID) {
              cpaCallIndex += 1;
              if (cpaCallIndex === 1) {
                return new Promise((resolve) => {
                  resolveLateCpa1 = () => resolve(makeJson(makeOfficialEmpresaBody(entry, {
                    quantidade: 99,
                    valorTotal: '888888.000000',
                    ticketMedio: '8978.666667',
                  })));
                });
              }
              return Promise.resolve(makeJson(makeOfficialEmpresaBody(entry, {
                quantidade: 10,
                valorTotal: '55555.000000',
                ticketMedio: '5555.500000',
              })));
            }
            return Promise.resolve(makeJson(makeOfficialEmpresaBody(entry, {
              quantidade: 7,
              valorTotal: '7777.000000',
              ticketMedio: '1111.000000',
            })));
          };
          window.__remount(baseScenario());
          await wait(() => typeof resolveLateCpa1 === 'function', 'CPA #1 HTTP request in flight');

          // Troca in-place CPA -> 3Z (dispara HTTP_CONTEXT_CHANGED e aborta CPA #1)
          switchErpHttpSessionEmpresa({ empresaId: EMP_3Z_UUID });
          window.__switchInPlace(baseScenario({
            empresaAtual: { id: EMP_3Z_UUID, group_id: GRP_UUID, nome_fantasia: '3Z Filial' },
          }));
          await wait(() => {
            const vendas = rootEl.querySelector('[data-kpi-key="vendas_periodo"]');
            return vendas && /7\.777/.test(vendas.textContent || '');
          }, '3Z official loaded during A->B->A');

          // Troca in-place 3Z -> CPA #2 (dispara HTTP_CONTEXT_CHANGED)
          switchErpHttpSessionEmpresa({ empresaId: EMP_CPA_UUID });
          window.__switchInPlace(baseScenario());
          await wait(() => {
            const vendas = rootEl.querySelector('[data-kpi-key="vendas_periodo"]');
            return vendas && /55\.555/.test(vendas.textContent || '');
          }, 'CPA #2 official loaded');

          // Agora libera resposta tardia de CPA #1 (888.888,00) -> rejeitada com 409 CONTEXT_CHANGED
          resolveLateCpa1();
          await new Promise((r) => setTimeout(r, 150));
          results.abaTardia = {
            vendasText: rootEl.querySelector('[data-kpi-key="vendas_periodo"]').textContent,
            vendasState: rootEl.querySelector('[data-kpi-key="vendas_periodo"]').getAttribute('data-indicator-state'),
          };

          // 8) REVOGAÇÃO DA SESSÃO HTTP EM RUNTIME (clearErpHttpSession + HTTP_CONTEXT_CHANGED)
          clearErpHttpSession();
          window.dispatchEvent(new Event(HTTP_CONTEXT_CHANGED));
          await wait(() => {
            const vendas = rootEl.querySelector('[data-kpi-key="vendas_periodo"]');
            return vendas && vendas.getAttribute('data-indicator-state') === 'erro';
          }, 'revogacao sessao HTTP em runtime');
          results.revogacaoSessao = {
            vendasState: rootEl.querySelector('[data-kpi-key="vendas_periodo"]').getAttribute('data-indicator-state'),
            vendasText: rootEl.querySelector('[data-kpi-key="vendas_periodo"]').textContent,
          };

          // 9) 201 ELEGÍVEIS COM PÁGINA DE 200 SEM SESSÃO OFICIAL -> PARCIAL (nunca ok)
          window.__remount(baseScenario());
          await wait(() => {
            const vendas = rootEl.querySelector('[data-kpi-key="vendas_periodo"]');
            return vendas && vendas.getAttribute('data-indicator-state') === 'parcial';
          }, '201 elegiveis com pagina de 200 sem resumo oficial -> parcial');
          results.parcial201 = {
            vendasState: rootEl.querySelector('[data-kpi-key="vendas_periodo"]').getAttribute('data-indicator-state'),
            vendasText: rootEl.querySelector('[data-kpi-key="vendas_periodo"]').textContent,
          };

          await origFetch('/result', { method: 'POST', body: JSON.stringify(results) });
        }
        run().catch((err) => origFetch('/result', { method: 'POST', body: JSON.stringify({ error: String(err && err.stack || err) }) }));
      `,
    },
    bundle: true,
    write: false,
    format: "iife",
    jsx: "automatic",
    alias: { "@": join(process.cwd(), "src") },
    define: { "process.env.NODE_ENV": '"test"' },
    plugins: [
      {
        name: "dashboard-real-http-mocks",
        setup(b) {
          const modules = {
            context: `
              let current = {
                contexto: 'empresa',
                grupoAtual: null,
                empresaAtual: null,
                empresasDoGrupo: [],
                permissions: { all: true },
                data: {},
                counts: {},
              };
              const listeners = new Set();
              export function __setDashboardTestScenario(next) {
                current = next;
                listeners.forEach((fn) => fn());
              }
              export function __getDashboardTestScenario() { return current; }
              import React from 'react';
              export function useContextoVisual() {
                const [, setTick] = React.useState(0);
                React.useEffect(() => {
                  const fn = () => setTick((t) => t + 1);
                  listeners.add(fn);
                  return () => listeners.delete(fn);
                }, []);
                const s = current;
                return {
                  contexto: s.contexto,
                  grupoAtual: s.grupoAtual,
                  empresaAtual: s.empresaAtual,
                  empresasDoGrupo: s.empresasDoGrupo || [],
                  estaNoGrupo: s.contexto === 'grupo',
                  trocarParaEmpresa: () => {},
                  getFiltroContexto: (campo = 'empresa_id') => {
                    if (s.contexto === 'grupo' && s.grupoAtual?.id) return { group_id: s.grupoAtual.id };
                    if (s.empresaAtual?.id) return { group_id: s.grupoAtual?.id, [campo]: s.empresaAtual.id };
                    return {};
                  },
                  filterInContext: async (entityName) => s.data?.[entityName] || [],
                  createInContext: async () => ({}),
                };
              }
              export default useContextoVisual;
            `,
            permissions: `
              import { __getDashboardTestScenario } from '@/components/lib/useContextoVisual';
              export function usePermissions() {
                const s = __getDashboardTestScenario();
                const all = s.permissions?.all !== false;
                const allowed = new Set(s.permissions?.allowed || []);
                return {
                  user: { id: 'synthetic-user' },
                  isLoading: false,
                  isAdmin: () => all,
                  hasPermission: (mod) => all || allowed.has(mod),
                  hasPermissionKey: (key) => all || allowed.has(String(key).split('.')[0]),
                };
              }
              export default usePermissions;
            `,
            base44: `
              import { __getDashboardTestScenario } from '@/components/lib/useContextoVisual';
              export const isHttpBackendMode = false;
              export const isHttpProdutoEnabled = false;
              export const getHttpProdutoApi = () => null;
              export const isApiKeyMode = false;
              export const isLocalOnlyMode = false;
              export const localApiUser = null;
              export const base44 = {
                functions: {
                  async invoke(fn, payload) {
                    const s = __getDashboardTestScenario();
                    if (fn === 'entityGuard') {
                      const all = s.permissions?.all !== false;
                      const allowedSet = new Set(s.permissions?.allowed || []);
                      const ok = all || allowedSet.has(payload?.module);
                      return { data: { allowed: ok } };
                    }
                    if (fn === 'entityListSorted') {
                      const rows = s.data?.[payload?.entityName] || [];
                      return { data: rows };
                    }
                    if (fn === 'countEntities') {
                      return { data: { count: s.counts?.[payload?.entityName] ?? 0 } };
                    }
                    return { data: {} };
                  },
                },
                entities: {},
              };
            `,
            widget: `import React from 'react'; export default function WidgetStub() { return <div data-testid="widget-stub" />; }`,
            recharts: `
              import React from 'react';
              const Box = ({ children }) => <div>{children}</div>;
              export const ResponsiveContainer = Box;
              export const BarChart = Box;
              export const Bar = () => null;
              export const AreaChart = Box;
              export const Area = () => null;
              export const LineChart = Box;
              export const Line = () => null;
              export const PieChart = Box;
              export const Pie = () => null;
              export const Cell = () => null;
              export const XAxis = () => null;
              export const YAxis = () => null;
              export const CartesianGrid = () => null;
              export const Tooltip = () => null;
              export const Legend = () => null;
            `,
            toast: `export const useToast = () => ({ toast: () => {} });`,
            user: `export const useUser = () => ({ user: { id: 'synthetic-user', full_name: 'Operador Sintetico', email: 'sintetico@exemplo.local' } });`,
            emptyCss: `export default {};`,
          };

          b.onResolve({ filter: /\.css$/ }, () => ({ namespace: "dash-real", path: "emptyCss" }));
          b.onResolve({ filter: /^recharts$/ }, () => ({ namespace: "dash-real", path: "recharts" }));
          b.onResolve(
            { filter: /(?:^|\/)(useContextoVisual|usePermissions|UserContext|base44Client|use-toast|WidgetFechamentoPedidos|CentralAcoesRapidas|PainelOperacoes3D|DashboardFinanceiroMestre|DashboardBI|DashboardVendas|DashboardLogistico|DashboardProducao|DashboardOperacionalBI|DashboardExecutivo)(?:\.[\w]+)?$/ },
            ({ path }) => {
              const name = path.split("/").pop().split(".")[0];
              const map = {
                useContextoVisual: "context",
                usePermissions: "permissions",
                UserContext: "user",
                base44Client: "base44",
                "use-toast": "toast",
                WidgetFechamentoPedidos: "widget",
                CentralAcoesRapidas: "widget",
                PainelOperacoes3D: "widget",
                DashboardFinanceiroMestre: "widget",
                DashboardBI: "widget",
                DashboardVendas: "widget",
                DashboardLogistico: "widget",
                DashboardProducao: "widget",
                DashboardOperacionalBI: "widget",
                DashboardExecutivo: "widget",
              };
              return { namespace: "dash-real", path: map[name] };
            },
          );
          b.onLoad({ filter: /.*/, namespace: "dash-real" }, ({ path }) => ({
            contents: modules[path],
            loader: "jsx",
            resolveDir: process.cwd(),
          }));
        },
      },
    ],
  });

  let finish;
  const done = new Promise((resolve) => { finish = resolve; });
  const js = bundle.outputFiles[0].text;
  const server = createServer((req, res) => {
    if (req.method === "POST" && req.url === "/result") {
      const chunks = [];
      req.on("data", (c) => chunks.push(c));
      req.on("end", () => {
        res.end("ok");
        finish(JSON.parse(Buffer.concat(chunks).toString()));
      });
      return;
    }
    if (req.url === "/app.js") {
      res.writeHead(200, { "content-type": "application/javascript" });
      res.end(js);
      return;
    }
    res.writeHead(200, { "content-type": "text/html" });
    res.end('<!doctype html><html><body><div id="root"></div><script src="/app.js"></script></body></html>');
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const profile = await mkdtemp(join(tmpdir(), "erp-dashboard-real-http-"));
  const child = spawn(
    binary,
    ["--headless=new", "--no-sandbox", "--disable-gpu", `--user-data-dir=${profile}`, `http://127.0.0.1:${port}/`],
    { stdio: ["ignore", "pipe", "pipe"] },
  );
  const timer = setTimeout(() => finish({ error: "Chrome timeout (real HTTP Dashboard test)" }), 25000);

  try {
    const res = await done;
    assert.equal(res.error, undefined, `Erro no browser real HTTP: ${res.error}`);

    // 1) Empresa CPA enviou fetch real para /api/v1/pedidos com Bearer + X-Group-Id + X-Empresa-Id
    assert.ok(res.empresaCpa.fetchCount >= 1, "Deve ter enviado chamada HTTP real");
    assert.equal(res.empresaCpa.lastFetch.hasAuth, true);
    assert.equal(res.empresaCpa.lastFetch.groupHeader, "11111111-1111-4111-8111-111111111111");
    assert.equal(res.empresaCpa.lastFetch.empresaHeader, "22222222-2222-4222-8222-222222222222");
    assert.equal(res.empresaCpa.lastFetch.limit, "1");
    assert.equal(res.empresaCpa.lastFetch.incluir_resumo, "true");
    assert.equal(res.empresaCpa.vendasState, "ok");
    assert.match(res.empresaCpa.vendasText, /251\.250,50/);
    assert.match(res.empresaCpa.pedidosText, /201/);
    assert.equal(res.empresaCpa.financeiroState, "parcial");

    // 2) Grupo enviou somente_resumo (limit=0, offset=0, sem X-Empresa-Id) e renderizou decomposição
    assert.equal(res.grupo.lastFetch.limit, "0");
    assert.equal(res.grupo.lastFetch.offset, "0");
    assert.equal(res.grupo.lastFetch.empresaHeader, null);
    assert.equal(res.grupo.vendasState, "ok");
    assert.match(res.grupo.vendasText, /251\.250,50/);
    assert.match(res.grupo.decompText, /CPA Matriz/);
    assert.match(res.grupo.decompText, /3Z Filial/);

    // 3) 3Z zero confirmado
    assert.equal(res.empresa3z.lastFetch.empresaHeader, "33333333-3333-4333-8333-333333333333");
    assert.equal(res.empresa3z.vendasState, "zero_confirmado");
    assert.match(res.empresa3z.vendasText, /0,00/);

    // 4) Campos nulos -> 503 -> Indisponível (nunca R$ 0,00)
    assert.equal(res.camposNulos.vendasState, "erro");
    assert.match(res.camposNulos.vendasText, /Indisponível/);
    assert.doesNotMatch(res.camposNulos.vendasText, /R\$\s*0,00/);
    assert.equal(res.camposNulos.pedidosState, "erro");

    // 5) HTTP 403 -> Sem acesso
    assert.equal(res.http403.vendasState, "sem_acesso");
    assert.match(res.http403.vendasText, /Sem acesso/);

    // 6) Perfil restrito -> 0 fetches HTTP + Sem acesso
    assert.equal(res.perfilRestrito.fetchesDelta, 0);
    assert.equal(res.perfilRestrito.vendasState, "sem_acesso");

    // 7) CPA -> 3Z -> CPA (A->B->A) com resposta tardia rejeitada
    assert.match(res.abaTardia.vendasText, /55\.555/);
    assert.doesNotMatch(res.abaTardia.vendasText, /888\.888/);

    // 8) Revogação da sessão HTTP em runtime purga valor anterior imediatamente
    assert.equal(res.revogacaoSessao.vendasState, "erro");
    assert.match(res.revogacaoSessao.vendasText, /Indisponível/);
    assert.doesNotMatch(res.revogacaoSessao.vendasText, /55\.555/);

    // 9) 201 elegíveis com página de 200 sem sessão oficial -> Parcial
    assert.equal(res.parcial201.vendasState, "parcial");
    assert.match(res.parcial201.vendasText, /Parcial/);

    t.diagnostic("Real HTTP mounted Dashboard test passed: Empresa 201, Grupo somente_resumo, 3Z zero, nulos 503, 403, restrito, A->B->A, revogacao sessao, 201/200 parcial");
  } finally {
    clearTimeout(timer);
    if (child.pid && child.exitCode === null && child.signalCode === null) {
      const exited = new Promise((resolve) => child.once("exit", resolve));
      child.kill();
      await exited;
    }
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
});

test("Dashboard montado no Chrome: troca de empresa exibe estado de carregamento claro sem mensagem enganosa de selecionar contexto", { timeout: 20000 }, async (t) => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), "Chrome existente necessario");

  const bundle = await build({
    stdin: {
      loader: "jsx",
      resolveDir: process.cwd(),
      contents: `
        import React, { useState } from "react";
        import { createRoot } from "react-dom/client";
        import DashboardMultiempresaBanner from "./src/components/dashboard/DashboardMultiempresaBanner.jsx";

        function Harness() {
          const [mode, setMode] = useState("loading_empty");
          window.__setMode = setMode;
          if (mode === "loading_empty") {
            return <DashboardMultiempresaBanner hasContextoAtivo={false} isLoadingContexto={true} />;
          }
          if (mode === "switching_active") {
            return (
              <DashboardMultiempresaBanner
                hasContextoAtivo={true}
                isLoadingContexto={true}
                estaNoGrupo={false}
                grupoAtual={{ id: "grp-cpa", nome_do_grupo: "Grupo CPA" }}
                empresaAtual={{ id: "emp-cpa", group_id: "grp-cpa", nome_fantasia: "CPA Matriz" }}
                empresasDoGrupo={[
                  { id: "emp-cpa", group_id: "grp-cpa", nome_fantasia: "CPA Matriz" },
                  { id: "emp-3z", group_id: "grp-cpa", nome_fantasia: "3Z Filial" },
                ]}
                alternarContexto={() => {}}
              />
            );
          }
          return <DashboardMultiempresaBanner hasContextoAtivo={false} isLoadingContexto={false} />;
        }

        createRoot(document.getElementById("root")).render(<Harness />);
        const wait = async (fn) => {
          for (let i = 0; i < 60; i++) {
            const v = fn();
            if (v) return v;
            await new Promise((r) => setTimeout(r, 20));
          }
          throw new Error("timeout");
        };

        (async () => {
          const loadingBanner = await wait(() => document.querySelector('[data-context-state="carregando"]'));
          const loadingText = loadingBanner.textContent || "";
          window.__setMode("switching_active");
          const switchingBadge = await wait(() => document.querySelector('[data-context-switching="true"]'));
          const switchingText = switchingBadge.textContent || "";
          window.__setMode("no_context");
          const noCtxBanner = await wait(() => document.querySelector('[data-context-state="sem-contexto"]'));
          const noCtxText = noCtxBanner.textContent || "";
          await fetch("/result", {
            method: "POST",
            body: JSON.stringify({ loadingText, switchingText, noCtxText }),
          });
        })().catch((e) => fetch("/result", { method: "POST", body: JSON.stringify({ error: String(e) }) }));
      `,
    },
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    define: { "import.meta.env": "{}" },
    alias: { "@": join(process.cwd(), "src") },
    plugins: [{
      name: "dash-banner-mock",
      setup(b) {
        b.onResolve({ filter: /^@\/components\/lib\/usePermissions$/ }, () => ({ path: "perms", namespace: "dbm" }));
        b.onLoad({ filter: /.*/, namespace: "dbm" }, () => ({
          contents: "export default () => ({ hasPermission: () => true, hasPermissionKey: () => true, isLoading: false, isAdmin: () => true });",
        }));
      },
    }],
  });

  let finish;
  const done = new Promise((resolve) => { finish = resolve; });
  const server = createServer((req, res) => {
    if (req.url === "/result") {
      let body = "";
      req.on("data", (c) => { body += c; });
      req.on("end", () => { res.end("ok"); finish(JSON.parse(body)); });
    } else if (req.url === "/bundle.js") {
      res.setHeader("Content-Type", "application/javascript");
      res.end(bundle.outputFiles[0].contents);
    } else {
      res.setHeader("Content-Type", "text/html");
      res.end('<!doctype html><html><body><div id="root"></div><script src="/bundle.js"></script></body></html>');
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const profile = await mkdtemp(join(tmpdir(), "erp-dash-ctx-load-"));
  const child = spawn(binary, ["--headless=new", "--no-sandbox", "--disable-gpu", `--user-data-dir=${profile}`, `http://127.0.0.1:${port}/`], { stdio: "ignore" });
  const timer = setTimeout(() => finish({ error: "timeout" }), 15000);
  try {
    const res = await done;
    assert.equal(res.error, undefined);
    assert.match(res.loadingText, /Carregando contexto da empresa/);
    assert.doesNotMatch(res.loadingText, /selecione um Grupo ou Empresa/i);
    assert.match(res.switchingText, /Atualizando contexto/);
    assert.match(res.noCtxText, /selecione um Grupo ou Empresa/i);

    // Wiring em Dashboard.jsx: troca que limpa o contexto visual ainda deve marcar carregamento
    // quando a sessão HTTP tem groupId (não exige hasContextoAtivo para o banner de loading).
    const dashSource = readFileSync(new URL("../src/pages/Dashboard.jsx", import.meta.url), "utf8");
    assert.match(
      dashSource,
      /isLoadingContexto=\{Boolean\(\s*loadingContexto\s*\|\|\s*\(erpHttpSession\?\.token && erpHttpSession\?\.groupId && !hasAlignedHttpSession\)\s*\)\}/,
    );
    assert.doesNotMatch(
      dashSource,
      /!hasAlignedHttpSession && hasContextoAtivo/,
    );
    t.diagnostic("Mounted Chrome Dashboard context-loading banner passed");
  } finally {
    clearTimeout(timer);
    if (child.pid && child.exitCode === null) child.kill();
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
});
