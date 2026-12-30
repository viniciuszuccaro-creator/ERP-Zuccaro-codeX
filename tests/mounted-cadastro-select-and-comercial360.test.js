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
          // Abre o seletor via teclado, testa busca sem resultado + limpar busca, fecha com Escape e reabre confirmando preservação do ID/código oficial (sem sequestro por C-001)
          trigger1.focus();
          trigger1.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
          await wait(() => Boolean(document.querySelector('[role="listbox"]')), 'select listbox open');
          const listboxItemsText = document.querySelector('[role="listbox"]')?.textContent || '';
          const searchBox = document.querySelector('[data-cadastro-select-search="Cargo"]');
          const inputSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          inputSetter.call(searchBox, 'inexistente-xyz');
          searchBox.dispatchEvent(new Event('input', { bubbles: true }));
          await wait(() => Boolean(document.querySelector('[data-cadastro-select-empty-search="true"]')), 'busca sem resultado');
          const triggerTextWhileFiltered = trigger1?.textContent || '';
          const emptySearchText = document.querySelector('[data-cadastro-select-empty-search="true"]')?.textContent || '';
          document.querySelector('[data-action="cadastro-select-clear-search"]').click();
          await wait(() => !document.querySelector('[data-cadastro-select-empty-search="true"]'), 'limpar busca');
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
            triggerTextWhileFiltered,
            reopenedPreservesRemote: listboxItemsText.includes('C-205 — Analista Fiscal'),
            emptySearchText,
          };

          // 1c) CadastroEntitySelect: erro de consulta exibe alerta + botao tentar novamente e recupera apos retry
          window.__mountSelect({
            contexto: 'empresa',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA' },
            empresaAtual: { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
            empresasDoGrupo: [{ id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' }],
            failEntity: 'Cargo',
            pageData: { Cargo: [{ id: 'cargo-001', codigo: 'C-001', nome: 'Analista Fiscal' }] },
            remoteById: {},
          }, { valueId: '', valueLabel: '' }, true);
          await wait(() => Boolean(rootEl.querySelector('[data-cadastro-select-hint="erro"]')), 'select error hint');
          const errorStateBefore = rootEl.querySelector('[data-cadastro-select-entity="Cargo"]')?.getAttribute('data-cadastro-select-state');
          __setTestState({ failEntity: null });
          rootEl.querySelector('[data-action="cadastro-select-retry"]').click();
          await wait(() => rootEl.querySelector('[data-cadastro-select-entity="Cargo"]')?.getAttribute('data-cadastro-select-state') === 'ok', 'select recovered after retry');
          results.selectErrorRetry = {
            errorStateBefore,
            recoveredState: rootEl.querySelector('[data-cadastro-select-entity="Cargo"]')?.getAttribute('data-cadastro-select-state'),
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

          // Mudar para Produção pelo teclado e confirmar foco, seleção e painel associado.
          const seletorAbaInicial = '[data-action="central360-situacao-ORCAMENTOS_ABERTOS"]';
          await wait(() => Boolean(rootEl.querySelector(seletorAbaInicial)), 'aba inicial');
          const abaAberto = rootEl.querySelector(seletorAbaInicial);
          abaAberto.focus();
          abaAberto.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
          await wait(() => {
            const aba = rootEl.querySelector('[data-action="central360-situacao-PRODUCAO"]');
            const painel = rootEl.querySelector('[role="tabpanel"]');
            return document.activeElement === aba && aba?.getAttribute('aria-selected') === 'true'
              && painel?.getAttribute('aria-labelledby') === aba.id && aba.tabIndex === 0 && abaAberto.tabIndex === -1;
          }, 'Produção selecionada e focada pelo teclado');

          const painelToggle = rootEl.querySelector('[data-action="central360-toggle-cliente360"]');
          const painelId = painelToggle.getAttribute('aria-controls');
          if (painelToggle.getAttribute('aria-expanded') !== 'true' || !document.getElementById(painelId)) {
            throw new Error('Painel Cliente 360 expandido sem associação acessível');
          }
          painelToggle.click();
          await wait(() => painelToggle.getAttribute('aria-expanded') === 'false'
            && !document.getElementById(painelId), 'painel recolhido');
          painelToggle.click();
          await wait(() => painelToggle.getAttribute('aria-expanded') === 'true'
            && Boolean(document.getElementById(painelId)), 'painel expandido novamente');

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
            hasEtapaFilter: Boolean(rootEl.querySelector('[data-action="central360-filtro-etapa"]')),
          };

          // 5b) Grupo CPA com FINALIZADO sem NF-e: bloqueia NF-e no Grupo e oferece botao rapido "Ativar Empresa responsavel"
          window.__switchedEmpresaIds = [];
          window.__mountComercial({
            contexto: 'grupo',
            grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA' },
            empresaAtual: { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
            empresasDoGrupo: [
              { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
              { id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' },
            ],
            permissions: { all: true },
            pedidos: [{
              id: 'ped-2026-505',
              numero: 'PED-2026-505',
              status: 'FINALIZADO',
              tipo_operacao: 'ENTREGA',
              condicao_pagamento_id: 'cond-1',
              cliente_local_id: 'loc-1',
              empresa_id: 'emp-cpa',
              vendedor_nome: 'Diana Fiscal',
              total: 4200,
              itens: [{ id: 'it-5', descricao: 'Barra Chata 1/2', quantidade: 10, unidade_sigla: 'UN', requer_producao: false, total: 4200 }],
            }],
          });
          await wait(
            () => Boolean(rootEl.querySelector('[data-action="central360-situacao-ORCAMENTOS_ABERTOS"][aria-selected="true"]'))
              && Boolean(rootEl.querySelector('[data-action="central360-filtro-empresa"] option[value=""]')),
            'filtro etapa grupo',
          );
          const etapaSel = rootEl.querySelector('[data-action="central360-filtro-etapa"]');
          selectSetter.call(etapaSel, 'FINALIZADOS');
          etapaSel.dispatchEvent(new Event('change', { bubbles: true }));
          await wait(() => Boolean(Array.from(rootEl.querySelectorAll('tbody tr')).find((tr) => (tr.textContent || '').includes('PED-2026-505'))), 'pedido 505 finalizado');
          Array.from(rootEl.querySelectorAll('tbody tr')).find((tr) => (tr.textContent || '').includes('PED-2026-505')).click();
          await wait(() => Boolean(rootEl.querySelector('[data-action="central360-ativar-empresa-responsavel"]')), 'botao ativar empresa responsavel');
          rootEl.querySelector('[data-action="central360-ativar-empresa-responsavel"]').click();

          results.comercialGrupoNfeSwitch = {
            faturamentoAllowed: rootEl.querySelector('[data-timeline-stage="faturamento"]')?.getAttribute('data-timeline-allowed'),
            switchedEmpresaIds: window.__switchedEmpresaIds,
            hasGrupoAllOption: Boolean(rootEl.querySelector('[data-action="central360-filtro-empresa"] option[value=""]')),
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
                selecionarEmpresa: (empId) => {
                  if (Array.isArray(window.__switchedEmpresaIds)) window.__switchedEmpresaIds.push(empId);
                },
                filterInContext: async (entityName) => {
                  if (current.failEntity && current.failEntity === entityName) {
                    throw new Error('Synthetic error for ' + entityName);
                  }
                  return current.pageData?.[entityName] || [];
                },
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
              export const subscribeErpHttpContext = (listener) => {
                window.addEventListener(HTTP_CONTEXT_CHANGED, listener);
                return () => window.removeEventListener(HTTP_CONTEXT_CHANGED, listener);
              };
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

    // 1) ID fora da pagina resolvido por getInContext oficial (sem sequestro por homonimo C-001) + busca sem resultado + limpar busca + teclado abrir/fechar/reabrir + lista vazia
    assert.equal(res.selectRemoteId.state, "ok");
    assert.equal(res.selectRemoteId.resolved, "remote_id");
    assert.equal(res.selectRemoteId.reopenedPreservesRemote, true);
    assert.match(res.selectRemoteId.text, /C-205 — Analista Fiscal/);
    assert.match(res.selectRemoteId.triggerTextWhileFiltered, /C-205 — Analista Fiscal/);
    assert.doesNotMatch(res.selectRemoteId.text, /C-001/);
    assert.match(res.selectRemoteId.emptySearchText, /Nenhum resultado para "inexistente-xyz"/);
    assert.equal(res.selectErrorRetry.errorStateBefore, "erro");
    assert.equal(res.selectErrorRetry.recoveredState, "ok");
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

    // 4) Comercial 360 Empresa: 8 etapas oficiais no detalhe (incluindo Aprovacao), fluxo producao + pendencia parametrizacao, responsavel/periodo preservados ao voltar
    assert.equal(res.comercialEmpresa.stageCount, 8);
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

    // 5) Comercial 360 Grupo + perfil restrito: Comercial liberado, Fiscal/Financeiro/Estoque bloqueados + badge Empresa responsavel + filtro etapa
    assert.equal(res.comercialRestritoGrupo.pedidoAllowed, "true");
    assert.equal(res.comercialRestritoGrupo.faturamentoAllowed, "false");
    assert.equal(res.comercialRestritoGrupo.financeiroAllowed, "false");
    assert.equal(res.comercialRestritoGrupo.estoqueAllowed, "false");
    assert.match(res.comercialRestritoGrupo.empresaResponsavelText, /CPA Matriz/);
    assert.equal(res.comercialRestritoGrupo.hasEtapaFilter, true);

    // 5b) Grupo CPA + FINALIZADO sem NF-e: NF-e bloqueada no Grupo, filtro Empresa tem opcao Grupo e botao ativa Empresa responsavel
    assert.equal(res.comercialGrupoNfeSwitch.faturamentoAllowed, "false");
    assert.equal(res.comercialGrupoNfeSwitch.hasGrupoAllOption, true);
    assert.deepEqual(res.comercialGrupoNfeSwitch.switchedEmpresaIds, ["emp-cpa"]);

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

test("Mounted Chrome: PedidoTimelineFluxo exibe estados oficiais financeiros (sem NF, parcela planejada, titulo aberto, baixa parcial, estorno, quitacao e indisponivel)", { timeout: 30000 }, async (t) => {
  const binary = resolveChromeBinary();
  if (!binary) {
    t.skip("Chromium/Chrome headless nao disponivel neste runner");
    return;
  }

  const entry = `
    import React from "react";
    import { createRoot } from "react-dom/client";
    import PedidoTimelineFluxo from "@/components/comercial/PedidoTimelineFluxo";
    import { buildCentralPendencias } from "@/components/comercial/centralVendas360Flow";

    const tick = (ms = 30) => new Promise((r) => setTimeout(r, ms));
    const root = createRoot(document.getElementById("root"));

    async function renderCase({ document, scopeType = "empresa", empresaId = "emp-cpa", hasPermission = () => true, financeiroSnapshot = null }) {
      const navCalls = [];
      const pendencias = buildCentralPendencias({
        selectedDocument: document,
        kind: "pedido",
        groupId: "grp-cpa",
        empresaId,
        scopeType,
        hasPermission,
        financeiroSnapshot,
      });
      const parada = pendencias.find((p) => p.id === "etapa_parada") || null;

      root.render(
        <div>
          <PedidoTimelineFluxo
            document={document}
            kind="pedido"
            groupId="grp-cpa"
            empresaId={empresaId}
            scopeType={scopeType}
            empresaResponsavelNome="CPA Matriz (Sintetico)"
            hasPermission={hasPermission}
            financeiroSnapshot={financeiroSnapshot}
            onNavigate={(href) => navCalls.push(href)}
          />
          {parada && (
            <div data-testid="pendencia-parada">
              {parada.label} | {parada.motivo} | {parada.actionLabel}
            </div>
          )}
        </div>
      );
      await tick(30);

      const timeline = window.document.querySelector('[data-block="central360-timeline-fluxo"]');
      const fatBtn = window.document.querySelector('[data-timeline-stage="faturamento"]');
      const finBtn = window.document.querySelector('[data-timeline-stage="financeiro"]');
      const expBtn = window.document.querySelector('[data-timeline-stage="expedicao"]');
      const proxBox = window.document.querySelector('[data-block="central360-proxima-acao"]');
      const proxBtn = window.document.querySelector('[data-action="central360-proxima-acao-btn"]');
      const parcialBadge = window.document.querySelector('[data-state="entrega_parcial"]');
      const pendNode = window.document.querySelector('[data-testid="pendencia-parada"]');
      if (proxBtn) {
        proxBtn.click();
        await tick(10);
      }
      return {
        estadoOperacional: timeline?.getAttribute("data-estado-operacional") || null,
        financeiroEstado: timeline?.getAttribute("data-financeiro-estado") || null,
        faturamentoStatus: fatBtn?.getAttribute("data-timeline-status") || null,
        faturamentoAllowed: fatBtn?.getAttribute("data-timeline-allowed") || null,
        expedicaoStatus: expBtn?.getAttribute("data-timeline-status") || null,
        expedicaoText: expBtn?.textContent || "",
        financeiroStatus: finBtn?.getAttribute("data-timeline-status") || null,
        financeiroStageEstado: finBtn?.getAttribute("data-financeiro-estado") || null,
        financeiroAllowed: finBtn?.getAttribute("data-timeline-allowed") || null,
        financeiroHref: finBtn?.getAttribute("data-timeline-href") || null,
        financeiroText: finBtn?.textContent || "",
        proximaAcaoText: proxBox?.textContent || "",
        proximaAcaoTarget: proxBtn?.getAttribute("data-target-stage") || null,
        entregaParcialBadge: Boolean(parcialBadge),
        pendenciaText: pendNode?.textContent || "",
        navCalls,
      };
    }

    const basePedido = {
      id: "ped-fin-mounted-1",
      numero: "PED-2026-880",
      status: "FINALIZADO",
      tipo_operacao: "ENTREGA",
      condicao_pagamento_id: "cp-1",
      cliente_local_id: "loc-1",
      empresa_id: "emp-cpa",
      vendedor_nome: "Diana Financeiro",
      itens: [{ id: "it-1", requer_producao: false, descricao: "Vergalhao CA-50" }],
    };

    (async () => {
      const results = {};

      // 1) Finalizado sem NF-e (Empresa)
      results.semNfe = await renderCase({ document: basePedido });

      // 2) Finalizado com NF-e e parcela planejada SEM titulo nem recebimento (residuo 7a108961)
      results.parcelaPlanejada = await renderCase({
        document: {
          ...basePedido,
          nota_fiscal_id: "nfe-880",
          numero_nfe: "000880",
          parcelas: [{ numero_parcela: 1, valor: 100 }],
        },
      });

      // 3) Titulo oficial em aberto (Financeiro autorizado e perfil restrito)
      const docTituloAberto = {
        ...basePedido,
        nota_fiscal_id: "nfe-880",
        numero_nfe: "000880",
        titulos: [{ id: "cr-syn-101", pedido_id: basePedido.id, parcela: 1, valor: "100.00", valor_recebido: "0.00", saldo: "100.00" }],
      };
      results.tituloAberto = await renderCase({ document: docTituloAberto });
      results.tituloAbertoSemPerm = await renderCase({
        document: docTituloAberto,
        hasPermission: (mod) => mod === "Comercial",
      });

      // 4) Baixa parcial com ID oficial de titulo e recebimento
      results.baixaParcial = await renderCase({
        document: {
          ...basePedido,
          nota_fiscal_id: "nfe-880",
          numero_nfe: "000880",
          titulos: [{
            id: "cr-syn-101",
            pedido_id: basePedido.id,
            parcela: 1,
            valor: "100.00",
            valor_recebido: "40.00",
            saldo: "60.00",
            recebimentos: [{ id: "rec-syn-201", evento: "ev-201", valor: "40.00" }],
          }],
        },
      });

      // 5) Estorno oficial
      results.estorno = await renderCase({
        document: {
          ...basePedido,
          nota_fiscal_id: "nfe-880",
          numero_nfe: "000880",
          titulos: [{
            id: "cr-syn-101",
            pedido_id: basePedido.id,
            parcela: 1,
            valor: "100.00",
            valor_recebido: "0.00",
            saldo: "100.00",
            estornado: true,
            recebimentos: [{ id: "rec-syn-201", valor: "40.00", status: "ESTORNADO" }],
          }],
        },
      });

      // 6) Quitacao integral confirmada
      results.quitado = await renderCase({
        document: {
          ...basePedido,
          nota_fiscal_id: "nfe-880",
          numero_nfe: "000880",
          titulos: [{
            id: "cr-syn-101",
            pedido_id: basePedido.id,
            parcela: 1,
            valor: "100.00",
            valor_recebido: "100.00",
            saldo: "0.00",
            recebimentos: [{ id: "rec-syn-201", valor: "40.00" }, { id: "rec-syn-202", valor: "60.00" }],
          }],
        },
      });

      // 7) Ausencia de dados (NF-e sem titulos/parcelas) + conta_receber_id isolado + erro snapshot
      results.ausenciaDados = await renderCase({
        document: { ...basePedido, nota_fiscal_id: "nfe-880", numero_nfe: "000880" },
      });
      results.apenasContaId = await renderCase({
        document: { ...basePedido, nota_fiscal_id: "nfe-880", numero_nfe: "000880", conta_receber_id: "cr-isolado-99" },
      });
      results.erroSnapshot = await renderCase({
        document: { ...basePedido, nota_fiscal_id: "nfe-880", numero_nfe: "000880", parcelas: [{ numero_parcela: 1, valor: 100 }] },
        financeiroSnapshot: { status: "error", titulos: null, errorMessage: "Consulta de titulos indisponivel (503)" },
      });

      // 8) Entrega parcial oficial (3Z) — Expedição parcial + CTA Continuar Entrega Parcial
      results.entregaParcial3z = await renderCase({
        document: {
          id: "ped-parcial-3z-mounted",
          numero: "PED-3Z-PARCIAL",
          status: "PRONTO_ENTREGA",
          tipo_operacao: "ENTREGA",
          condicao_pagamento_id: "cp-1",
          cliente_local_id: "loc-1",
          empresa_id: "emp-3z",
          itens: [{ id: "it-1", requer_producao: false, descricao: "Chapa 3Z" }],
          entrega_parcial: {
            ativada: true,
            quantidade_pedida: 10,
            quantidade_entregue: 4,
          },
        },
        empresaId: "emp-3z",
      });

      await fetch("/result", { method: "POST", body: JSON.stringify(results) });
    })().catch((err) => {
      fetch("/result", { method: "POST", body: JSON.stringify({ error: String(err?.stack || err) }) });
    });
  `;

  const bundle = await build({
    stdin: { contents: entry, loader: "jsx", resolveDir: process.cwd() },
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    define: { "import.meta.env": "{}" },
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

  const profile = await mkdtemp(join(tmpdir(), "erp-fin-timeline-"));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const child = spawn(
    binary,
    ["--headless", "--disable-gpu", "--no-first-run", "--no-default-browser-check", `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}`],
    { stdio: "ignore", windowsHide: true },
  );
  child.on("error", (error) => finish({ error: error.code }));
  const timer = setTimeout(() => finish({ error: "FIN_TIMELINE_TIMEOUT" }), 20000);

  try {
    const res = await report;
    assert.equal(res.error, undefined, JSON.stringify(res));

    // 1) Finalizado sem NF-e
    assert.equal(res.semNfe.faturamentoStatus, "atual");
    assert.equal(res.semNfe.financeiroStatus, "pendente");
    assert.equal(res.semNfe.financeiroStageEstado, "faturamento_pendente");
    assert.equal(res.semNfe.proximaAcaoTarget, "faturamento");
    assert.match(res.semNfe.navCalls[0], /^\/Fiscal\?.*pedido_id=ped-fin-mounted-1/);

    // 2) Parcela planejada (JAMAIS concluido!)
    assert.equal(res.parcelaPlanejada.estadoOperacional, "em_andamento");
    assert.equal(res.parcelaPlanejada.financeiroStatus, "atual");
    assert.equal(res.parcelaPlanejada.financeiroStageEstado, "parcela_planejada");
    assert.match(res.parcelaPlanejada.financeiroText, /Parcela planejada/);
    assert.match(res.parcelaPlanejada.pendenciaText, /sem título oficial emitido nem recebimento real/i);
    assert.equal(res.parcelaPlanejada.proximaAcaoTarget, "financeiro");
    assert.match(res.parcelaPlanejada.navCalls[0], /^\/Financeiro\?.*pedido_id=ped-fin-mounted-1.*aba=contas_receber/);

    // 3) Titulo aberto + bloqueio para perfil sem permissao
    assert.equal(res.tituloAberto.estadoOperacional, "em_andamento");
    assert.equal(res.tituloAberto.financeiroStatus, "atual");
    assert.equal(res.tituloAberto.financeiroStageEstado, "titulo_aberto");
    assert.match(res.tituloAberto.financeiroText, /Título aberto/);
    assert.match(res.tituloAberto.financeiroHref, /conta_receber_id=cr-syn-101/);
    assert.match(res.tituloAberto.financeiroHref, /parcela=1/);
    assert.equal(res.tituloAberto.proximaAcaoTarget, "financeiro");
    assert.equal(res.tituloAbertoSemPerm.estadoOperacional, "acesso_negado");
    assert.equal(res.tituloAbertoSemPerm.financeiroAllowed, "false");
    assert.equal(res.tituloAbertoSemPerm.proximaAcaoTarget, null);
    assert.match(res.tituloAbertoSemPerm.proximaAcaoText, /Sem permissão para acessar Financeiro/i);

    // 4) Baixa parcial
    assert.equal(res.baixaParcial.estadoOperacional, "em_andamento");
    assert.equal(res.baixaParcial.financeiroStatus, "atual");
    assert.equal(res.baixaParcial.financeiroStageEstado, "baixa_parcial");
    assert.match(res.baixaParcial.financeiroText, /Baixa parcial/);
    assert.match(res.baixaParcial.financeiroHref, /conta_receber_id=cr-syn-101/);
    assert.match(res.baixaParcial.financeiroHref, /recebimento_id=rec-syn-201/);
    assert.match(res.baixaParcial.financeiroHref, /aba=recebimentos/);
    assert.equal(res.baixaParcial.proximaAcaoTarget, "financeiro");

    // 5) Estorno
    assert.equal(res.estorno.estadoOperacional, "estornado");
    assert.equal(res.estorno.financeiroStatus, "estornado");
    assert.equal(res.estorno.financeiroStageEstado, "estornado");
    assert.match(res.estorno.financeiroText, /Estornado/);
    assert.match(res.estorno.proximaAcaoText, /Estorno financeiro registrado/);
    assert.equal(res.estorno.proximaAcaoTarget, "financeiro");

    // 6) Quitacao integral
    assert.equal(res.quitado.estadoOperacional, "concluido");
    assert.equal(res.quitado.financeiroStatus, "concluido");
    assert.equal(res.quitado.financeiroStageEstado, "quitado");
    assert.match(res.quitado.financeiroText, /Quitado/);
    assert.match(res.quitado.proximaAcaoText, /Fluxo concluído/);
    assert.equal(res.quitado.proximaAcaoTarget, null);
    assert.match(res.quitado.financeiroHref, /conta_receber_id=cr-syn-101/);
    assert.match(res.quitado.financeiroHref, /recebimento_ids=rec-syn-201%2Crec-syn-202/);

    // 7) Ausencia de dados / conta_receber_id isolado / erro de consulta
    assert.equal(res.ausenciaDados.estadoOperacional, "dados_indisponiveis");
    assert.equal(res.ausenciaDados.financeiroStatus, "indisponivel");
    assert.equal(res.ausenciaDados.financeiroStageEstado, "indisponivel");
    assert.match(res.ausenciaDados.proximaAcaoText, /Dados financeiros indisponíveis/);

    assert.equal(res.apenasContaId.estadoOperacional, "dados_indisponiveis");
    assert.equal(res.apenasContaId.financeiroStatus, "indisponivel");
    assert.match(res.apenasContaId.financeiroHref, /conta_receber_id=cr-isolado-99/);

    assert.equal(res.erroSnapshot.estadoOperacional, "dados_indisponiveis");
    assert.equal(res.erroSnapshot.financeiroStatus, "indisponivel");
    assert.match(res.erroSnapshot.pendenciaText, /Consulta de titulos indisponivel/i);

    // 8) Entrega parcial 3Z
    assert.equal(res.entregaParcial3z.estadoOperacional, "entrega_parcial");
    assert.equal(res.entregaParcial3z.expedicaoStatus, "parcial");
    assert.match(res.entregaParcial3z.expedicaoText, /Entrega parcial/i);
    assert.equal(res.entregaParcial3z.entregaParcialBadge, true);
    assert.equal(res.entregaParcial3z.proximaAcaoTarget, "expedicao");
    assert.match(res.entregaParcial3z.proximaAcaoText, /Continuar Entrega Parcial/i);
    assert.match(res.entregaParcial3z.navCalls[0], /^\/Expedicao\?.*pedido_id=ped-parcial-3z-mounted/);

    t.diagnostic("Mounted Chrome PedidoTimelineFluxo financial + entrega parcial states passed (8/8 scenarios)");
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

test("Chrome real: PedidoTitulosHttp + PedidoTimelineFluxo via contrato oficial pedidos.titulos(id) (404 planejada, 200 decimais b618, 403/409/503 fail-closed e descarte de resposta tardia)", { timeout: 30000 }, async (t) => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), "Chrome existente necessario");

  const bundle = await build({
    stdin: {
      loader: "jsx",
      resolveDir: process.cwd(),
      contents: `
        import React, { useState } from "react";
        import { createRoot } from "react-dom/client";
        import PedidoTitulosHttp from "@/components/comercial/pedido/PedidoTitulosHttp";
        import PedidoTimelineFluxo from "@/components/comercial/PedidoTimelineFluxo";
        import { HTTP_CONTEXT_CHANGED, __setSession } from "@/api/erpHttpSession";

        const pedidoBase = {
          id: "ped-b618-01",
          numero_pedido: "PED-B618-001",
          cliente_id: "cli-b618-01",
          cliente_nome: "Cliente Sintetico B618",
          forma_pagamento_id: "fp-1",
          condicao_pagamento_id: "cp-1",
          cliente_local_id: "loc-1",
          vendedor_nome: "Equipe Comercial Sintetica",
          status: "FINALIZADO",
          valor_total: 100.01,
          group_id: "grp-cpa",
          empresa_id: "emp-cpa",
          nota_fiscal_id: "nf-b618-01",
          numero_nfe: "7701",
          status_nfe: "AUTORIZADA",
          itens: [{ id: "it-1", requer_producao: false, descricao: "Item Revenda Sintetico" }],
          parcelas: [{ numero_parcela: 1, valor: 100.01 }],
        };

        function Harness() {
          const [snap, setSnap] = useState(null);
          return (
            <div>
              <PedidoTitulosHttp pedido={pedidoBase} onTitulosStateChange={setSnap} />
              <PedidoTimelineFluxo
                document={pedidoBase}
                kind="pedido"
                scopeType="empresa"
                groupId="grp-cpa"
                empresaId="emp-cpa"
                empresaLabel="CPA Matriz"
                hasPermission={() => true}
                financeiroSnapshot={snap}
              />
            </div>
          );
        }

        createRoot(document.getElementById("root")).render(<Harness />);

        const wait = async (fn, label) => {
          for (let i = 0; i < 150; i++) {
            const v = fn();
            if (v) return v;
            await new Promise((r) => setTimeout(r, 20));
          }
          throw new Error("timeout: " + label + " state=" + JSON.stringify(readTimeline()));
        };

        const clickConsultar = async () => {
          const btn = await wait(() => {
            const b = [...document.querySelectorAll("button")].find((el) => el.textContent === "Consultar títulos");
            return b && !b.disabled ? b : null;
          }, "btn consultar");
          btn.click();
        };

        const readTimeline = () => {
          const fin = document.querySelector("[data-timeline-stage='financeiro']");
          const root = document.querySelector("[data-block='central360-timeline-fluxo']");
          const tableRows = document.querySelectorAll("tbody tr").length;
          const hasSettleButton = [...document.querySelectorAll("button")].some(
            (el) => el.textContent === "Registrar baixa",
          );
          return {
            estadoOperacional: root?.getAttribute("data-estado-operacional") || null,
            financeiroEstado: fin?.getAttribute("data-financeiro-estado") || null,
            financeiroStatus: fin?.getAttribute("data-timeline-status") || null,
            financeiroHref: fin?.getAttribute("data-timeline-href") || null,
            tableRows,
            hasSettleButton,
            sectionText: document.querySelector("section")?.textContent || "",
            statusText: document.querySelector("[role='status']")?.textContent || "",
            alertText: document.querySelector("[role='alert']")?.textContent || "",
          };
        };

        (async () => {
          const out = {};

          // 1) 404 TITULO_NAO_ENCONTRADO -> parcela_planejada (NAO quitado/concluido)
          await fetch("/scenario?mode=404");
          await clickConsultar();
          await wait(
            () => readTimeline().statusText.includes("Nenhum título encontrado")
              && readTimeline().financeiroEstado === "parcela_planejada",
            "404 parcela_planejada",
          );
          out.notFound404 = readTimeline();

          // 2) 200 payload exato b618 (strings decimais, sem id/status) -> titulo_aberto
          await fetch("/scenario?mode=aberto");
          await clickConsultar();
          await wait(() => readTimeline().financeiroEstado === "titulo_aberto", "200 titulo_aberto");
          out.aberto200 = readTimeline();

          // 3) 200 baixa parcial -> baixa_parcial
          await fetch("/scenario?mode=parcial");
          await clickConsultar();
          await wait(() => readTimeline().financeiroEstado === "baixa_parcial", "200 baixa_parcial");
          out.parcial200 = readTimeline();

          // 4) 200 quitado -> quitado
          await fetch("/scenario?mode=quitado");
          await clickConsultar();
          await wait(() => readTimeline().financeiroEstado === "quitado", "200 quitado");
          out.quitado200 = readTimeline();

          // 4b) 200 quitado com 6 casas decimais ("0.000000") -> quitado SEM botao Registrar baixa
          await fetch("/scenario?mode=quitado6");
          await clickConsultar();
          await wait(
            () => readTimeline().financeiroEstado === "quitado" && readTimeline().hasSettleButton === false,
            "200 quitado 6 decimais sem Registrar baixa",
          );
          out.quitado6 = readTimeline();

          // 5) 403 revogacao -> limpa tabela antiga e marca indisponivel (NUNCA mantem quitado!)
          await fetch("/scenario?mode=403");
          await clickConsultar();
          await wait(() => readTimeline().financeiroEstado === "indisponivel" && readTimeline().tableRows === 0, "403 revogacao");
          out.revoked403 = readTimeline();

          // 6) 409 FINANCEIRO_CONTEXT_CHANGED -> indisponivel
          await fetch("/scenario?mode=409");
          await clickConsultar();
          await wait(() => readTimeline().alertText.includes("Contexto"), "409 context changed");
          out.contextChanged409 = readTimeline();

          // 7) 503 FINANCEIRO_SCHEMA_INVALIDO apos 200 aberto -> limpa tabela antiga (tableRows === 0) e marca indisponivel
          await fetch("/scenario?mode=aberto");
          await clickConsultar();
          await wait(() => readTimeline().financeiroEstado === "titulo_aberto" && readTimeline().tableRows === 1, "200 aberto before 503");
          await fetch("/scenario?mode=503");
          await clickConsultar();
          await wait(
            () => readTimeline().alertText.includes("indisponível")
              && readTimeline().financeiroEstado === "indisponivel"
              && readTimeline().tableRows === 0,
            "503 clears stale rows",
          );
          out.unavailable503 = readTimeline();

          // 7b) P1 QA: campo valor_recebido nulo com saldo 0.00 -> mostra informacao disponivel sem NaN e NUNCA infere quitacao!
          await fetch("/scenario?mode=null_recebido");
          await clickConsultar();
          await wait(
            () => readTimeline().financeiroEstado === "indisponivel"
              && readTimeline().tableRows === 1
              && readTimeline().sectionText.includes("—")
              && !readTimeline().sectionText.includes("NaN"),
            "null_recebido indisponivel sem NaN",
          );
          out.nullRecebido = readTimeline();

          // 7c) P2 QA: pedido_id divergente (de outro pedido) -> rejeitado fail-closed (limpa tabela + alerta + indisponivel)
          await fetch("/scenario?mode=foreign_pedido");
          await clickConsultar();
          await wait(
            () => readTimeline().financeiroEstado === "indisponivel"
              && readTimeline().tableRows === 0
              && readTimeline().alertText.includes("pedido_id"),
            "foreign_pedido rejeitado",
          );
          out.foreignPedido = readTimeline();

          // 7d) P2 QA: parcela duplicada (chave Pedido + parcela violada) -> rejeitada fail-closed
          await fetch("/scenario?mode=dup_parcela");
          await clickConsultar();
          await wait(
            () => readTimeline().financeiroEstado === "indisponivel"
              && readTimeline().tableRows === 0
              && readTimeline().alertText.includes("duplicadas"),
            "dup_parcela rejeitada",
          );
          out.dupParcela = readTimeline();

          // 8) Resposta tardia apos troca de Empresa (CPA -> 3Z) descartada
          await fetch("/scenario?mode=delayed_quitado");
          await clickConsultar();
          await new Promise((r) => setTimeout(r, 40));
          __setSession({ groupId: "grp-cpa", empresaId: "emp-3z", actorId: "actor-a", token: "tok-b618" });
          window.dispatchEvent(new Event(HTTP_CONTEXT_CHANGED));
          await new Promise((r) => setTimeout(r, 260));
          out.afterLateSwitch = readTimeline();

          await fetch("/result", { method: "POST", body: JSON.stringify({ error: null, out }) });
        })().catch((e) => {
          fetch("/result", { method: "POST", body: JSON.stringify({ error: e.message || String(e) }) });
        });
      `,
    },
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    define: { "import.meta.env": '{"VITE_ERP_API_SAME_ORIGIN":"true"}' },
    plugins: [{
      name: "b618-fixture",
      setup(b) {
        b.onResolve({ filter: /^@\/components\/lib\/usePermissions$|^@\/api\/erpHttpSession$/ }, (args) => ({
          path: args.path,
          namespace: "b618-stub",
        }));
        b.onLoad({ filter: /.*/, namespace: "b618-stub" }, (args) => {
          if (args.path.endsWith("usePermissions")) {
            return { contents: "export default () => ({ hasPermission: () => true, isLoading: false });" };
          }
          return {
            contents: `
              export const HTTP_CONTEXT_CHANGED = 'erp-http-context-changed';
              export const subscribeErpHttpContext = (listener) => {
                window.addEventListener(HTTP_CONTEXT_CHANGED, listener);
                return () => window.removeEventListener(HTTP_CONTEXT_CHANGED, listener);
              };
              let currentSession = { groupId: 'grp-cpa', empresaId: 'emp-cpa', actorId: 'actor-a', token: 'tok-b618' };
              export const readErpHttpSession = () => currentSession;
              export const __setSession = (next) => { currentSession = next; };
            `,
          };
        });
      },
    }],
  });

  let mode = "404";
  const seenRequests = [];
  let finish;
  const result = new Promise((resolve) => { finish = resolve; });
  const server = createServer(async (req, res) => {
    seenRequests.push(`${req.method} ${req.url} mode=${mode}`);
    if (req.url === "/bundle.js") {
      res.setHeader("Content-Type", "application/javascript");
      return res.end(bundle.outputFiles[0].contents);
    }
    if (req.url === "/") {
      res.setHeader("Content-Type", "text/html");
      return res.end('<div id="root"></div><script src="/bundle.js"></script>');
    }
    if (req.url === "/favicon.ico") {
      res.statusCode = 204;
      return res.end();
    }
    if (req.url.startsWith("/scenario")) {
      mode = new URL(req.url, "http://127.0.0.1").searchParams.get("mode") || "404";
      res.setHeader("Content-Type", "application/json");
      return res.end(JSON.stringify({ ok: true }));
    }
    if (req.url === "/result") {
      let body = "";
      for await (const chunk of req) body += chunk;
      res.end();
      return finish(JSON.parse(body));
    }
    if (req.url === "/api/v1/pedidos/ped-b618-01/titulos") {
      res.setHeader("Content-Type", "application/json");
      res.setHeader("Cache-Control", "no-store");
      if (mode === "404") {
        res.statusCode = 404;
        return res.end(JSON.stringify({ error: { code: "TITULO_NAO_ENCONTRADO" } }));
      }
      if (mode === "403") {
        res.statusCode = 403;
        return res.end(JSON.stringify({ error: { code: "FORBIDDEN" } }));
      }
      if (mode === "409") {
        res.statusCode = 409;
        return res.end(JSON.stringify({ error: { code: "FINANCEIRO_CONTEXT_CHANGED" } }));
      }
      if (mode === "503") {
        res.statusCode = 503;
        return res.end(JSON.stringify({ error: { code: "FINANCEIRO_SCHEMA_INVALIDO" } }));
      }
      if (mode === "aberto") {
        return res.end(JSON.stringify({
          data: [{ pedido_id: "ped-b618-01", parcela: 1, data_vencimento: "2026-11-29", valor: "100.01", valor_recebido: "0.00", saldo: "100.01" }],
        }));
      }
      if (mode === "parcial") {
        return res.end(JSON.stringify({
          data: [{ pedido_id: "ped-b618-01", parcela: 1, data_vencimento: "2026-11-29", valor: "100.01", valor_recebido: "40.00", saldo: "60.01" }],
        }));
      }
      if (mode === "quitado") {
        return res.end(JSON.stringify({
          data: [{ pedido_id: "ped-b618-01", parcela: 1, data_vencimento: "2026-11-29", valor: "100.01", valor_recebido: "100.01", saldo: "0.00" }],
        }));
      }
      if (mode === "quitado6") {
        return res.end(JSON.stringify({
          data: [{ pedido_id: "ped-b618-01", parcela: 1, data_vencimento: "2026-11-29", valor: "100.010000", valor_recebido: "100.010000", saldo: "0.000000" }],
        }));
      }
      if (mode === "null_recebido") {
        return res.end(JSON.stringify({
          data: [{ pedido_id: "ped-b618-01", parcela: 1, data_vencimento: "2026-11-29", valor: "100.01", valor_recebido: null, saldo: "0.00" }],
        }));
      }
      if (mode === "foreign_pedido") {
        return res.end(JSON.stringify({
          data: [{ pedido_id: "ped-estrangeiro-999", parcela: 1, data_vencimento: "2026-11-29", valor: "100.01", valor_recebido: "100.01", saldo: "0.00" }],
        }));
      }
      if (mode === "dup_parcela") {
        return res.end(JSON.stringify({
          data: [
            { pedido_id: "ped-b618-01", parcela: 1, data_vencimento: "2026-11-29", valor: "50.00", valor_recebido: "50.00", saldo: "0.00" },
            { pedido_id: "ped-b618-01", parcela: 1, data_vencimento: "2026-12-29", valor: "50.01", valor_recebido: "50.01", saldo: "0.00" },
          ],
        }));
      }
      if (mode === "delayed_quitado") {
        await new Promise((r) => setTimeout(r, 150));
        return res.end(JSON.stringify({
          data: [{ pedido_id: "ped-b618-01", parcela: 1, data_vencimento: "2026-11-29", valor: "100.01", valor_recebido: "100.01", saldo: "0.00" }],
        }));
      }
    }
    res.statusCode = 404;
    res.end("{}");
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const profile = await mkdtemp(join(tmpdir(), "erp-b618-mounted-"));
  const child = spawn(
    binary,
    ["--headless", "--no-first-run", "--no-sandbox", "--user-data-dir=" + profile, `http://127.0.0.1:${server.address().port}/`],
    { stdio: "ignore", windowsHide: true },
  );
  child.once("error", (err) => finish({ error: err.code }));
  const timer = setTimeout(() => finish({ error: "B618_MOUNTED_TIMEOUT" }), 25000);
  try {
    const payload = await result;
    assert.equal(payload.error, null, `Chrome b618 test error: ${payload.error} | reqs=${JSON.stringify(seenRequests)}`);
    const { out } = payload;

    assert.equal(out.notFound404.financeiroEstado, "parcela_planejada");
    assert.equal(out.notFound404.estadoOperacional, "em_andamento");

    assert.equal(out.aberto200.financeiroEstado, "titulo_aberto");
    assert.equal(out.aberto200.tableRows, 1);
    assert.equal(out.aberto200.hasSettleButton, true);
    assert.match(out.aberto200.financeiroHref, /pedido_id=ped-b618-01/);
    assert.match(out.aberto200.financeiroHref, /parcela=1/);

    assert.equal(out.parcial200.financeiroEstado, "baixa_parcial");
    assert.equal(out.parcial200.hasSettleButton, true);
    assert.equal(out.quitado200.financeiroEstado, "quitado");
    assert.equal(out.quitado200.estadoOperacional, "concluido");
    assert.equal(out.quitado200.hasSettleButton, false);
    assert.equal(out.quitado6.financeiroEstado, "quitado");
    assert.equal(out.quitado6.estadoOperacional, "concluido");
    assert.equal(out.quitado6.hasSettleButton, false, "saldo 0.000000 (6 casas) nao pode exibir Registrar baixa");

    assert.equal(out.revoked403.financeiroEstado, "indisponivel");
    assert.equal(out.revoked403.tableRows, 0);
    assert.equal(out.contextChanged409.financeiroEstado, "indisponivel");
    assert.equal(out.unavailable503.financeiroEstado, "indisponivel");
    assert.equal(out.unavailable503.tableRows, 0);

    // P1/P2 QA: campos nulos nunca inferem quitacao; pedido_id divergente e parcela duplicada sao rejeitados fail-closed
    assert.equal(out.nullRecebido.financeiroEstado, "indisponivel");
    assert.equal(out.nullRecebido.tableRows, 1);
    assert.ok(!out.nullRecebido.sectionText.includes("NaN"), "campos nulos nao podem renderizar NaN");
    assert.equal(out.foreignPedido.financeiroEstado, "indisponivel");
    assert.equal(out.foreignPedido.tableRows, 0);
    assert.match(out.foreignPedido.alertText, /pedido_id/i);
    assert.equal(out.dupParcela.financeiroEstado, "indisponivel");
    assert.equal(out.dupParcela.tableRows, 0);
    assert.match(out.dupParcela.alertText, /duplicadas/i);

    // Resposta tardia de quitado apos troca CPA -> 3Z nunca reaparece
    assert.notEqual(out.afterLateSwitch.financeiroEstado, "quitado");
    assert.equal(out.afterLateSwitch.tableRows, 0);

    t.diagnostic("Mounted Chrome PedidoTitulosHttp + PedidoTimelineFluxo b618 contract passed (11/11 scenarios)");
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

test("Chrome real: CentralVendas360Shell completo (Revenda com parcela planejada sem titulo != quitada, Producao, fila pendencias + detalhe com motivo/responsavel/proxima acao e propagacao GET /titulos ao shell)", { timeout: 35000 }, async (t) => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), "Chrome existente necessario");

  const bundle = await build({
    stdin: {
      loader: "jsx",
      resolveDir: process.cwd(),
      contents: `
        import React from "react";
        import { createRoot } from "react-dom/client";
        import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
        import CentralVendas360Shell from "./src/components/comercial/CentralVendas360Shell.jsx";
        import { HTTP_CONTEXT_CHANGED, __setSession } from "@/api/erpHttpSession";

        const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
        const root = createRoot(document.querySelector("#root"));
        root.render(
          <QueryClientProvider client={client}>
            <div style={{ width: 1320, height: 860 }}>
              <CentralVendas360Shell
                groupId="grp-cpa"
                empresaId="emp-cpa"
                actorId="actor-sintetico"
                actorEmail="sintetico@exemplo.local"
                sessionToken="tok-shell-360"
                hasPermission={() => true}
                filterInContext={async () => []}
                empresaAtual={{ id: "emp-cpa", group_id: "grp-cpa", nome_fantasia: "CPA Matriz" }}
                empresas={[
                  { id: "emp-cpa", group_id: "grp-cpa", nome_fantasia: "CPA Matriz" },
                  { id: "emp-3z", group_id: "grp-cpa", nome_fantasia: "3Z Filial" },
                ]}
              />
            </div>
          </QueryClientProvider>,
        );

        const wait = async (fn, name) => {
          for (let i = 0; i < 160; i++) {
            const v = fn();
            if (v) return v;
            await new Promise((r) => setTimeout(r, 25));
          }
          throw new Error("Timeout: " + name + " | body=" + (document.body.textContent || "").slice(0, 450));
        };

        const readShellState = () => {
          const pendenciasEl = document.querySelector("[data-block='central360-pendencias']");
          const etapaPendEl = document.querySelector("[data-pendencia-id='etapa_parada']");
          const timelines = [...document.querySelectorAll("[data-block='central360-timeline-fluxo']")];
          const compactTimeline = timelines.find((el) => !el.closest("[role='dialog']")) || null;
          const dialogTimeline = timelines.find((el) => Boolean(el.closest("[role='dialog']"))) || null;
          const readTl = (tl) => {
            if (!tl) return null;
            const prox = tl.querySelector("[data-block='central360-proxima-acao']");
            const finStage = tl.querySelector("[data-timeline-stage='financeiro']");
            const prodStage = tl.querySelector("[data-timeline-stage='producao']");
            return {
              fluxoTipo: tl.getAttribute("data-fluxo-tipo"),
              estadoOperacional: prox?.getAttribute("data-estado-operacional") || null,
              financeiroEstado: prox?.getAttribute("data-financeiro-estado") || null,
              motivo: prox?.getAttribute("data-timeline-motivo") || null,
              responsavel: prox?.getAttribute("data-timeline-responsavel") || null,
              producaoStatus: prodStage?.getAttribute("data-timeline-status") || null,
              financeiroStatus: finStage?.getAttribute("data-timeline-status") || null,
              proximaAcaoText: prox?.textContent || "",
              headerText: tl.textContent || "",
            };
          };
          return {
            pendenciasText: pendenciasEl?.textContent || "",
            etapaPendencia: etapaPendEl ? {
              codigo: etapaPendEl.getAttribute("data-pendencia-codigo"),
              cliente: etapaPendEl.getAttribute("data-pendencia-cliente"),
              empresa: etapaPendEl.getAttribute("data-pendencia-empresa"),
              etapa: etapaPendEl.getAttribute("data-pendencia-etapa"),
              motivo: etapaPendEl.getAttribute("data-pendencia-motivo"),
              responsavel: etapaPendEl.getAttribute("data-pendencia-responsavel"),
              text: etapaPendEl.textContent || "",
            } : null,
            compact: readTl(compactTimeline),
            detail: readTl(dialogTimeline),
          };
        };

        const findButton = (label, scope = document) =>
          [...scope.querySelectorAll("button")].find((b) => (b.textContent || "").includes(label));

        (async () => {
          const out = {};

          // 1) Abrir aba Producao (visao pedido onde listamos PED-REV-001 e PED-PROD-002)
          const abaPedidos = await wait(() => document.querySelector("[data-action='central360-situacao-PRODUCAO']"), "aba pedidos");
          abaPedidos.click();

          // 2) Selecionar pedido de PRODUCAO (PED-PROD-002) -> verificar pendencias + detalhe
          const rowProd = await wait(
            () => [...document.querySelectorAll("[data-action='central360-selecionar-pedido']")].find((r) => (r.textContent || "").includes("PED-PROD-002")),
            "row PED-PROD-002",
          );
          rowProd.click();
          await wait(() => readShellState().compact?.fluxoTipo === "producao", "compact producao");
          out.prodShell = readShellState();

          // Testar filtro de equipe na fila de pendências (Produção -> Financeiro -> Todas)
          const btnAreaProd = await wait(() => document.querySelector("[data-pendencias-area-filter='Produção']"), "area filter Producao");
          btnAreaProd.click();
          await wait(() => {
            const items = [...document.querySelectorAll("[data-pendencia-id]")];
            return items.length > 0 && items.every((el) => el.getAttribute("data-pendencia-area") === "Produção");
          }, "only Producao pendencias");
          out.pendenciasFilteredProdAreas = [...document.querySelectorAll("[data-pendencia-id]")].map((el) => el.getAttribute("data-pendencia-area"));
          const btnAreaFin = await wait(() => document.querySelector("[data-pendencias-area-filter='Financeiro']"), "area filter Financeiro");
          btnAreaFin.click();
          await wait(() => {
            const items = [...document.querySelectorAll("[data-pendencia-id]")];
            return items.length > 0 && items.every((el) => el.getAttribute("data-pendencia-area") === "Financeiro");
          }, "only Financeiro pendencias");
          out.pendenciasFilteredFinAreas = [...document.querySelectorAll("[data-pendencia-id]")].map((el) => el.getAttribute("data-pendencia-area"));
          document.querySelector("[data-pendencias-area-filter='todas']")?.click();
          await wait(() => Boolean(document.querySelector("[data-pendencia-id='etapa_parada']")), "reset pendencias area filter");

          // Abrir detalhe de producao via teclado (Enter na linha focada), abrir diálogo filho e testar Escape em 2 etapas
          rowProd.focus();
          rowProd.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
          await wait(() => readShellState().detail?.fluxoTipo === "producao", "detail producao");
          out.prodDetail = readShellState();

          // Abrir diálogo filho de transição (Avançar) -> 1º Escape fecha SOMENTE o diálogo filho, mantendo detalhe aberto!
          const btnAdvance = await wait(() => document.querySelector("[data-testid='pedido-status-advance']"), "btn advance child dialog");
          btnAdvance.click();
          await wait(() => Boolean(document.querySelector("[data-testid='pedido-status-dialog']")), "child status dialog open");
          document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
          await wait(() => !document.querySelector("[data-testid='pedido-status-dialog']"), "child dialog closed by Escape");
          out.detailStillOpenAfterChildEscape = Boolean(document.querySelector("[data-testid='pedido-detail-dialog']"));

          // 2º Escape fecha o detalhe pai e restaura foco na linha ped-prod-002!
          document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
          await wait(() => !readShellState().detail, "close prod detail");
          await wait(() => document.activeElement?.getAttribute?.("data-row-id") === "ped-prod-002", "focus restored to prod row");
          out.prodFocusRestored = document.activeElement?.getAttribute?.("data-row-id") || null;

          // 3) Selecionar pedido de REVENDA (PED-REV-001) com parcelas planejadas e NF-e emitida, SEM titulo criado (404)
          const rowRev = await wait(
            () => [...document.querySelectorAll("[data-action='central360-selecionar-pedido']")].find((r) => (r.textContent || "").includes("PED-REV-001")),
            "row PED-REV-001",
          );
          rowRev.click();
          await wait(() => readShellState().compact?.fluxoTipo === "revenda", "compact revenda");
          out.revShellBeforeTitulos = readShellState();

          // Abrir detalhe e consultar titulos (404 TITULO_NAO_ENCONTRADO -> parcela_planejada, NUNCA quitado!)
          await fetch("/scenario?mode=404");
          rowRev.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
          await wait(() => Boolean(readShellState().detail), "detail revenda");
          const dialog = document.querySelector("[role='dialog']");
          const btnConsultar = await wait(() => findButton("Consultar títulos", dialog), "btn consultar 404");
          btnConsultar.click();
          await wait(() => readShellState().detail?.financeiroEstado === "parcela_planejada", "detail 404 parcela_planejada");
          out.revDetail404 = readShellState();

          // Agora backend retorna 200 titulo quitado -> deve propagar do detalhe ATE o shell (Bugbot #1!)
          await fetch("/scenario?mode=quitado");
          const btnConsultar2 = await wait(() => {
            const b = findButton("Consultar títulos", document.querySelector("[role='dialog']"));
            return b && !b.disabled ? b : null;
          }, "btn consultar quitado");
          btnConsultar2.click();
          await wait(
            () => readShellState().detail?.financeiroEstado === "quitado"
              && readShellState().compact?.financeiroEstado === "quitado",
            "propagated quitado to shell",
          );
          out.revDetailQuitadoPropagated = readShellState();

          // Fechar detalhe via botao explicito Fechar -> shell mantem estado oficial quitado e restaura foco na linha
          const btnFecharRev = await wait(() => document.querySelector("[data-testid='pedido-detail-close']"), "btn fechar rev detail");
          btnFecharRev.click();
          await wait(() => !readShellState().detail, "close rev detail");
          await wait(() => document.activeElement?.getAttribute?.("data-row-id") === "ped-rev-001", "focus restored to rev row");
          out.revShellAfterClose = readShellState();
          out.revFocusRestored = document.activeElement?.getAttribute?.("data-row-id") || null;

          // Reabrir detalhe via Enter deve limpar o cache financeiro do shell junto com o detalhe (sem divergencia quitado vs parcela_planejada)
          document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
          await wait(() => Boolean(readShellState().detail), "reopen rev detail via Enter");
          out.revReopenSync = readShellState();
          window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
          await wait(() => !readShellState().detail, "close reopened rev detail");

          // Bugbot PR #601: troca de situacao (epoch bump) durante api.get em voo NAO pode ressuscitar selecao limpa no shell
          await fetch("/scenario?mode=404&delayDetail=1");
          const rowRevAgain = document.querySelector("[data-row-id='ped-rev-001']");
          rowRevAgain.focus();
          rowRevAgain.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
          const btnEntregaSit = document.querySelector("[data-action='central360-situacao-ENTREGA']");
          if (btnEntregaSit) btnEntregaSit.click();
          await new Promise((r) => setTimeout(r, 320));
          out.afterStaleDetailGet = {
            clickedSituacao: Boolean(btnEntregaSit),
            compact: readShellState().compact,
          };
          // Fecha modal se aberto e restaura filtro + selecao para testar troca Empresa -> Grupo
          window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
          await fetch("/scenario?mode=404&delayDetail=0");
          const btnProdSit = document.querySelector("[data-action='central360-situacao-PRODUCAO']");
          if (btnProdSit) btnProdSit.click();
          const rowRevRestored = await wait(
            () => [...document.querySelectorAll("[data-action='central360-selecionar-pedido']")].find((r) => (r.textContent || "").includes("PED-REV-001")),
            "rev row restored",
          );
          rowRevRestored.click();
          await wait(() => Boolean(readShellState().compact), "compact restored before Grupo switch");

          // Troca de contexto HTTP Empresa -> Grupo (empresaId '') com props congeladas no shell deve limpar selecao
          __setSession({ groupId: "grp-cpa", empresaId: "", actorId: "actor-sintetico", token: "tok-shell-360" });
          window.dispatchEvent(new Event(HTTP_CONTEXT_CHANGED));
          await wait(() => !readShellState().compact, "shell cleared on Empresa -> Grupo HTTP_CONTEXT_CHANGED");
          out.afterGrupoSwitch = readShellState();

          // Restaura sessao de empresa para validar tambem CPA -> 3Z
          __setSession({ groupId: "grp-cpa", empresaId: "emp-3z", actorId: "actor-sintetico", token: "tok-shell-360-z" });
          window.dispatchEvent(new Event(HTTP_CONTEXT_CHANGED));
          await wait(() => !readShellState().compact, "shell cleared on HTTP_CONTEXT_CHANGED");
          out.afterContextChange = readShellState();

          await fetch("/result", { method: "POST", body: JSON.stringify({ error: null, out }) });
        })().catch((e) => {
          fetch("/result", { method: "POST", body: JSON.stringify({ error: e.message || String(e) }) });
        });
      `,
    },
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    define: { "import.meta.env": '{"VITE_ERP_API_SAME_ORIGIN":"true"}' },
    plugins: [{
      name: "shell-360-fixture",
      setup(b) {
        b.onResolve(
          { filter: /^@\/components\/lib\/(usePermissions|useContextoVisual|useWindow|UserContext)$|^@\/api\/erpHttpSession$/ },
          (args) => ({ path: args.path, namespace: "shell-stub" }),
        );
        b.onLoad({ filter: /.*/, namespace: "shell-stub" }, (args) => {
          if (args.path.endsWith("usePermissions")) {
            return { contents: "export default () => ({ hasPermission: () => true, isLoading: false, isAdmin: () => true });" };
          }
          if (args.path.endsWith("useContextoVisual")) {
            return {
              contents: `
                export const useContextoVisual = () => ({
                  contexto: 'empresa',
                  grupoAtual: { id: 'grp-cpa', nome: 'Grupo CPA' },
                  empresaAtual: { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
                  empresasDoGrupo: [
                    { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
                    { id: 'emp-3z', group_id: 'grp-cpa', nome_fantasia: '3Z Filial' },
                  ],
                  selecionarEmpresa: () => {},
                });
                export default useContextoVisual;
              `,
            };
          }
          if (args.path.endsWith("useWindow")) {
            return { contents: "export const useWindow = () => ({ openWindow: () => {}, closeWindow: () => {} });" };
          }
          if (args.path.endsWith("UserContext")) {
            return { contents: "export const useUser = () => ({ user: { id: 'actor-sintetico', full_name: 'Operador Sintetico' } });" };
          }
          return {
            contents: `
              export const HTTP_CONTEXT_CHANGED = 'erp-http-context-changed';
              export const subscribeErpHttpContext = (listener) => {
                window.addEventListener(HTTP_CONTEXT_CHANGED, listener);
                return () => window.removeEventListener(HTTP_CONTEXT_CHANGED, listener);
              };
              let currentSession = { groupId: 'grp-cpa', empresaId: 'emp-cpa', actorId: 'actor-sintetico', token: 'tok-shell-360' };
              export const readErpHttpSession = () => currentSession;
              export const __setSession = (next) => { currentSession = next; };
            `,
          };
        });
      },
    }],
  });

  const pedidoRevenda = {
    id: "ped-rev-001",
    numero: "PED-REV-001",
    numero_pedido: "PED-REV-001",
    status: "FINALIZADO",
    group_id: "grp-cpa",
    empresa_id: "emp-cpa",
    cliente_empresa_id: "ce-01",
    cliente_id: "cli-01",
    cliente_nome: "Cliente Revenda Sintético",
    vendedor_nome: "Vendedor Revenda Sintético",
    tipo_operacao: "ENTREGA",
    condicao_pagamento_id: "cp-30",
    condicao_pagamento_nome: "30 dias",
    cliente_local_id: "loc-01",
    nota_fiscal_id: "nfe-rev-001",
    numero_nfe: "000901",
    total: 420.50,
    created_at: "2026-11-28T14:00:00Z",
    parcelas: [{ parcela: 1, valor: 420.50, vencimento: "2026-12-28" }],
    itens: [{ id: "it-r1", descricao: "Chapa Galvanizada Revenda", unidade_sigla: "UN", quantidade: 2, total: 420.50, requer_producao: false }],
  };

  const pedidoProducao = {
    id: "ped-prod-002",
    numero: "PED-PROD-002",
    numero_pedido: "PED-PROD-002",
    status: "EM_PRODUCAO",
    group_id: "grp-cpa",
    empresa_id: "emp-cpa",
    cliente_empresa_id: "ce-02",
    cliente_id: "cli-02",
    cliente_nome: "Cliente Produção Sintético",
    vendedor_nome: "Vendedor Produção Sintético",
    tipo_operacao: "ENTREGA",
    condicao_pagamento_id: "cp-30",
    condicao_pagamento_nome: "30 dias",
    cliente_local_id: "loc-02",
    total: 1850.00,
    created_at: "2026-11-28T15:00:00Z",
    itens: [{ id: "it-p1", descricao: "Viga Sob Medida Produção", unidade_sigla: "KG", quantidade: 100, total: 1850.00, requer_producao: true }],
  };

  let titulosMode = "404";
  let delayDetailGet = false;
  let finish;
  const result = new Promise((resolve) => { finish = resolve; });

  const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    if (url.pathname === "/bundle.js") {
      res.setHeader("Content-Type", "application/javascript");
      return res.end(bundle.outputFiles[0].contents);
    }
    if (url.pathname === "/") {
      res.setHeader("Content-Type", "text/html");
      return res.end('<div id="root"></div><script src="/bundle.js"></script>');
    }
    if (url.pathname === "/favicon.ico") {
      res.statusCode = 204;
      return res.end();
    }
    if (url.pathname === "/scenario") {
      titulosMode = url.searchParams.get("mode") || "404";
      if (url.searchParams.has("delayDetail")) {
        delayDetailGet = url.searchParams.get("delayDetail") === "1";
      }
      res.setHeader("Content-Type", "application/json");
      return res.end(JSON.stringify({ ok: true }));
    }
    if (url.pathname === "/result") {
      let body = "";
      for await (const chunk of req) body += chunk;
      res.end();
      return finish(JSON.parse(body));
    }

    res.setHeader("Content-Type", "application/json");
    if (url.pathname === "/api/v1/pedidos") {
      return res.end(JSON.stringify({
        data: [pedidoRevenda, pedidoProducao],
        meta: { total: 2, limit: 20, offset: 0 },
      }));
    }
    if (url.pathname === "/api/v1/pedidos/ped-rev-001") {
      if (delayDetailGet) await new Promise((r) => setTimeout(r, 180));
      return res.end(JSON.stringify({ data: pedidoRevenda }));
    }
    if (url.pathname === "/api/v1/pedidos/ped-prod-002") {
      return res.end(JSON.stringify({ data: pedidoProducao }));
    }
    if (url.pathname.endsWith("/historico")) {
      return res.end(JSON.stringify({ data: [] }));
    }
    if (url.pathname === "/api/v1/pedidos/ped-rev-001/titulos") {
      if (titulosMode === "404") {
        res.statusCode = 404;
        return res.end(JSON.stringify({ error: { code: "TITULO_NAO_ENCONTRADO" } }));
      }
      if (titulosMode === "quitado") {
        return res.end(JSON.stringify({
          data: [{ pedido_id: "ped-rev-001", parcela: 1, data_vencimento: "2026-12-28", valor: "420.50", valor_recebido: "420.50", saldo: "0.00" }],
        }));
      }
    }
    if (url.pathname === "/api/v1/comercial/masters") {
      return res.end(JSON.stringify({
        data: {
          clientesEmpresa: [
            { id: "ce-01", cliente_id: "cli-01", codigo_cliente: "CLI-01" },
            { id: "ce-02", cliente_id: "cli-02", codigo_cliente: "CLI-02" },
          ],
          clientes: [
            { id: "cli-01", codigo: "CLI-01", nome: "Cliente Revenda Sintético", cidade: "São Paulo" },
            { id: "cli-02", codigo: "CLI-02", nome: "Cliente Produção Sintético", cidade: "Campinas" },
          ],
          condicoes: [{ id: "cp-30", codigo: "30D", nome: "30 dias" }],
          produtos: [],
          unidades: [],
          tabelas: [],
        },
      }));
    }
    return res.end(JSON.stringify({ data: [], meta: { total: 0 } }));
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const profile = await mkdtemp(join(tmpdir(), "erp-shell360-mounted-"));
  const child = spawn(
    binary,
    ["--headless", "--no-first-run", "--no-sandbox", "--user-data-dir=" + profile, `http://127.0.0.1:${server.address().port}/`],
    { stdio: "ignore", windowsHide: true },
  );
  child.once("error", (err) => finish({ error: err.code }));
  const timer = setTimeout(() => finish({ error: "SHELL_360_MOUNTED_TIMEOUT" }), 30000);
  try {
    const payload = await result;
    assert.equal(payload.error, null, `Chrome shell 360 error: ${payload.error}`);
    const { out } = payload;

    // 1) Fluxo PRODUCAO: fila pendencias + detalhe com codigo, cliente, empresa, motivo, responsavel, etapa e proxima acao
    assert.equal(out.prodShell.compact.fluxoTipo, "producao");
    assert.ok(out.prodShell.etapaPendencia.codigo, "pendencia producao deve trazer codigo do documento");
    assert.ok(out.prodShell.etapaPendencia.empresa, "pendencia producao deve trazer empresa responsavel");
    assert.equal(out.prodShell.etapaPendencia.etapa, "Produção");
    assert.equal(out.prodShell.etapaPendencia.responsavel, "Vendedor Produção Sintético");
    assert.ok(out.prodShell.etapaPendencia.motivo, "pendencia producao deve trazer motivo");
    assert.match(out.prodShell.etapaPendencia.text, /Vendedor Produção Sintético/);
    assert.match(out.prodShell.etapaPendencia.text, /Emp\.:/);
    assert.match(out.prodShell.etapaPendencia.text, /Abrir Produção|Acompanhar Produção/);
    assert.equal(out.prodDetail.detail.fluxoTipo, "producao");
    assert.equal(out.prodDetail.detail.responsavel, "Vendedor Produção Sintético");
    assert.ok(out.prodDetail.detail.motivo, "detalhe producao deve trazer motivo");
    assert.match(out.prodDetail.detail.headerText, /Com Produção/);
    assert.match(out.prodDetail.detail.headerText, /Responsável: Vendedor Produção Sintético/);
    assert.match(out.prodDetail.detail.proximaAcaoText, /Abrir Produção|Acompanhar Produção/);

    assert.ok(out.pendenciasFilteredProdAreas.length > 0 && out.pendenciasFilteredProdAreas.every((a) => a === "Produção"));
    assert.ok(out.pendenciasFilteredFinAreas.length > 0 && out.pendenciasFilteredFinAreas.every((a) => a === "Financeiro"));
    assert.equal(out.detailStillOpenAfterChildEscape, true, "1o Escape deve fechar apenas o dialogo filho mantendo detalhe aberto");
    assert.equal(out.prodFocusRestored, "ped-prod-002");

    // 2) Fluxo REVENDA com parcela planejada SEM titulo (404): NUNCA aparece como quitada/concluida!
    assert.equal(out.revShellBeforeTitulos.compact.fluxoTipo, "revenda");
    assert.equal(out.revShellBeforeTitulos.compact.producaoStatus, "nao_aplicavel");
    assert.notEqual(out.revShellBeforeTitulos.compact.financeiroEstado, "quitado");
    assert.notEqual(out.revShellBeforeTitulos.compact.estadoOperacional, "concluido");

    assert.equal(out.revDetail404.detail.financeiroEstado, "parcela_planejada");
    assert.equal(out.revDetail404.detail.estadoOperacional, "em_andamento");
    assert.equal(out.revDetail404.detail.responsavel, "Vendedor Revenda Sintético");
    assert.match(out.revDetail404.detail.motivo || "", /parcela(?:s)? planejada(?:s)?.*sem título oficial/i);
    assert.match(out.revDetail404.detail.proximaAcaoText, /Gerar\/Consultar Títulos no Financeiro/i);
    // Propagacao do 404 tambem para o shell (Bugbot #1): jamais quitado na fila nem no shell compacto
    assert.equal(out.revDetail404.compact.financeiroEstado, "parcela_planejada");
    assert.equal(out.revDetail404.etapaPendencia.etapa, "Títulos / Recebimentos");
    assert.equal(out.revDetail404.etapaPendencia.responsavel, "Vendedor Revenda Sintético");

    // 3) Quando backend confirma 200 titulo quitado -> propaga do detalhe ATE o shell e persiste apos fechar o modal
    assert.equal(out.revDetailQuitadoPropagated.detail.financeiroEstado, "quitado");
    assert.equal(out.revDetailQuitadoPropagated.detail.estadoOperacional, "concluido");
    assert.equal(out.revDetailQuitadoPropagated.compact.financeiroEstado, "quitado");
    assert.equal(out.revDetailQuitadoPropagated.compact.estadoOperacional, "concluido");
    assert.equal(out.revShellAfterClose.compact.financeiroEstado, "quitado");
    assert.equal(out.revFocusRestored, "ped-rev-001");

    // 3b) Reabrir o detalhe descarta cache financeiro do shell junto ao detalhe (sem divergência quitado vs parcela_planejada)
    assert.equal(out.revReopenSync.detail.financeiroEstado, "parcela_planejada");
    assert.equal(out.revReopenSync.compact.financeiroEstado, "parcela_planejada");

    // 3c) Troca de situação (epoch bump) durante api.get em voo não ressuscita seleção limpa no shell
    assert.equal(out.afterStaleDetailGet.clickedSituacao, true, "botão de situação deve existir e ser clicado");
    assert.equal(out.afterStaleDetailGet.compact, null, "api.get tardio não pode ressuscitar seleção limpa após epoch bump");

    // 4) Troca de contexto HTTP (Empresa -> Grupo e CPA -> 3Z) purga selecao e snapshot financeiro fail-closed
    assert.equal(out.afterGrupoSwitch.compact, null);
    assert.equal(out.afterContextChange.compact, null);

    t.diagnostic("Mounted Chrome CentralVendas360Shell full Revenda + Producao + Bugbot #1 propagation passed");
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

test("Chrome real: PedidoTitulosHttp (modalidade, boleto/cartao aberto, parcial, quitacao, estorno, planejamento, indisponivel) + Comercial 360 em tela pequena (390px), teclado, Esc e retorno com filtros/foco/posicao", { timeout: 35000 }, async (t) => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), "Chrome existente necessario");

  const bundle = await build({
    stdin: {
      loader: "jsx",
      resolveDir: process.cwd(),
      contents: `
        import React, { useState } from "react";
        import { createRoot } from "react-dom/client";
        import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
        import { MemoryRouter } from "react-router-dom";
        import PedidoTitulosHttp from "@/components/comercial/pedido/PedidoTitulosHttp";
        import CentralVendas360Shell from "@/components/comercial/CentralVendas360Shell";

        const GRP = "grp-cpa";
        const EMP_CPA = "emp-cpa";
        const PED_FIN = {
          id: "ped-fin-modalidades",
          numero_pedido: "PED-MOD-2026",
          cliente_id: "cli-1",
          cliente_nome: "Cliente Sintetico Modalidades",
          condicao_pagamento_id: "cp-30-60",
          forma_pagamento: "Boleto",
          status: "FINALIZADO",
          valor_total: 2500.00,
          group_id: GRP,
          empresa_id: EMP_CPA,
          parcelas: [{ numero_parcela: 1, valor: 1250 }, { numero_parcela: 2, valor: 1250 }],
        };

        const PEDIDOS_LISTA = Array.from({ length: 18 }, (_, idx) => ({
          id: "ped-mob-" + (idx + 1),
          numero: "PED-M" + String(idx + 1).padStart(3, "0"),
          cliente_id: "cli-m-" + (idx + 1),
          cliente_nome: idx === 11 ? "Obra Mobile Especial" : "Cliente Mobile " + (idx + 1),
          vendedor_nome: "Equipe Mobile",
          status: idx === 11 ? "EM_PRODUCAO" : "APROVADO",
          data_pedido: "2026-11-28",
          valor_total: 1000 + idx * 50,
          group_id: GRP,
          empresa_id: EMP_CPA,
          itens: [{ id: "it-" + idx, requer_producao: idx === 11, descricao: "Item " + idx }],
        }));

        let nextTitulosMode = "planejado";
        window.__setTitulosMode = (m) => { nextTitulosMode = m; };

        class EB extends React.Component {
          constructor(p) { super(p); this.state = { err: null }; }
          static getDerivedStateFromError(err) { return { err }; }
          render() { return this.state.err ? <pre data-eb="1">{String(this.state.err?.stack || this.state.err)}</pre> : this.props.children; }
        }

        function App() {
          const [view, setView] = useState("titulos");
          const [snap, setSnap] = useState(null);
          window.__setView = setView;
          window.__getSnap = () => snap;
          return (
            <EB>
            <div className="w-full">
              {view === "titulos" ? (
                <PedidoTitulosHttp pedido={PED_FIN} onTitulosStateChange={setSnap} />
              ) : (
                <div data-mobile-viewport="390" style={{ width: 390, height: 844, overflow: "auto" }}>
                  <CentralVendas360Shell
                    groupId={GRP}
                    empresaId={EMP_CPA}
                    actorId="act-1"
                    actorEmail="operador@sintetico.local"
                    sessionToken="tok-fin"
                    hasPermission={() => true}
                    filterInContext={async () => []}
                    empresaAtual={{ id: EMP_CPA, group_id: GRP, nome_fantasia: "CPA Matriz" }}
                    empresas={[
                      { id: EMP_CPA, group_id: GRP, nome_fantasia: "CPA Matriz" },
                      { id: "emp-3z", group_id: GRP, nome_fantasia: "3Z Filial" },
                    ]}
                  />
                </div>
              )}
            </div>
            </EB>
          );
        }

        const origFetch = window.fetch.bind(window);
        window.fetch = async (input, init = {}) => {
          const url = typeof input === "string" ? input : (input?.url || String(input));
          if (url.includes("/titulos")) {
            if (url.includes("ped-mob-")) {
              return new Response(JSON.stringify({ data: [] }), { status: 200, headers: { "Content-Type": "application/json" } });
            }
            if (nextTitulosMode === "planejado") {
              return new Response(JSON.stringify({ error: { code: "TITULO_NAO_ENCONTRADO", message: "Sem títulos" } }), { status: 404, headers: { "Content-Type": "application/json" } });
            }
            if (nextTitulosMode === "estados_mistos") {
              return new Response(JSON.stringify({
                data: [
                  { pedido_id: PED_FIN.id, parcela: 1, modalidade: "Boleto", data_vencimento: "2026-12-10", valor: "500.00", valor_recebido: "0.00", saldo: "500.00" },
                  { pedido_id: PED_FIN.id, parcela: 2, forma_pagamento: "Cartão de crédito", data_vencimento: "2026-12-15", valor: "500.00", valor_recebido: "0.00", saldo: "500.00" },
                  { pedido_id: PED_FIN.id, parcela: 3, modalidade: "PIX", data_vencimento: "2026-12-20", valor: "500.00", valor_recebido: "200.00", saldo: "300.00" },
                  { pedido_id: PED_FIN.id, parcela: 4, modalidade: "Boleto", data_vencimento: "2026-12-25", valor: "500.000000", valor_recebido: "500.000000", saldo: "0.000000" },
                  { pedido_id: PED_FIN.id, parcela: 5, data_vencimento: "2026-12-30", valor: "500.00", valor_recebido: "0.00", saldo: "500.00", estornado: true },
                ],
              }), { status: 200, headers: { "Content-Type": "application/json" } });
            }
            if (nextTitulosMode === "outro_pedido") {
              return new Response(JSON.stringify({
                data: [
                  { pedido_id: "ped-OUTRO-999", parcela: 1, modalidade: "Boleto", data_vencimento: "2026-12-10", valor: "500.00", valor_recebido: "0.00", saldo: "500.00" },
                ],
              }), { status: 200, headers: { "Content-Type": "application/json" } });
            }
            if (nextTitulosMode === "duplicada") {
              return new Response(JSON.stringify({
                data: [
                  { pedido_id: PED_FIN.id, parcela: 1, valor: "250.00", valor_recebido: "0.00", saldo: "250.00" },
                  { pedido_id: PED_FIN.id, parcela: 1, valor: "250.00", valor_recebido: "0.00", saldo: "250.00" },
                ],
              }), { status: 200, headers: { "Content-Type": "application/json" } });
            }
            if (nextTitulosMode === "campos_nulos") {
              return new Response(JSON.stringify({
                data: [
                  { pedido_id: PED_FIN.id, parcela: 1, data_vencimento: "2026-12-10", valor: "500.00", valor_recebido: null, saldo: null },
                ],
              }), { status: 200, headers: { "Content-Type": "application/json" } });
            }
          }
          if (url.includes("/api/v1/pedidos/ped-mob-")) {
            const id = url.split("/api/v1/pedidos/")[1].split("?")[0];
            const found = PEDIDOS_LISTA.find((p) => p.id === id) || PEDIDOS_LISTA[0];
            return new Response(JSON.stringify({ data: found }), { status: 200, headers: { "Content-Type": "application/json" } });
          }
          if (url.includes("/api/v1/pedidos")) {
            return new Response(JSON.stringify({
              data: PEDIDOS_LISTA,
              meta: { total: PEDIDOS_LISTA.length, page: 1, page_size: 20 },
            }), { status: 200, headers: { "Content-Type": "application/json" } });
          }
          if (url.includes("/api/v1/orcamentos")) {
            return new Response(JSON.stringify({
              data: [],
              meta: { total: 0, page: 1, page_size: 20 },
            }), { status: 200, headers: { "Content-Type": "application/json" } });
          }
          return origFetch(input, init);
        };

        const rootEl = document.getElementById("root");
        const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        createRoot(rootEl).render(
          <MemoryRouter initialEntries={["/Comercial"]}>
            <QueryClientProvider client={qc}>
              <App />
            </QueryClientProvider>
          </MemoryRouter>,
        );

        const wait = async (fn, label, timeoutMs = 4000) => {
          const start = Date.now();
          while (Date.now() - start < timeoutMs) {
            const v = fn();
            if (v) return v;
            await new Promise((r) => setTimeout(r, 25));
          }
          throw new Error("TIMEOUT:" + label + " | text=" + (document.body.textContent || "").slice(0, 400));
        };

        const clickConsultar = async () => {
          const btn = await wait(
            () => Array.from(document.querySelectorAll("button")).find((b) => (b.textContent || "").includes("Consultar títulos") && !b.disabled),
            "consultar titulos button",
          );
          btn.click();
        };

        async function run() {
          const out = {};

          // 1) Planejamento financeiro (404 + parcelas planejadas)
          window.__setTitulosMode("planejado");
          await clickConsultar();
          await wait(() => Boolean(document.querySelector('[data-titulos-planejamento="true"]')), "planejamento financeiro");
          out.planejamentoEstado = document.querySelector('[aria-label="Títulos do pedido"]')?.getAttribute("data-titulos-estado");

          // 2) Todos os estados distintos na tabela oficial (Boleto aberto, Cartao aberto, Baixa parcial, Quitacao, Estorno + modalidade ausente)
          window.__setTitulosMode("estados_mistos");
          await clickConsultar();
          await wait(() => document.querySelectorAll('tbody tr').length === 5, "5 parcelas renderizadas");
          out.estadosRenderizados = Array.from(document.querySelectorAll('[data-titulo-estado]')).map((el) => ({
            estado: el.getAttribute("data-titulo-estado"),
            label: el.textContent?.trim(),
          }));
          out.headers = Array.from(document.querySelectorAll("thead th")).map((th) => th.textContent?.trim());
          out.hasModalidadeNote = Boolean(document.querySelector('[data-titulos-contrato-nota="modalidade"]'));
          // Estornado (parcela 5) e Quitado (parcela 4) NAO aparecem no select de baixa!
          const baixaSelect = document.querySelector('select');
          out.parcelasAptasBaixa = Array.from(baixaSelect?.querySelectorAll("option") || []).map((o) => o.value).filter(Boolean);

          // 3) Rejeicoes fail-closed: titulo de outro pedido, parcela duplicada, campos nulos
          window.__setTitulosMode("outro_pedido");
          await clickConsultar();
          const alertOutro = await wait(() => document.querySelector('[role="alert"]'), "outro pedido alert");
          out.outroPedidoAlert = alertOutro.textContent;
          out.outroPedidoEstado = document.querySelector('[aria-label="Títulos do pedido"]')?.getAttribute("data-titulos-estado");

          window.__setTitulosMode("duplicada");
          await clickConsultar();
          await wait(() => (document.querySelector('[role="alert"]')?.textContent || "").includes("duplicadas"), "duplicada alert");
          out.duplicadaRejeitada = true;

          window.__setTitulosMode("campos_nulos");
          await clickConsultar();
          await wait(() => Boolean(document.querySelector('[data-titulo-estado="indisponivel"]')), "campos nulos indisponivel");
          out.camposNulosIndisponivel = document.querySelector('[aria-label="Títulos do pedido"]')?.getAttribute("data-titulos-estado") === "indisponivel";

          // 4) Comercial 360 em tela pequena (390px): busca, scroll, abertura por teclado, Esc fecha e restaura filtro/foco/posicao
          window.__setView("shell");
          const abaPedidos = await wait(() => document.querySelector("[data-action='central360-situacao-PRODUCAO']"), "aba pedidos mobile");
          abaPedidos.click();
          const searchInput = await wait(
            () => document.querySelector('input[aria-label="Pesquisa universal da Central por código e nome"]'),
            "central search mobile",
          );
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
          setter.call(searchInput, "Obra Mobile 12");
          searchInput.dispatchEvent(new Event("input", { bubbles: true }));
          const targetRow = await wait(() => document.querySelector('[data-row-id="ped-mob-12"]'), "row mobile filtered");
          targetRow.focus();
          targetRow.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
          await wait(() => Boolean(document.querySelector('[role="dialog"] [data-block="central360-timeline-fluxo"]')), "detalhe aberto por Enter");

          // Fechar com Esc
          window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
          await wait(() => !document.querySelector('[role="dialog"] [data-block="central360-timeline-fluxo"]'), "detalhe fechado por Esc");
          await new Promise((r) => setTimeout(r, 120));

          out.mobile360 = {
            viewportWidth: window.innerWidth,
            containerWidth: Math.round(document.querySelector('[data-mobile-viewport="390"]')?.getBoundingClientRect?.().width || 0),
            filterPreservedAfterEsc: document.querySelector('input[aria-label="Pesquisa universal da Central por código e nome"]')?.value === "Obra Mobile 12",
            focusRestoredId: document.activeElement?.getAttribute?.("data-row-id") || null,
          };

          return out;
        }

        run()
          .then((res) => origFetch("/result", { method: "POST", body: JSON.stringify(res) }))
          .catch((err) => origFetch("/result", { method: "POST", body: JSON.stringify({ error: String(err?.stack || err) }) }));
      `,
    },
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    define: { "import.meta.env": '{"VITE_ERP_API_SAME_ORIGIN":"true"}' },
    plugins: [
      {
        name: "fin-modalidades-mobile-mocks",
        setup(b) {
          const modules = {
            session: `
              export const HTTP_CONTEXT_CHANGED = "erp-http-context-changed";
              export const subscribeErpHttpContext = (listener) => {
                window.addEventListener(HTTP_CONTEXT_CHANGED, listener);
                return () => window.removeEventListener(HTTP_CONTEXT_CHANGED, listener);
              };
              const sess = { token: "tok-fin", actorId: "act-1", groupId: "grp-cpa", empresaId: "emp-cpa" };
              export const readErpHttpSession = () => sess;
              export const getErpHttpSession = () => sess;
            `,
            perms: `
              export default function usePermissions() {
                return {
                  isLoading: false,
                  isAdmin: () => true,
                  hasPermission: () => true,
                  hasPermissionKey: () => true,
                };
              }
            `,
            contexto: `
              export const useContextoVisual = () => ({
                contexto: "empresa",
                estaNoGrupo: false,
                grupoAtual: { id: "grp-cpa", nome_do_grupo: "Grupo CPA" },
                empresaAtual: { id: "emp-cpa", group_id: "grp-cpa", nome_fantasia: "CPA Matriz" },
                empresasDoGrupo: [{ id: "emp-cpa", group_id: "grp-cpa", nome_fantasia: "CPA Matriz" }],
                selecionarEmpresa: () => {},
              });
              export default useContextoVisual;
            `,
            win: `export const useWindow = () => ({ openWindow: () => {}, closeWindow: () => {} });`,
            user: `export const useUser = () => ({ user: { id: "act-1", full_name: "Operador Sintético" } });`,
          };
          b.onResolve({ filter: /^@\// }, (args) => {
            const rel = args.path.slice(2);
            if (rel === "api/erpHttpSession") return { namespace: "fm-mock", path: "session" };
            if (rel === "components/lib/usePermissions") return { namespace: "fm-mock", path: "perms" };
            if (rel === "components/lib/useContextoVisual") return { namespace: "fm-mock", path: "contexto" };
            if (rel === "components/lib/useWindow") return { namespace: "fm-mock", path: "win" };
            if (rel === "components/lib/UserContext") return { namespace: "fm-mock", path: "user" };
            return null;
          });
          b.onLoad({ filter: /.*/, namespace: "fm-mock" }, ({ path }) => ({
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
      res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script src="/bundle.js"></script>');
    }
  });

  const profile = await mkdtemp(join(tmpdir(), "erp-fin-mob-browser-"));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const child = spawn(
    binary,
    ["--headless", "--disable-gpu", "--no-sandbox", "--window-size=390,844", "--no-first-run", "--no-default-browser-check", `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}`],
    { stdio: "ignore", windowsHide: true },
  );
  child.on("error", (error) => finish({ error: error.code }));
  const timer = setTimeout(() => finish({ error: "FIN_MOBILE_BROWSER_TIMEOUT" }), 30000);

  try {
    const out = await report;
    assert.equal(out.error, undefined, JSON.stringify(out));
    assert.equal(out.planejamentoEstado, "planejado");
    assert.deepEqual(out.headers, ["Parcela", "Modalidade", "Situação", "Vencimento", "Valor original", "Valor recebido", "Saldo"]);
    assert.deepEqual(
      out.estadosRenderizados.map((e) => e.estado),
      ["boleto_aberto", "cartao_aberto", "baixa_parcial", "quitado", "estornado"],
    );
    assert.equal(out.hasModalidadeNote, true);
    assert.deepEqual(out.parcelasAptasBaixa, ["1", "2", "3"], "Estornado (5) e Quitado (4) nao podem aceitar baixa");
    assert.match(out.outroPedidoAlert, /pedido_id divergente/i);
    assert.equal(out.outroPedidoEstado, "indisponivel");
    assert.equal(out.duplicadaRejeitada, true);
    assert.equal(out.camposNulosIndisponivel, true);
    assert.ok(out.mobile360.viewportWidth <= 500, "Chrome headless narrow viewport <= 500px");
    assert.equal(out.mobile360.containerWidth, 390, "Container mobile montado em 390px");
    assert.equal(out.mobile360.filterPreservedAfterEsc, true);
    assert.equal(out.mobile360.focusRestoredId, "ped-mob-12");

    t.diagnostic("Mounted Chrome PedidoTitulosHttp financial states + Comercial 360 mobile 390px keyboard/Esc/focus passed");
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
