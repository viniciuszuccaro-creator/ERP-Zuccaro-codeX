import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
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

test("Chrome real: CadastroEntitySelect (ID fora da pagina, homonimo, indisponivel, resposta atrasada) e Comercial 360 (timeline 7 etapas, detalhe, RBAC, filtros e posicao)", { timeout: 30000 }, async (t) => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), "Chrome existente necessario");

  const bundle = await build({
    stdin: {
      loader: "jsx",
      resolveDir: process.cwd(),
      contents: `
        import React, { useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import CadastroEntitySelect from './src/components/cadastros/CadastroEntitySelect.jsx';
        import CentralVendas360Shell from './src/components/comercial/CentralVendas360Shell.jsx';
        import { __setTestState, __getTestState } from '@/components/lib/useContextoVisual';

        window.addEventListener('error', (event) => {
          fetch('/result', { method: 'POST', body: JSON.stringify({ error: event.message }) });
        });

        function Harness() {
          const [mode, setMode] = useState('select');
          const [tick, setTick] = useState(0);
          const [selectProps, setSelectProps] = useState({ valueId: '', valueLabel: '' });
          const [navCalls, setNavCalls] = useState([]);
          const clientRef = React.useRef(null);
          if (!clientRef.current) {
            clientRef.current = new QueryClient({
              defaultOptions: { queries: { retry: false, gcTime: 0 } },
            });
          }

          window.__mountSelect = (ctx, props, freshClient = true) => {
            __setTestState(ctx);
            if (freshClient) {
              clientRef.current = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
            }
            setSelectProps(props);
            setMode('select');
            setTick((n) => n + 1);
          };

          window.__mountComercial = (ctx) => {
            __setTestState(ctx);
            clientRef.current = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
            setNavCalls([]);
            setMode('comercial');
            setTick((n) => n + 1);
          };

          window.__getNavCalls = () => navCalls;

          const ctx = __getTestState();
          const hasPermission = (mod) => ctx.permissions?.all !== false || (ctx.permissions?.allowed || []).includes(mod);

          return (
            <QueryClientProvider client={clientRef.current}>
              {mode === 'select' ? (
                <div data-testid="select-host">
                  <CadastroEntitySelect
                    key={tick}
                    entityName="Cargo"
                    valueId={selectProps.valueId}
                    valueLabel={selectProps.valueLabel}
                    codeField="codigo"
                    labelField="nome"
                    placeholder="Selecione um cargo..."
                    onSelect={() => {}}
                  />
                </div>
              ) : (
                <div data-testid="comercial-host" style={{ width: 1280, height: 820 }}>
                  <CentralVendas360Shell
                    key={tick}
                    groupId={ctx.grupoAtual?.id || 'grp-cpa'}
                    empresaId={ctx.empresaAtual?.id || 'emp-cpa'}
                    actorId="synthetic-user"
                    actorEmail="sintetico@exemplo.local"
                    hasPermission={hasPermission}
                    filterInContext={async () => []}
                    empresas={ctx.empresasDoGrupo || []}
                    empresaAtual={ctx.empresaAtual}
                    onNavigate={(url) => setNavCalls((prev) => [...prev, url])}
                  />
                </div>
              )}
            </QueryClientProvider>
          );
        }

        const rootEl = document.querySelector('#root');
        createRoot(rootEl).render(<Harness />);

        const wait = async (predicate, label) => {
          for (let i = 0; i < 100; i++) {
            if (predicate()) return;
            await new Promise((r) => setTimeout(r, 25));
          }
          throw new Error('Timeout waiting for: ' + label + ' | text=' + (rootEl.textContent || '').slice(0, 400));
        };

        async function run() {
          await wait(() => typeof window.__mountSelect === 'function', 'harness ready');
          const results = {};

          // 1) CadastroEntitySelect: ID fora da pagina resolvido por referencia oficial sem colisao com homonimo na pagina
          window.__mountSelect({
            contexto: 'empresa',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA' },
            empresaAtual: { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
            empresasDoGrupo: [
              { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
              { id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' },
            ],
            pageData: {
              Cargo: [
                { id: 'cargo-001', codigo: 'C-001', nome: 'Analista Fiscal' },
                { id: 'cargo-002', codigo: 'C-002', nome: 'Operador Logistico' },
              ],
            },
            remoteById: {
              'emp-cpa:Cargo:cargo-205': { id: 'cargo-205', codigo: 'C-205', nome: 'Analista Fiscal' },
            },
          }, { valueId: 'cargo-205', valueLabel: 'Analista Fiscal' });

          await wait(() => {
            const trigger = rootEl.querySelector('[data-cadastro-select-resolved="remote_id"]');
            return trigger && (trigger.textContent || '').includes('C-205');
          }, 'remote_id resolved');

          const trigger1 = rootEl.querySelector('[data-cadastro-select-entity="Cargo"]');
          // Abre o seletor via teclado, fecha com Escape e reabre confirmando preservação do ID/código oficial (sem sequestro por C-001)
          trigger1.focus();
          trigger1.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
          await wait(() => Boolean(document.querySelector('[role="listbox"]')), 'select listbox open');
          const listboxItemsText = document.querySelector('[role="listbox"]')?.textContent || '';
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          await wait(() => !document.querySelector('[role="listbox"]'), 'select listbox closed');
          trigger1.focus();
          trigger1.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
          await wait(() => Boolean(document.querySelector('[role="listbox"]')), 'select listbox reopened');
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          await wait(() => !document.querySelector('[role="listbox"]'), 'select listbox closed again');

          results.selectRemoteId = {
            state: trigger1?.getAttribute('data-cadastro-select-state'),
            resolved: trigger1?.getAttribute('data-cadastro-select-resolved'),
            text: trigger1?.textContent || '',
            reopenedPreservesRemote: listboxItemsText.includes('C-205 — Analista Fiscal'),
          };

          // 1b) CadastroEntitySelect: lista vazia (busca vazia) abre e mostra aviso orientativo sem erro
          window.__mountSelect({
            contexto: 'empresa',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA' },
            empresaAtual: { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
            empresasDoGrupo: [{ id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' }],
            pageData: { Cargo: [] },
            remoteById: {},
          }, { valueId: '', valueLabel: '' });
          await wait(() => rootEl.querySelector('[data-cadastro-select-entity="Cargo"]')?.getAttribute('data-cadastro-select-state') === 'vazio', 'empty select state');
          const emptyTrigger = rootEl.querySelector('[data-cadastro-select-entity="Cargo"]');
          emptyTrigger.focus();
          emptyTrigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
          await wait(() => Boolean(document.querySelector('[role="listbox"]')), 'empty listbox open');
          const emptyListboxText = document.querySelector('[role="listbox"]')?.textContent || '';
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          await wait(() => !document.querySelector('[role="listbox"]'), 'empty listbox closed');
          results.selectEmpty = {
            state: emptyTrigger?.getAttribute('data-cadastro-select-state'),
            emptyHintShown: emptyListboxText.includes('Cadastre em Cadastros Gerais (Cargo)'),
          };

          // 2) CadastroEntitySelect: referencia indisponivel (ID inexistente / bloqueado no escopo)
          window.__mountSelect({
            contexto: 'empresa',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA' },
            empresaAtual: { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
            empresasDoGrupo: [{ id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' }],
            pageData: {
              Cargo: [{ id: 'cargo-001', codigo: 'C-001', nome: 'Analista Fiscal' }],
            },
            remoteById: {},
          }, { valueId: 'cargo-999', valueLabel: 'Cargo Antigo' });

          await wait(() => {
            const trigger = rootEl.querySelector('[data-cadastro-select-state="referencia_indisponivel"]');
            const hint = rootEl.querySelector('[data-cadastro-select-hint="referencia_indisponivel"]');
            return Boolean(trigger && hint);
          }, 'referencia indisponivel');

          results.selectUnavailable = {
            state: rootEl.querySelector('[data-cadastro-select-entity="Cargo"]')?.getAttribute('data-cadastro-select-state'),
            text: rootEl.querySelector('[data-cadastro-select-entity="Cargo"]')?.textContent || '',
            hint: rootEl.querySelector('[data-cadastro-select-hint="referencia_indisponivel"]')?.textContent || '',
          };

          // 3) CadastroEntitySelect: resposta atrasada na troca CPA -> 3Z nao vaza registro da CPA
          let resolveLateCargo;
          const lateCargoPromise = new Promise((resolve) => { resolveLateCargo = resolve; });
          window.__mountSelect({
            contexto: 'empresa',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA' },
            empresaAtual: { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
            empresasDoGrupo: [
              { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
              { id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' },
            ],
            pageData: { Cargo: [] },
            remoteById: { 'emp-cpa:Cargo:cargo-300': lateCargoPromise },
          }, { valueId: 'cargo-300', valueLabel: '' }, true);

          await new Promise((r) => setTimeout(r, 30));

          window.__mountSelect({
            contexto: 'empresa',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA' },
            empresaAtual: { id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' },
            empresasDoGrupo: [
              { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
              { id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' },
            ],
            pageData: { Cargo: [{ id: 'cargo-3z', codigo: '3Z-10', nome: 'Gerente 3Z' }] },
            remoteById: {},
          }, { valueId: 'cargo-3z', valueLabel: '' }, false);

          await wait(() => {
            const trigger = rootEl.querySelector('[data-cadastro-select-entity="Cargo"]');
            return trigger && (trigger.textContent || '').includes('3Z-10');
          }, '3Z cargo carregado');

          resolveLateCargo({ id: 'cargo-300', codigo: 'CPA-300', nome: 'Vazamento CPA' });
          await new Promise((r) => setTimeout(r, 120));

          results.selectLateResponse = {
            text: rootEl.querySelector('[data-cadastro-select-entity="Cargo"]')?.textContent || '',
          };

          // 3b) CadastroEntitySelect: revogacao de sessao (HTTP_CONTEXT_CHANGED + sessao nula) bloqueia fail-closed e limpa cache
          window.__mountSelect({
            contexto: 'empresa',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA' },
            empresaAtual: { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
            empresasDoGrupo: [{ id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' }],
            sessionRevoked: false,
            pageData: { Cargo: [{ id: 'cargo-001', codigo: 'C-001', nome: 'Analista Fiscal' }] },
            remoteById: {},
          }, { valueId: 'cargo-001', valueLabel: '' }, true);

          await wait(() => {
            const trigger = rootEl.querySelector('[data-cadastro-select-entity="Cargo"]');
            return trigger && (trigger.textContent || '').includes('C-001');
          }, 'cargo ativo antes da revogacao');

          __setTestState({ sessionRevoked: true, pageData: { Cargo: [] }, remoteById: {} });
          window.dispatchEvent(new Event('erp-http-context-changed'));

          await wait(() => {
            const trigger = rootEl.querySelector('[data-cadastro-select-state="sessao_revogada"]');
            const hint = rootEl.querySelector('[data-cadastro-select-hint="sessao_revogada"]');
            return Boolean(trigger && hint);
          }, 'sessao revogada no seletor');

          results.selectRevoked = {
            state: rootEl.querySelector('[data-cadastro-select-entity="Cargo"]')?.getAttribute('data-cadastro-select-state'),
            hint: rootEl.querySelector('[data-cadastro-select-hint="sessao_revogada"]')?.textContent || '',
          };
          __setTestState({ sessionRevoked: false });

          // 4) Comercial 360 real (CentralVendas360Shell + PedidoCanonicoPanel + PedidoTimelineFluxo):
          const pedidosSinteticos = Array.from({ length: 18 }, (_, i) => ({
            id: i === 0 ? 'ped-2026-501' : i === 1 ? 'ped-2026-502' : 'ped-2026-' + (502 + i),
            numero: i === 0 ? 'PED-2026-501' : i === 1 ? 'PED-2026-502' : 'PED-2026-' + (502 + i),
            numero_pedido: i === 0 ? 'PED-2026-501' : i === 1 ? 'PED-2026-502' : 'PED-2026-' + (502 + i),
            orcamento_id: i === 0 ? 'orc-99' : null,
            empresa_id: i % 2 === 0 ? 'emp-cpa' : 'emp-3z',
            status: i === 1 ? 'PRONTO_ENTREGA' : 'EM_PRODUCAO',
            vendedor_nome: i === 0 ? 'Carla Producao' : i === 1 ? 'Bruno Revenda' : 'Equipe Comercial',
            cliente_nome: i === 0 ? 'Construtora Horizonte Sintetica' : i === 1 ? 'Deposito Revenda Sintetico' : 'Cliente Sintetico ' + (i + 1),
            cliente_empresa_id: 'ce-1',
            condicao_pagamento_id: i === 0 ? null : 'cp-1',
            cliente_local_id: i === 0 ? null : 'loc-1',
            endereco_entrega: '',
            total: 12500 + i * 500,
            valor_total: 12500 + i * 500,
            tipo_operacao: 'ENTREGA',
            created_at: new Date().toISOString(),
            itens: i === 1
              ? [{ id: 'it-rev', descricao: 'Cimento CP-II 50kg', quantidade: 10, requer_producao: false, valor_total: 13000 }]
              : [{ id: 'it-1', descricao: 'Viga I 6m Corte e Dobra', quantidade: 2, peso_kg: 120, requer_producao: true, valor_total: 12500 }],
          }));

          window.__mountComercial({
            contexto: 'empresa',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA' },
            empresaAtual: { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
            empresasDoGrupo: [
              { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
              { id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' },
            ],
            permissions: { all: true },
            pedidos: pedidosSinteticos,
          });

          // Mudar situacao para PRODUCAO (pedidos)
          await wait(() => Boolean(rootEl.querySelector('[data-action="central360-situacao-PRODUCAO"]')), 'situacao pedidos');
          rootEl.querySelector('[data-action="central360-situacao-PRODUCAO"]').click();

          // Aguardar linha do pedido renderizar e clicar nela
          await wait(() => (rootEl.textContent || '').includes('PED-2026-501'), 'pedido 501 listado');
          const rows = Array.from(rootEl.querySelectorAll('tbody tr'));
          const targetRow = rows.find((tr) => (tr.textContent || '').includes('PED-2026-501'));
          targetRow.click();

          await wait(() => Boolean(rootEl.querySelector('[data-block="central360-timeline-fluxo"]')), 'timeline 7 etapas visivel');

          // Testar filtro de busca, responsavel e periodo
          const searchInput = rootEl.querySelector('[data-block="central360-pesquisa-universal"] input');
          const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          nativeSetter.call(searchInput, 'PED-2026-501');
          searchInput.dispatchEvent(new Event('input', { bubbles: true }));

          const responsavelInput = rootEl.querySelector('[data-action="central360-filtro-responsavel"]');
          nativeSetter.call(responsavelInput, 'Carla');
          responsavelInput.dispatchEvent(new Event('input', { bubbles: true }));

          const periodSelect = rootEl.querySelector('[data-action="central360-filtro-periodo"]');
          const selectSetter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set;
          selectSetter.call(periodSelect, 'mes');
          periodSelect.dispatchEvent(new Event('change', { bubbles: true }));

          // Abrir detalhe do pedido real e verificar timeline dentro do dialogo + preservacao de filtro ao fechar
          const openDetailBtn = rootEl.querySelector('[data-action="central360-abrir-detalhe-pedido"]');
          openDetailBtn.click();
          await wait(() => Boolean(document.querySelector('[role="dialog"] [data-block="central360-timeline-fluxo"]')), 'detalhe pedido com timeline');

          const dialogTimeline = document.querySelector('[role="dialog"] [data-block="central360-timeline-fluxo"]');
          const dialogProximaAcao = document.querySelector('[role="dialog"] [data-block="central360-proxima-acao"]');
          const dialogStages = Array.from(document.querySelectorAll('[role="dialog"] [data-timeline-stage]'));
          const finBtn = document.querySelector('[role="dialog"] [data-timeline-stage="financeiro"]');
          finBtn.click();
          await wait(() => window.__getNavCalls().length > 0, 'navegacao etapa financeiro');

          // Fechar detalhe (Escape) e conferir preservacao dos filtros de busca, responsavel e periodo
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          await wait(() => !document.querySelector('[role="dialog"]'), 'dialogo detalhe fechado');

          results.comercialEmpresa = {
            stageCount: dialogStages.length,
            allAllowed: dialogStages.every((s) => s.getAttribute('data-timeline-allowed') === 'true'),
            fluxoTipo: dialogTimeline?.getAttribute('data-fluxo-tipo'),
            estadoOperacional: dialogProximaAcao?.getAttribute('data-estado-operacional'),
            proximaAcaoText: dialogProximaAcao?.textContent || '',
            hasPendencias: Boolean(rootEl.querySelector('[data-block="central360-pendencias"]')),
            pendenciasText: rootEl.querySelector('[data-block="central360-pendencias"]')?.textContent || '',
            pendenciasEtapa: rootEl.querySelector('[data-pendencia-etapa]')?.getAttribute('data-pendencia-etapa') || null,
            pendenciasResponsavel: rootEl.querySelector('[data-pendencia-responsavel]')?.getAttribute('data-pendencia-responsavel') || null,
            hasEmpresaFilter: Boolean(rootEl.querySelector('[data-action="central360-filtro-empresa"]')),
            navCalls: window.__getNavCalls(),
            preservedSearch: rootEl.querySelector('[data-block="central360-pesquisa-universal"] input')?.value,
            preservedResponsavel: rootEl.querySelector('[data-action="central360-filtro-responsavel"]')?.value,
            preservedPeriodo: rootEl.querySelector('[data-action="central360-filtro-periodo"]')?.value,
          };

          // 4b) Cenário Revenda (PED-2026-502, sem OP): limpar filtros, filtrar responsavel Bruno, conferir fluxo Revenda direto para Expedição
          nativeSetter.call(searchInput, '');
          searchInput.dispatchEvent(new Event('input', { bubbles: true }));
          nativeSetter.call(responsavelInput, 'Bruno');
          responsavelInput.dispatchEvent(new Event('input', { bubbles: true }));
          await wait(() => Boolean(Array.from(rootEl.querySelectorAll('tbody tr')).find((tr) => (tr.textContent || '').includes('PED-2026-502'))), 'pedido revenda 502 listado');
          Array.from(rootEl.querySelectorAll('tbody tr')).find((tr) => (tr.textContent || '').includes('PED-2026-502')).click();
          await wait(() => rootEl.querySelector('[data-block="central360-timeline-fluxo"]')?.getAttribute('data-fluxo-tipo') === 'revenda', 'timeline revenda 502');

          results.comercialRevenda = {
            fluxoTipo: rootEl.querySelector('[data-block="central360-timeline-fluxo"]')?.getAttribute('data-fluxo-tipo'),
            producaoStatus: rootEl.querySelector('[data-timeline-stage="producao"]')?.getAttribute('data-timeline-status'),
            expedicaoStatus: rootEl.querySelector('[data-timeline-stage="expedicao"]')?.getAttribute('data-timeline-status'),
            proximaAcaoTarget: rootEl.querySelector('[data-action="central360-proxima-acao-btn"]')?.getAttribute('data-target-stage'),
          };

          // 5) Comercial 360 em Grupo CPA + perfil restrito (somente Comercial) bloqueia Fiscal/Financeiro/Estoque
          window.__mountComercial({
            contexto: 'grupo',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA' },
            empresaAtual: { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
            empresasDoGrupo: [
              { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
              { id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' },
            ],
            permissions: { all: false, allowed: ['Comercial'] },
            pedidos: pedidosSinteticos.slice(0, 3),
          });

          await wait(
            () => Boolean(rootEl.querySelector('[data-action="central360-situacao-ORCAMENTOS_ABERTOS"][aria-selected="true"]')),
            'shell restrito montado',
          );
          rootEl.querySelector('[data-action="central360-situacao-PRODUCAO"]').click();
          await wait(
            () => Boolean(Array.from(rootEl.querySelectorAll('tbody tr')).find((tr) => (tr.textContent || '').includes('PED-2026-501'))),
            'pedido 501 restrito',
          );
          Array.from(rootEl.querySelectorAll('tbody tr')).find((tr) => (tr.textContent || '').includes('PED-2026-501')).click();
          await wait(() => Boolean(rootEl.querySelector('[data-block="central360-timeline-fluxo"]')), 'timeline restrito');

          results.comercialRestritoGrupo = {
            pedidoAllowed: rootEl.querySelector('[data-timeline-stage="pedido"]')?.getAttribute('data-timeline-allowed'),
            faturamentoAllowed: rootEl.querySelector('[data-timeline-stage="faturamento"]')?.getAttribute('data-timeline-allowed'),
            financeiroAllowed: rootEl.querySelector('[data-timeline-stage="financeiro"]')?.getAttribute('data-timeline-allowed'),
            estoqueAllowed: rootEl.querySelector('[data-timeline-stage="estoque"]')?.getAttribute('data-timeline-allowed'),
            empresaResponsavelText: rootEl.querySelector('[data-block="central360-empresa-responsavel"]')?.textContent || '',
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
        name: "cadastros-comercial-mounted-mocks",
        setup(b) {
          const modules = {
            context: `
              let current = {
                contexto: 'empresa',
                grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA' },
                empresaAtual: { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
                empresasDoGrupo: [],
                permissions: { all: true },
                pageData: {},
                remoteById: {},
                pedidos: [],
              };
              export const __setTestState = (next) => { current = { ...current, ...next }; };
              export const __getTestState = () => current;
              export const useContextoVisual = () => ({
                contexto: current.contexto,
                grupoAtual: current.grupoAtual,
                empresaAtual: current.empresaAtual,
                empresasDoGrupo: current.empresasDoGrupo || [],
                estaNoGrupo: current.contexto === 'grupo',
                alternarContexto: () => {},
                selecionarEmpresa: () => {},
                filterInContext: async (entityName) => current.pageData?.[entityName] || [],
                getInContext: async (entityName, id) => {
                  const key = (current.empresaAtual?.id || 'grupo') + ':' + entityName + ':' + id;
                  const entry = current.remoteById?.[key];
                  if (entry && typeof entry.then === 'function') return await entry;
                  return entry || null;
                },
              });
              export default useContextoVisual;
            `,
            permissions: `
              import { __getTestState } from '@/components/lib/useContextoVisual';
              export default function usePermissions() {
                const s = __getTestState();
                const all = s.permissions?.all !== false;
                const allowed = new Set(s.permissions?.allowed || []);
                return {
                  user: { id: 'synthetic-user' },
                  isLoading: false,
                  isAdmin: () => all,
                  hasPermission: (mod) => all || allowed.has(mod),
                };
              }
            `,
            user: `export const useUser = () => ({ user: { id: 'synthetic-user', full_name: 'Operador Sintetico' } });`,
            windowManager: `export const useWindow = () => ({ openWindow: () => {}, closeWindow: () => {} }); export const useWindowManager = useWindow;`,
            httpSession: `
              import { __getTestState } from '@/components/lib/useContextoVisual';
              export const HTTP_CONTEXT_CHANGED = 'erp-http-context-changed';
              export const readErpHttpSession = () => {
                const s = __getTestState();
                if (s.sessionRevoked) return null;
                return {
                  token: 'synthetic-token',
                  groupId: s.grupoAtual?.id || 'grp-cpa',
                  empresaId: s.empresaAtual?.id || 'emp-cpa',
                  actorId: 'synthetic-user',
                  user: { id: 'synthetic-user' },
                };
              };
            `,
            httpApi: `
              import { __getTestState } from '@/components/lib/useContextoVisual';
              export const central360SessionKey = () => 'synthetic-session';
              export const resolveErpAuthSessionToken = () => 'synthetic-token';
              export const canLoadCentralCliente360 = () => true;
              export const isHttpApiError = () => false;
              export const readHttpErrorBodyCode = () => null;
              export const fornecedorReadApi = { list: async () => ({ data: [], meta: { total: 0 } }) };
              export const clienteConferenciaApi = { list: async () => ({ data: [], meta: { total: 0 } }) };
              export const httpApiClient = { get: async () => ({}), post: async () => ({}) };
              export const createHttpApiClient = () => ({
                pedidos: {
                  list: async ({ search } = {}) => {
                    const rows = __getTestState().pedidos || [];
                    const filtered = search
                      ? rows.filter((r) => String(r.numero_pedido || '').toLowerCase().includes(search.toLowerCase()) || String(r.cliente_nome || '').toLowerCase().includes(search.toLowerCase()))
                      : rows;
                    return { data: filtered, meta: { total: filtered.length, limit: 25, offset: 0 } };
                  },
                  get: async (id) => (__getTestState().pedidos || []).find((r) => r.id === id) || null,
                  history: async () => [],
                },
                orcamentos: {
                  list: async () => ({ data: [], meta: { total: 0, limit: 25, offset: 0 } }),
                  get: async () => null,
                },
                comercialMasters: {
                  list: async () => ({ clientesEmpresa: [], produtos: [], locais: [], condicoesPagamento: [], tabelasPreco: [] }),
                },
              });
            `,
            noopPanel: `import React from 'react'; export default function NoopPanel() { return null; }`,
            emptyCss: `export default {};`,
          };
          b.onResolve({ filter: /\.css$/ }, () => ({ namespace: "cc-mock", path: "emptyCss" }));
          b.onResolve(
            { filter: /(?:^|\/)(useContextoVisual|usePermissions|UserContext|WindowManager|httpApiClient|erpHttpSession|CentralCliente360Panel|OrcamentosTab|ClienteConferenciaLegado|PedidoTitulosHttp|SeletorEnderecoEntregaPedido)(?:\.[\w]+)?$/ },
            ({ path }) => {
              const name = path.split("/").pop().split(".")[0];
              const map = {
                useContextoVisual: "context",
                usePermissions: "permissions",
                UserContext: "user",
                WindowManager: "windowManager",
                httpApiClient: "httpApi",
                erpHttpSession: "httpSession",
                CentralCliente360Panel: "noopPanel",
                OrcamentosTab: "noopPanel",
                ClienteConferenciaLegado: "noopPanel",
                PedidoTitulosHttp: "noopPanel",
                SeletorEnderecoEntregaPedido: "noopPanel",
              };
              return { namespace: "cc-mock", path: map[name] };
            },
          );
          b.onLoad({ filter: /.*/, namespace: "cc-mock" }, ({ path }) => ({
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

  const profile = await mkdtemp(join(tmpdir(), "erp-cc-browser-"));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const child = spawn(
    binary,
    ["--headless", "--disable-gpu", "--no-first-run", "--no-default-browser-check", `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}`],
    { stdio: "ignore", windowsHide: true },
  );
  child.on("error", (error) => finish({ error: error.code }));
  const timer = setTimeout(() => finish({ error: "CADASTROS_COMERCIAL_BROWSER_TIMEOUT" }), 25000);

  try {
    const res = await report;
    assert.equal(res.error, undefined, JSON.stringify(res));

    // 1) ID fora da pagina resolvido por getInContext oficial (sem sequestro por homonimo C-001) + teclado abrir/fechar/reabrir + busca/lista vazia
    assert.equal(res.selectRemoteId.state, "ok");
    assert.equal(res.selectRemoteId.resolved, "remote_id");
    assert.equal(res.selectRemoteId.reopenedPreservesRemote, true);
    assert.match(res.selectRemoteId.text, /C-205 — Analista Fiscal/);
    assert.doesNotMatch(res.selectRemoteId.text, /C-001/);
    assert.equal(res.selectEmpty.state, "vazio");
    assert.equal(res.selectEmpty.emptyHintShown, true);

    // 2) Referencia indisponivel mostra estado claro e preserva ID
    assert.equal(res.selectUnavailable.state, "referencia_indisponivel");
    assert.match(res.selectUnavailable.text, /Referência indisponível.*cargo-999/);
    assert.match(res.selectUnavailable.hint, /Referência oficial indisponível.*cargo-999/);

    // 3) Resposta atrasada da CPA nao vaza na empresa 3Z
    assert.match(res.selectLateResponse.text, /3Z-10 — Gerente 3Z/);
    assert.doesNotMatch(res.selectLateResponse.text, /CPA-300/);

    // 3b) Revogacao de sessao bloqueia fail-closed e purga opcoes cacheadas
    assert.equal(res.selectRevoked.state, "sessao_revogada");
    assert.match(res.selectRevoked.hint, /Sessão revogada ou expirada/);

    // 4) Comercial 360 Empresa: 7 etapas oficiais no detalhe, fluxo producao + pendencia parametrizacao, responsavel/periodo preservados ao voltar
    assert.equal(res.comercialEmpresa.stageCount, 7);
    assert.equal(res.comercialEmpresa.allAllowed, true);
    assert.equal(res.comercialEmpresa.fluxoTipo, "producao");
    assert.equal(res.comercialEmpresa.estadoOperacional, "pendencia_parametrizacao");
    assert.match(res.comercialEmpresa.proximaAcaoText, /Condição de pagamento pendente/);
    assert.equal(res.comercialEmpresa.hasPendencias, true);
    assert.ok(res.comercialEmpresa.pendenciasEtapa, 'pendencia deve expor etapa');
    assert.equal(res.comercialEmpresa.pendenciasResponsavel, 'Carla Producao');
    assert.match(res.comercialEmpresa.pendenciasText, /Carla Producao/);
    assert.equal(res.comercialEmpresa.hasEmpresaFilter, true);
    assert.match(res.comercialEmpresa.navCalls[0], /^\/Financeiro\?.*pedido_id=ped-2026-501.*empresa_id=emp-cpa/);
    assert.equal(res.comercialEmpresa.preservedSearch, "PED-2026-501");
    assert.equal(res.comercialEmpresa.preservedResponsavel, "Carla");
    assert.equal(res.comercialEmpresa.preservedPeriodo, "mes");

    // 4b) Cenário Revenda (sem Produção): Produção marcada nao_aplicavel e próxima ação vai direto para Expedição
    assert.equal(res.comercialRevenda.fluxoTipo, "revenda");
    assert.equal(res.comercialRevenda.producaoStatus, "nao_aplicavel");
    assert.equal(res.comercialRevenda.expedicaoStatus, "atual");
    assert.equal(res.comercialRevenda.proximaAcaoTarget, "expedicao");

    // 5) Comercial 360 Grupo + perfil restrito: Comercial liberado, Fiscal/Financeiro/Estoque bloqueados + badge Empresa responsavel
    assert.equal(res.comercialRestritoGrupo.pedidoAllowed, "true");
    assert.equal(res.comercialRestritoGrupo.faturamentoAllowed, "false");
    assert.equal(res.comercialRestritoGrupo.financeiroAllowed, "false");
    assert.equal(res.comercialRestritoGrupo.estoqueAllowed, "false");
    assert.match(res.comercialRestritoGrupo.empresaResponsavelText, /CPA Matriz/);

    t.diagnostic("Mounted Chrome CadastroEntitySelect + Comercial 360 scenarios passed");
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
