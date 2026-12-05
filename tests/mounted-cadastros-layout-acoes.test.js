import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync, readdirSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import * as esbuild from "esbuild";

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

test("Chrome montado: Layout + AcoesRapidasGlobal + Cadastros Gerais + PaginationControls (entrada limpa, sob demanda, teclado, loading)", { timeout: 30000 }, async (t) => {
  const binary = resolveChromeBinary();
  if (!binary || !existsSync(binary)) {
    t.skip("Chromium/Chrome indisponível neste ambiente");
    return;
  }

  const bundle = await esbuild.build({
    stdin: {
      resolveDir: process.cwd(),
      loader: "jsx",
      contents: `
        import React, { useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import { MemoryRouter } from 'react-router-dom';
        import Cadastros from '@/pages/Cadastros';
        import AcoesRapidasGlobal from '@/components/AcoesRapidasGlobal';
        import PaginationControls from '@/components/ui/PaginationControls';
        import { __getCalls, __setDeferredCliente, __resetMock } from '@/components/lib/useContextoVisual';

        const rootEl = document.getElementById('root');
        const root = createRoot(rootEl);

        function LayoutShellHarness() {
          const [page, setPage] = useState(1);
          const [pagLoading, setPagLoading] = useState(false);
          window.__setPagLoading = setPagLoading;
          return (
            <div className="w-full h-full flex flex-col" data-block="layout-shell-cadastros">
              <header className="flex items-center justify-between p-2 border-b bg-white" data-block="layout-topbar">
                <span>ERP Zuccaro Sintético</span>
                <AcoesRapidasGlobal />
              </header>
              <main className="flex-1">
                <Cadastros />
              </main>
              <footer>
                <PaginationControls
                  currentPage={page}
                  totalItems={120}
                  itemsPerPage={20}
                  onPageChange={setPage}
                  onItemsPerPageChange={() => {}}
                  isLoading={pagLoading}
                />
              </footer>
            </div>
          );
        }

        const errors = [];
        window.addEventListener('error', (e) => errors.push(String(e?.message || e)));
        window.addEventListener('unhandledrejection', (e) => errors.push(String(e?.reason || e)));

        const wait = async (fn, label, timeoutMs = 4000) => {
          const start = Date.now();
          while (Date.now() - start < timeoutMs) {
            if (fn()) return;
            await new Promise((r) => setTimeout(r, 25));
          }
          throw new Error('TIMEOUT:' + label + ' | errors=' + JSON.stringify(errors) + ' | text=' + (rootEl.textContent || '').slice(0, 300));
        };

        async function run() {
          const results = {};
          __resetMock();
          const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
          const openStartedAt = performance.now();
          root.render(
            <MemoryRouter initialEntries={['/Cadastros']}>
              <QueryClientProvider client={qc}>
                <LayoutShellHarness />
              </QueryClientProvider>
            </MemoryRouter>
          );

          await wait(() => Boolean(rootEl.querySelector('[data-cadastros-status-bar="true"]')), 'cadastros montado');
          results.openTimingMs = Math.round(performance.now() - openStartedAt);
          await new Promise((r) => setTimeout(r, 80));

          // 1) Entrada limpa: selecao vazia, 0 chamadas de listagem (Cliente ou contagens) antes do clique
          results.initialEntry = {
            selectionState: rootEl.querySelector('[data-cadastros-selection-state]')?.getAttribute('data-cadastros-selection-state'),
            callsBeforeClick: __getCalls().slice(),
            expandedBlocks: rootEl.querySelectorAll('[data-cadastros-tile="true"][aria-expanded="true"]').length,
          };

          // 2) Atalho '/' foca a busca, busca sem resultado mostra estado vazio e 'Escape' restaura
          document.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }));
          await new Promise((r) => setTimeout(r, 30));
          const searchInput = rootEl.querySelector('input[type="text"], input[type="search"]');
          const focusedBySlash = document.activeElement === searchInput;

          const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          nativeSetter.call(searchInput, 'termo-inexistente-999');
          searchInput.dispatchEvent(new Event('input', { bubbles: true }));
          await wait(() => (rootEl.textContent || '').includes('Nenhum cadastro encontrado'), 'busca sem resultado cadastros');
          const hadEmptySearch = (rootEl.textContent || '').includes('Nenhum cadastro encontrado');

          searchInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          await wait(() => searchInput.value === '', 'escape limpa busca');

          // Navegacao por teclado no primeiro bloco (Enter expande, Enter fecha, Enter reabre) — ainda ZERO consultas de lista antes de escolher entidade!
          const firstTile = rootEl.querySelector('[data-cadastros-tile="true"]');
          firstTile.focus();
          firstTile.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
          await wait(() => firstTile.getAttribute('aria-expanded') === 'true', 'bloco expandido por teclado');
          const callsAfterExpandBlock = __getCalls().slice();
          // Fechar e reabrir o bloco por teclado
          firstTile.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
          await wait(() => firstTile.getAttribute('aria-expanded') === 'false', 'bloco fechado por teclado');
          firstTile.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
          await wait(() => firstTile.getAttribute('aria-expanded') === 'true', 'bloco reaberto por teclado');

          results.keyboardAndSearch = {
            focusedBySlash,
            hadEmptySearch,
            clearedByEscape: searchInput.value === '',
            expandedByKeyboard: firstTile.getAttribute('aria-expanded') === 'true',
            callsAfterExpandBlock,
          };

          // 3) AcoesRapidasGlobal no Layout: abre menu -> dispara consulta de Cliente sob demanda + loading visual
          let resolveClientes;
          const deferredClientes = new Promise((resolve) => { resolveClientes = resolve; });
          __setDeferredCliente(deferredClientes);

          const quickBtn = rootEl.querySelector('[data-action="acoes-rapidas-novo"]');
          quickBtn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' }));
          quickBtn.click();

          await wait(() => Boolean(document.querySelector('[data-acoes-rapidas-status="loading"]')), 'acoes rapidas loading clientes');
          const loadingText = document.querySelector('[data-acoes-rapidas-status="loading"]')?.textContent || '';
          const callsAfterOpen = __getCalls().slice();

          resolveClientes([{ id: 'cli-1', nome: 'Cliente Sintetico A' }]);
          await wait(() => !document.querySelector('[data-acoes-rapidas-status="loading"]'), 'acoes rapidas clientes prontos');

          results.acoesRapidas = {
            loadingText,
            callsAfterOpen,
            readyState: document.querySelector('[data-acoes-rapidas-clientes-state]')?.getAttribute('data-acoes-rapidas-clientes-state'),
          };

          // 4) PaginationControls: estado visual de carregamento + aria-busy + navegacao
          window.__setPagLoading(true);
          await wait(() => rootEl.querySelector('[data-pagination-loading="true"]') !== null, 'paginacao loading');
          const pagLoadingStatus = rootEl.querySelector('[data-pagination-status="loading"]')?.textContent || '';
          const pagAriaBusy = rootEl.querySelector('[role="navigation"]')?.getAttribute('aria-busy');
          window.__setPagLoading(false);
          await wait(() => rootEl.querySelector('[data-pagination-loading="false"]') !== null, 'paginacao idle');

          const nextBtn = rootEl.querySelector('button[aria-label="Próxima página"]');
          nextBtn.click();
          await wait(() => (rootEl.querySelector('[role="navigation"]')?.textContent || '').includes('Página 2 de 6'), 'paginacao pagina 2');

          results.pagination = {
            pagLoadingStatus,
            pagAriaBusy,
            pageTextAfterNext: rootEl.querySelector('[role="navigation"]')?.textContent || '',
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
        name: "cadastros-layout-mocks",
        setup(b) {
          const modules = {
            context: `
              let calls = [];
              let deferredCliente = null;
              export const __getCalls = () => calls;
              export const __setDeferredCliente = (p) => { deferredCliente = p; };
              export const __resetMock = () => { calls = []; deferredCliente = null; };
              export const useContextoVisual = () => ({
                contexto: 'empresa',
                estaNoGrupo: false,
                grupoAtual: { id: 'grp-cpa', nome_do_grupo: 'Grupo CPA' },
                empresaAtual: { id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' },
                empresasDoGrupo: [{ id: 'emp-cpa', group_id: 'grp-cpa', nome_fantasia: 'CPA Matriz' }],
                createInContext: async () => ({ id: 'new-1' }),
                filterInContext: async (entityName) => {
                  calls.push(entityName);
                  if (entityName === 'Cliente' && deferredCliente) {
                    return await deferredCliente;
                  }
                  return [];
                },
              });
              export default useContextoVisual;
            `,
            countsHook: `
              import { __getCalls } from '@/components/lib/useContextoVisual';
              export default function useCadastrosAllCounts(activeBlocks = []) {
                if (Array.isArray(activeBlocks) && activeBlocks.length > 0) {
                  __getCalls().push('COUNTS:' + activeBlocks.join(','));
                }
                return {
                  counts: {},
                  totals: { bloco1: null, bloco2: null, bloco3: null, bloco4: null, bloco5: null, bloco6: null },
                  isLoading: false,
                  countsUnavailable: false,
                  countsPartial: false,
                  missing: [],
                };
              }
            `,
            permissions: `
              export default function usePermissions() {
                return {
                  user: { id: 'actor-cad-1', full_name: 'Operador Cadastros' },
                  isLoading: false,
                  isAdmin: () => true,
                  hasPermission: () => true,
                  hasPermissionKey: () => true,
                };
              }
            `,
            user: `export const useUser = () => ({ user: { id: 'actor-cad-1', full_name: 'Operador Cadastros' } });`,
            windowManager: `
              export const useWindow = () => ({ windows: [], activeWindowId: null, openWindow: () => {}, closeWindow: () => {} });
              export const useWindowManager = useWindow;
            `,
            base44: `export const isHttpBackendMode = false; export const base44 = {};`,
            httpSession: `export const readErpHttpSession = () => ({ token: 'tok-synthetic', actorId: 'actor-cad-1' });`,
            httpApi: `export const central360SessionKey = (t) => t || 'local';`,
            noopComp: `import React from 'react'; export default function Noop() { return null; }`,
            blockComp: `import React from 'react'; export default function BlockMock({ searchTerm }) { return <div data-block-mock="true">{searchTerm || 'ok'}</div>; }`,
            toast: `export const useToast = () => ({ toast: () => {} }); export const toast = { error: () => {}, success: () => {} };`,
          };

          b.onResolve({ filter: /^@\// }, (args) => {
            const rel = args.path.slice(2);
            if (rel === "components/lib/useContextoVisual") return { namespace: "cl-mock", path: "context" };
            if (rel === "components/cadastros/hooks/useCadastrosAllCounts") return { namespace: "cl-mock", path: "countsHook" };
            if (rel === "components/lib/usePermissions") return { namespace: "cl-mock", path: "permissions" };
            if (rel === "components/lib/UserContext") return { namespace: "cl-mock", path: "user" };
            if (rel === "components/lib/useWindow" || rel === "components/lib/WindowManager") return { namespace: "cl-mock", path: "windowManager" };
            if (rel === "api/base44Client") return { namespace: "cl-mock", path: "base44" };
            if (rel === "api/erpHttpSession") return { namespace: "cl-mock", path: "httpSession" };
            if (rel === "api/httpApiClient") return { namespace: "cl-mock", path: "httpApi" };
            if (rel === "components/ui/use-toast") return { namespace: "cl-mock", path: "toast" };
            if (rel.startsWith("components/cadastros/blocks/Bloco")) return { namespace: "cl-mock", path: "blockComp" };
            if (
              rel.includes("CadastroClienteCompleto")
              || rel.includes("CadastroFornecedorCompleto")
              || rel.includes("ProdutoFormV22_Completo")
              || rel.includes("TabelaPrecoFormCompleto")
              || rel.includes("PedidoFormCompleto")
              || rel.includes("ContaReceberForm")
              || rel.includes("ContaPagarForm")
              || rel.includes("OportunidadeForm")
              || rel.includes("EventoForm")
              || rel.includes("ExternalAppsHub")
            ) {
              return { namespace: "cl-mock", path: "noopComp" };
            }
            return null;
          });

          b.onResolve({ filter: /usePermissions|GerenciadorJanelas/ }, (args) => {
            if (args.path.includes("usePermissions")) return { namespace: "cl-mock", path: "permissions" };
            if (args.path.includes("GerenciadorJanelas")) return { namespace: "cl-mock", path: "noopComp" };
            return null;
          });

          b.onLoad({ filter: /.*/, namespace: "cl-mock" }, ({ path }) => ({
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

  const profile = await mkdtemp(join(tmpdir(), "erp-cl-browser-"));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const child = spawn(
    binary,
    ["--headless", "--disable-gpu", "--no-first-run", "--no-default-browser-check", `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}`],
    { stdio: "ignore", windowsHide: true },
  );
  child.on("error", (error) => finish({ error: error.code }));
  const timer = setTimeout(() => finish({ error: "CADASTROS_LAYOUT_BROWSER_TIMEOUT" }), 25000);

  try {
    const res = await report;
    assert.equal(res.error, undefined, JSON.stringify(res));

    // 1) Entrada limpa: selecao vazia, 0 blocos expandidos, 0 consultas antes do clique
    assert.equal(res.initialEntry.selectionState, "vazio");
    assert.equal(res.initialEntry.expandedBlocks, 0);
    assert.deepEqual(res.initialEntry.callsBeforeClick, []);
    assert.equal(typeof res.openTimingMs, "number");
    assert.ok(res.openTimingMs >= 0 && res.openTimingMs < 15000, `tempo de abertura Cadastros fora da faixa: ${res.openTimingMs}ms`);
    t.diagnostic(`Cadastros Gerais openTimingMs=${res.openTimingMs}`);

    // 2) Foco '/', busca sem resultado, Escape restaura, teclado expande/fecha/reabre bloco mantendo 0 consultas de lista
    assert.equal(res.keyboardAndSearch.focusedBySlash, true);
    assert.equal(res.keyboardAndSearch.hadEmptySearch, true);
    assert.equal(res.keyboardAndSearch.clearedByEscape, true);
    assert.equal(res.keyboardAndSearch.expandedByKeyboard, true);
    assert.deepEqual(res.keyboardAndSearch.callsAfterExpandBlock, []);

    // 3) AcoesRapidasGlobal carrega Cliente apenas apos clique, com indicacao visual de carregamento
    assert.match(res.acoesRapidas.loadingText, /Carregando clientes/);
    assert.ok(res.acoesRapidas.callsAfterOpen.includes("Cliente"));
    assert.equal(res.acoesRapidas.readyState, "ready");

    // 4) PaginationControls exibe loading visual, aria-busy e navega entre paginas
    assert.match(res.pagination.pagLoadingStatus, /Carregando/);
    assert.equal(res.pagination.pagAriaBusy, "true");
    assert.match(res.pagination.pageTextAfterNext, /Página 2 de 6/);

    t.diagnostic("Mounted Chrome Layout + AcoesRapidasGlobal + Cadastros + PaginationControls passed");
  } finally {
    clearTimeout(timer);
    if (child.pid && child.exitCode === null && child.signalCode === null) {
      const exited = new Promise((resolve) => child.once("exit", resolve));
      child.kill();
      const outcome = await Promise.race([
        exited.then(() => "exited"),
        new Promise((resolve) => setTimeout(() => resolve("timeout"), 2000)),
      ]);
      if (outcome === "timeout" && child.exitCode === null) {
        child.kill("SIGKILL");
        await Promise.race([exited, new Promise((resolve) => setTimeout(resolve, 1000))]);
      }
    }
    server.closeAllConnections?.();
    server.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }).catch(() => {});
  }
});

test("Chrome montado (rede real HTTP): Cadastros + AcoesRapidasGlobal com ZERO fetch inicial, Cliente e Produto sob demanda (busca codigo/nome, paginacao, total filtrado, erro/retry, reabertura e troca CPA -> 3Z)", { timeout: 35000 }, async (t) => {
  const binary = resolveChromeBinary();
  if (!binary || !existsSync(binary)) {
    t.skip("Chromium/Chrome indisponível neste ambiente");
    return;
  }

  const bundle = await esbuild.build({
    stdin: {
      resolveDir: process.cwd(),
      loader: "jsx",
      contents: `
        import React, { useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import { MemoryRouter } from 'react-router-dom';
        import Cadastros from '@/pages/Cadastros';
        import AcoesRapidasGlobal from '@/components/AcoesRapidasGlobal';
        import { WindowProvider, useWindowManager } from '@/components/lib/WindowManager';
        import WindowRenderer from '@/components/lib/WindowRenderer';
        import { __setCtx } from '@/components/lib/useContextoVisual';
        import { __setHttpSession, HTTP_CONTEXT_CHANGED } from '@/api/erpHttpSession';

        const GRP = '11111111-1111-4111-8111-111111111111';
        const EMP_CPA = '22222222-2222-4222-8222-222222222222';
        const EMP_3Z = '33333333-3333-4333-8333-333333333333';
        const ACTOR = '44444444-4444-4444-8444-444444444444';

        const origFetch = window.fetch.bind(window);
        const networkLog = [];
        let failNextCliente = false;

        const CLIENTES_CPA = Array.from({ length: 25 }, (_, i) => ({
          id: 'cli-cpa-' + (i + 1),
          codigo: 'CLI-' + String(i + 1).padStart(3, '0'),
          nome: i === 21 ? 'Construtora Horizonte CPA' : 'Cliente CPA ' + (i + 1),
          status: 'Ativo',
          group_id: GRP,
          empresa_id: EMP_CPA,
        }));
        const CLIENTES_3Z = [
          { id: 'cli-3z-1', codigo: 'CLI-3Z1', nome: 'Metalurgica 3Z Exclusiva', status: 'Ativo', group_id: GRP, empresa_id: EMP_3Z },
        ];
        const PRODUTOS_CPA = Array.from({ length: 24 }, (_, i) => ({
          id: 'prd-cpa-' + (i + 1),
          codigo: 'PRD-' + String(200 + i),
          descricao: i === 4 ? 'Chapa Galvanizada Especial' : 'Produto CPA ' + (i + 1),
          status: 'Ativo',
          preco_venda: 120 + i,
          estoque_atual: 10 + i,
          group_id: GRP,
          empresa_id: EMP_CPA,
        }));

        window.fetch = async (input, init = {}) => {
          const url = typeof input === 'string' ? input : (input?.url || String(input));
          if (url.includes('/api/v1/')) {
            const u = new URL(url, window.location.origin);
            const headers = init?.headers || {};
            const empHeader = headers['X-Empresa-Id'] || headers['x-empresa-id'] || null;
            networkLog.push({
              path: u.pathname,
              search: u.searchParams.get('search') || u.searchParams.get('q') || '',
              limit: u.searchParams.get('limit'),
              offset: u.searchParams.get('offset'),
              empresaId: empHeader,
            });
            if (u.pathname.includes('/clientes')) {
              if (failNextCliente) {
                return new Response(JSON.stringify({ error: { code: 'TEMP_ERROR', message: 'Indisponivel' } }), {
                  status: 503,
                  headers: { 'Content-Type': 'application/json' },
                });
              }
              const pool = empHeader === EMP_3Z ? CLIENTES_3Z : CLIENTES_CPA;
              const term = (u.searchParams.get('search') || u.searchParams.get('q') || '').trim().toLowerCase();
              const filtered = term
                ? pool.filter((c) => c.codigo.toLowerCase().includes(term) || c.nome.toLowerCase().includes(term))
                : pool;
              const limit = Number(u.searchParams.get('limit') || 20);
              const offset = Number(u.searchParams.get('offset') || 0);
              const pageItems = filtered.slice(offset, offset + limit);
              return new Response(JSON.stringify({
                data: pageItems,
                meta: { total: filtered.length, hasMore: offset + pageItems.length < filtered.length },
              }), { status: 200, headers: { 'Content-Type': 'application/json' } });
            }
            if (u.pathname.includes('/produtos')) {
              const term = (u.searchParams.get('search') || u.searchParams.get('q') || '').trim().toLowerCase();
              const filtered = term
                ? PRODUTOS_CPA.filter((p) => p.codigo.toLowerCase().includes(term) || p.descricao.toLowerCase().includes(term))
                : PRODUTOS_CPA;
              const limit = Number(u.searchParams.get('limit') || 20);
              const offset = Number(u.searchParams.get('offset') || 0);
              const pageItems = filtered.slice(offset, offset + limit);
              return new Response(JSON.stringify({
                data: pageItems,
                meta: { total: filtered.length, hasMore: offset + pageItems.length < filtered.length },
              }), { status: 200, headers: { 'Content-Type': 'application/json' } });
            }
          }
          return origFetch(input, init);
        };

        const errors = [];
        window.addEventListener('error', (e) => errors.push(String(e?.message || e)));
        window.addEventListener('unhandledrejection', (e) => errors.push(String(e?.reason || e)));

        function CloseAllButton() {
          const { windows, closeWindow } = useWindowManager();
          window.__closeAllWindows = () => windows.forEach((w) => closeWindow(w.id));
          return null;
        }

        function Harness() {
          const [tick, setTick] = useState(0);
          window.__rerenderCtx = () => setTick((n) => n + 1);
          return (
            <div data-tick={tick}>
              <header><AcoesRapidasGlobal /></header>
              <main><Cadastros /></main>
              <WindowRenderer />
              <CloseAllButton />
            </div>
          );
        }

        const rootEl = document.getElementById('root');
        const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
        createRoot(rootEl).render(
          <MemoryRouter initialEntries={['/Cadastros']}>
            <QueryClientProvider client={qc}>
              <WindowProvider>
                <Harness />
              </WindowProvider>
            </QueryClientProvider>
          </MemoryRouter>,
        );

        const wait = async (fn, label, timeoutMs = 5000) => {
          const start = Date.now();
          while (Date.now() - start < timeoutMs) {
            const v = fn();
            if (v) return v;
            await new Promise((r) => setTimeout(r, 25));
          }
          throw new Error('TIMEOUT:' + label + ' | net=' + JSON.stringify(networkLog) + ' | err=' + JSON.stringify(errors) + ' | text=' + (document.body.textContent || '').slice(0, 350));
        };

        const setInputVal = (input, val) => {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          setter.call(input, val);
          input.dispatchEvent(new Event('input', { bubbles: true }));
        };

        async function run() {
          const out = {};
          await wait(() => rootEl.querySelector('[data-cadastros-status-bar="true"]'), 'cadastros ready');
          await new Promise((r) => setTimeout(r, 120));

          // 1) Entrada com todas as entidades fechadas + AcoesRapidasGlobal -> ZERO rede
          out.networkBeforeAnyClick = networkLog.slice();

          // Expandir Bloco 1 (Pessoas) -> ainda ZERO fetch de entidades
          const bloco1 = rootEl.querySelectorAll('[data-cadastros-tile="true"]')[0];
          bloco1.click();
          const btnCli = await wait(() => rootEl.querySelector('button[data-action="Cadastros.Cliente.abrir"]'), 'btn cliente');
          await new Promise((r) => setTimeout(r, 80));
          out.networkAfterExpandBloco1 = networkLog.slice();

          // 2) Clicar em Cliente -> carrega SOMENTE /api/v1/clientes pagina 1 (limit=20, offset=0)
          btnCli.closest('div[data-action="Cadastros.Cliente.abrir"]').click();
          await wait(() => (document.body.textContent || '').includes('25 total'), 'cliente total 25');
          out.clientePage1Net = networkLog.slice();
          out.clientePage1HasCodigoAndNome = (document.body.textContent || '').includes('CLI-001') && (document.body.textContent || '').includes('Cliente CPA 1');

          // Paginacao para Pagina 2
          const nextCli = await wait(() => document.querySelector('[data-action="Cadastros.Cliente.proxima-pagina"]'), 'next cli');
          nextCli.click();
          await wait(() => (document.body.textContent || '').includes('CLI-021'), 'cliente page 2');
          out.clientePage2Offset = networkLog[networkLog.length - 1]?.offset;

          // Busca por codigo (CLI-022 -> Construtora Horizonte CPA, total filtrado = 1)
          const cliSearch = await wait(() => document.querySelector('[data-action="Cadastros.Cliente.buscar"]'), 'cli search');
          setInputVal(cliSearch, 'CLI-022');
          await wait(() => networkLog.some((n) => n.path.includes('/clientes') && n.search === 'CLI-022') && (document.body.textContent || '').includes('Construtora Horizonte CPA') && (document.body.textContent || '').includes('1 total'), 'cli search by code');
          out.clienteSearchByCodeOk = true;

          // Busca por nome ('Horizonte')
          setInputVal(cliSearch, 'Horizonte');
          await wait(() => networkLog.some((n) => n.path.includes('/clientes') && n.search === 'Horizonte') && (document.body.textContent || '').includes('Construtora Horizonte CPA'), 'cli search by name');
          out.clienteSearchByNameOk = true;

          // Estado de erro (persistente durante retries do Visualizador) + Tentar novamente
          failNextCliente = true;
          setInputVal(cliSearch, 'ERRO-503');
          await wait(() => Boolean(document.querySelector('[data-fonte-estado="erro-api"]')), 'cli error state', 7000);
          out.clienteErrorStateVisible = true;
          failNextCliente = false;
          setInputVal(cliSearch, '');
          const retryBtn = [...document.querySelectorAll('button')].find((b) => (b.textContent || '').includes('Tentar novamente'));
          if (retryBtn) retryBtn.click();
          await wait(() => (document.body.textContent || '').includes('25 total') && !document.querySelector('[data-fonte-estado="erro-api"]'), 'cli recovered after retry', 6000);
          out.clienteRecoveredAfterRetry = true;

          // Troca de contexto CPA -> 3Z com janela aberta -> recarrega com X-Empresa-Id=3Z sem vazar CPA
          __setHttpSession({ token: 'tok-3z', actorId: ACTOR, groupId: GRP, empresaId: EMP_3Z });
          __setCtx({ empresaId: EMP_3Z, nome: '3Z Filial' });
          window.dispatchEvent(new Event(HTTP_CONTEXT_CHANGED));
          window.__rerenderCtx();
          await wait(() => (document.body.textContent || '').includes('Metalurgica 3Z Exclusiva') && !(document.body.textContent || '').includes('Cliente CPA 1'), 'cliente 3Z isolated');
          out.cliente3zIsolated = true;

          // Fechar janela de Cliente e aguardar desmontagem completa antes de retornar o contexto para CPA
          window.__closeAllWindows();
          await wait(() => !document.querySelector('[data-action="Cadastros.Cliente.buscar"]'), 'cliente closed before CPA restore');
          __setHttpSession({ token: 'tok-cpa-2', actorId: ACTOR, groupId: GRP, empresaId: EMP_CPA });
          __setCtx({ empresaId: EMP_CPA, nome: 'CPA Matriz' });
          window.dispatchEvent(new Event(HTTP_CONTEXT_CHANGED));
          window.__rerenderCtx();

          const bloco2 = rootEl.querySelectorAll('[data-cadastros-tile="true"]')[1];
          bloco2.click();
          const btnProd = await wait(() => rootEl.querySelector('button[data-action="Cadastros.Produto.abrir"]'), 'btn produto');
          const netCountBeforeProd = networkLog.length;
          btnProd.closest('div[data-action="Cadastros.Produto.abrir"]').click();
          await wait(() => (document.body.textContent || '').includes('24 total') && (document.body.textContent || '').includes('PRD-200'), 'produto page 1');
          const prodRequests = networkLog.slice(netCountBeforeProd);
          out.prodRequestsPaths = prodRequests.map((r) => r.path);
          out.produtoOnlyRequestedProdutos = prodRequests.length >= 1 && prodRequests.every((r) => r.path.includes('/produtos'));
          out.produtoHasCodigoAndDescricao = (document.body.textContent || '').includes('PRD-200') && (document.body.textContent || '').includes('Produto CPA 1');

          // Busca Produto por codigo PRD-204 e por nome Chapa
          const prodSearch = await wait(() => document.querySelector('[data-action="Cadastros.Produto.buscar"]'), 'prod search');
          setInputVal(prodSearch, 'PRD-204');
          await wait(() => (document.body.textContent || '').includes('Chapa Galvanizada Especial') && (document.body.textContent || '').includes('1 total'), 'prod search by code');
          out.produtoSearchByCodeOk = true;
          setInputVal(prodSearch, 'Chapa');
          await wait(() => networkLog.some((n) => n.path.includes('/produtos') && n.search === 'Chapa') && (document.body.textContent || '').includes('PRD-204'), 'prod search by name');
          out.produtoSearchByNameOk = true;

          // Reabertura de Produto
          window.__closeAllWindows();
          await wait(() => !document.querySelector('[data-action="Cadastros.Produto.buscar"]'), 'prod closed');
          btnProd.closest('div[data-action="Cadastros.Produto.abrir"]').click();
          await wait(() => (document.body.textContent || '').includes('24 total'), 'prod reopened');
          out.produtoReopenOk = true;

          return out;
        }

        run()
          .then((res) => origFetch('/result', { method: 'POST', body: JSON.stringify(res) }))
          .catch((err) => origFetch('/result', { method: 'POST', body: JSON.stringify({ error: String(err && err.stack || err) }) }));
      `,
    },
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    define: {
      "import.meta.env": JSON.stringify({
        VITE_ERP_BACKEND_MODE: "http",
        VITE_ERP_HTTP_CLIENTE_READ: "true",
        VITE_ERP_HTTP_PRODUTO_READ: "true",
        VITE_ERP_HTTP_BASE_URL: "",
      }),
    },
    plugins: [
      {
        name: "cadastros-http-network-mocks",
        setup(b) {
          const modules = {
            context: `
              let currentEmpresa = { id: '22222222-2222-4222-8222-222222222222', group_id: '11111111-1111-4111-8111-111111111111', nome_fantasia: 'CPA Matriz' };
              export const __setCtx = ({ empresaId, nome }) => {
                currentEmpresa = { id: empresaId, group_id: '11111111-1111-4111-8111-111111111111', nome_fantasia: nome };
              };
              export const useContextoVisual = () => ({
                contexto: 'empresa',
                estaNoGrupo: false,
                grupoAtual: { id: '11111111-1111-4111-8111-111111111111', nome_do_grupo: 'Grupo CPA' },
                empresaAtual: currentEmpresa,
                empresasDoGrupo: [
                  { id: '22222222-2222-4222-8222-222222222222', group_id: '11111111-1111-4111-8111-111111111111', nome_fantasia: 'CPA Matriz' },
                  { id: '33333333-3333-4333-8333-333333333333', group_id: '11111111-1111-4111-8111-111111111111', nome_fantasia: '3Z Filial' },
                ],
                contextoCanonico: { groupId: '11111111-1111-4111-8111-111111111111', empresaId: currentEmpresa.id, scopeType: 'empresa' },
                createInContext: async () => ({ id: 'audit-1' }),
                updateInContext: async () => ({}),
                deleteInContext: async () => ({}),
                getInContext: async () => null,
                filterInContext: async (entityName) => {
                  if (entityName === 'SetorAtividade') throw new Error('SETOR_ATIVIDADE_MUST_NOT_LOAD_ON_OPEN');
                  return [];
                },
              });
              export default useContextoVisual;
            `,
            httpSession: `
              export const HTTP_CONTEXT_CHANGED = 'erp-http-context-changed';
              let sess = {
                token: 'tok-cpa-1',
                actorId: '44444444-4444-4444-8444-444444444444',
                groupId: '11111111-1111-4111-8111-111111111111',
                empresaId: '22222222-2222-4222-8222-222222222222',
              };
              export const __setHttpSession = (next) => { sess = next; };
              export const readErpHttpSession = () => sess;
              export const getErpHttpSession = () => sess;
            `,
            permissions: `
              export default function usePermissions() {
                return {
                  user: { id: '44444444-4444-4444-8444-444444444444', full_name: 'Operador Cadastros' },
                  isLoading: false,
                  isAdmin: () => true,
                  hasPermission: () => true,
                  hasPermissionKey: () => true,
                  canCreate: () => true,
                  canEdit: () => true,
                  canDelete: () => true,
                };
              }
            `,
            user: `export const useUser = () => ({ user: { id: '44444444-4444-4444-8444-444444444444', full_name: 'Operador Cadastros' } });`,
            base44: `
              import { readErpHttpSession } from '@/api/erpHttpSession';
              export const isHttpBackendMode = true;
              export const isLocalOnlyMode = false;
              export const isApiKeyMode = false;
              export const localApiUser = null;
              export const erpBackendMode = 'http';
              export const isHttpProdutoEnabled = true;
              export const isHttpClienteListMode = true;
              export const isHttpCliente360Enabled = false;
              export const invokeErpIa = async () => ({});
              const headersForSession = () => {
                const s = readErpHttpSession() || {};
                const h = { Authorization: 'Bearer ' + (s.token || '') };
                if (s.groupId) h['X-Group-Id'] = s.groupId;
                if (s.empresaId) h['X-Empresa-Id'] = s.empresaId;
                return h;
              };
              export const getHttpProdutoApi = () => ({
                listCatalogPage: async ({ search, limit, offset, signal } = {}) => {
                  const qs = new URLSearchParams();
                  if (search) qs.set('search', search);
                  if (limit != null) qs.set('limit', String(limit));
                  if (offset != null) qs.set('offset', String(offset));
                  const resp = await window.fetch('/api/v1/produtos?' + qs.toString(), { headers: headersForSession(), signal });
                  if (!resp.ok) throw new Error('HTTP_' + resp.status);
                  return await resp.json();
                },
              });
              export const listHttpClientePage = async (req, signal) => {
                const qs = new URLSearchParams();
                if (req?.search) qs.set('search', req.search);
                if (req?.limit != null) qs.set('limit', String(req.limit));
                if (req?.skip != null) qs.set('offset', String(req.skip));
                const resp = await window.fetch('/api/v1/clientes?' + qs.toString(), { headers: headersForSession(), signal });
                if (!resp.ok) throw new Error('HTTP_' + resp.status);
                return await resp.json();
              };
              export const base44 = { functions: { invoke: async () => ({ data: {} }) }, entities: {} };
            `,
            countsHook: `
              export default function useCadastrosAllCounts() {
                return { counts: {}, totals: { bloco1: null, bloco2: null, bloco3: null, bloco4: null, bloco5: null, bloco6: null }, isLoading: false, countsUnavailable: false, countsPartial: false, missing: [] };
              }
            `,
            toast: `export const useToast = () => ({ toast: () => {} }); export const toast = Object.assign(() => {}, { error: () => {}, success: () => {} });`,
            noopComp: `import React from 'react'; export default function Noop() { return null; }`,
          };

          b.onResolve({ filter: /^@\// }, (args) => {
            const rel = args.path.slice(2);
            if (rel === "components/lib/useContextoVisual") return { namespace: "ch-mock", path: "context" };
            if (rel === "api/erpHttpSession") return { namespace: "ch-mock", path: "httpSession" };
            if (rel === "components/lib/usePermissions") return { namespace: "ch-mock", path: "permissions" };
            if (rel === "components/lib/UserContext") return { namespace: "ch-mock", path: "user" };
            if (rel === "api/base44Client") return { namespace: "ch-mock", path: "base44" };
            if (rel === "components/cadastros/hooks/useCadastrosAllCounts") return { namespace: "ch-mock", path: "countsHook" };
            if (rel === "components/ui/use-toast") return { namespace: "ch-mock", path: "toast" };
            if (
              rel.includes("CadastroClienteCompleto")
              || rel.includes("CadastroFornecedorCompleto")
              || rel.includes("ProdutoFormV22_Completo")
              || rel.includes("TabelaPrecoFormCompleto")
              || rel.includes("PedidoFormCompleto")
              || rel.includes("ContaReceberForm")
              || rel.includes("ContaPagarForm")
              || rel.includes("OportunidadeForm")
              || rel.includes("EventoForm")
              || rel.includes("ExternalAppsHub")
              || rel.includes("Bloco3")
              || rel.includes("Bloco4")
              || rel.includes("Bloco5")
              || rel.includes("Bloco6")
            ) {
              return { namespace: "ch-mock", path: "noopComp" };
            }
            return null;
          });

          b.onResolve({ filter: /(?:^|\/)(UserContext|usePermissions|useContextoVisual)(?:\.jsx?)?$/ }, (args) => {
            if (args.path.includes("UserContext")) return { namespace: "ch-mock", path: "user" };
            if (args.path.includes("usePermissions")) return { namespace: "ch-mock", path: "permissions" };
            if (args.path.includes("useContextoVisual")) return { namespace: "ch-mock", path: "context" };
            return null;
          });

          b.onResolve({ filter: /(?:Form(?:Completo)?|Tab|Modal|Detalhes|CadastroClienteCompleto|CadastroFornecedorCompleto|ProdutoFormV22_Completo)(?:\.jsx)?$/ }, (args) => {
            if (args.path.includes("Visualizador") || args.path.includes("ui/") || args.path.includes("lib/")) return null;
            if (args.path.includes("cadastros/") || args.path.includes("/rh/") || args.path.includes("/comercial/") || args.path.includes("/financeiro/")) {
              return { namespace: "ch-mock", path: "noopComp" };
            }
            return null;
          });

          b.onLoad({ filter: /.*/, namespace: "ch-mock" }, ({ path }) => ({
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

  const profile = await mkdtemp(join(tmpdir(), "erp-cl-http-browser-"));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const child = spawn(
    binary,
    ["--headless", "--disable-gpu", "--no-sandbox", "--no-first-run", "--no-default-browser-check", `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}`],
    { stdio: "ignore", windowsHide: true },
  );
  child.on("error", (error) => finish({ error: error.code }));
  const timer = setTimeout(() => finish({ error: "CADASTROS_HTTP_BROWSER_TIMEOUT" }), 30000);

  try {
    const res = await report;
    assert.equal(res.error, undefined, JSON.stringify(res));
    assert.deepEqual(res.networkBeforeAnyClick, [], "ZERO chamadas de rede antes de escolher entidade");
    assert.deepEqual(res.networkAfterExpandBloco1, [], "ZERO chamadas de rede ao expandir bloco");
    assert.ok(res.clientePage1Net.length >= 1 && res.clientePage1Net.every((r) => r.path.includes("/clientes")), "Apos clique em Cliente carrega apenas /clientes");
    assert.equal(res.clientePage1HasCodigoAndNome, true);
    assert.equal(res.clientePage2Offset, "20");
    assert.equal(res.clienteSearchByCodeOk, true);
    assert.equal(res.clienteSearchByNameOk, true);
    assert.equal(res.clienteErrorStateVisible, true);
    assert.equal(res.clienteRecoveredAfterRetry, true);
    assert.equal(res.cliente3zIsolated, true);
    assert.equal(res.produtoOnlyRequestedProdutos, true, `Apos clique em Produto carrega apenas /produtos e ZERO SetorAtividade (recebido: ${JSON.stringify(res.prodRequestsPaths)})`);
    assert.equal(res.produtoHasCodigoAndDescricao, true);
    assert.equal(res.produtoSearchByCodeOk, true);
    assert.equal(res.produtoSearchByNameOk, true);
    assert.equal(res.produtoReopenOk, true);

    t.diagnostic("Mounted Chrome Cadastros HTTP network test passed (0 net before click, Cliente + Produto search/pagination/error/retry/reopen + CPA->3Z)");
  } finally {
    clearTimeout(timer);
    if (child.pid && child.exitCode === null && child.signalCode === null) {
      const exited = new Promise((resolve) => child.once("exit", resolve));
      child.kill();
      const outcome = await Promise.race([
        exited.then(() => "exited"),
        new Promise((resolve) => setTimeout(() => resolve("timeout"), 2000)),
      ]);
      if (outcome === "timeout" && child.exitCode === null) {
        child.kill("SIGKILL");
        await Promise.race([exited, new Promise((resolve) => setTimeout(resolve, 1000))]);
      }
    }
    server.closeAllConnections?.();
    server.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }).catch(() => {});
  }
});

test("Chrome montado (rede real HTTP): troca de Empresa (loading sem mensagem enganosa + descarte atrasada), tela vazia e Produtos de Revenda (unidade, classificacao, indisponibilidade em Grupo CPA, CPA e 3Z)", { timeout: 35000 }, async (t) => {
  const binary = resolveChromeBinary();
  if (!binary || !existsSync(binary)) {
    t.skip("Chromium/Chrome indisponível neste ambiente");
    return;
  }

  const bundle = await esbuild.build({
    stdin: {
      resolveDir: process.cwd(),
      loader: "jsx",
      contents: `
        import React, { useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import { MemoryRouter } from 'react-router-dom';
        import Cadastros from '@/pages/Cadastros';
        import VisualizadorProdutos from '@/components/cadastros/VisualizadorProdutos';
        import { __setCtxState } from '@/components/lib/useContextoVisual';
        import { __setHttpSession, HTTP_CONTEXT_CHANGED } from '@/api/erpHttpSession';

        const GRP = '11111111-1111-4111-8111-111111111111';
        const EMP_CPA = '22222222-2222-4222-8222-222222222222';
        const EMP_3Z = '33333333-3333-4333-8333-333333333333';
        const ACTOR = '44444444-4444-4444-8444-444444444444';

        const origFetch = window.fetch.bind(window);
        const requests = [];
        let delayCpaResolve = null;

        // Catálogo oficial: retorna codigo, descricao, unidade_medida, tipo_item, grupo_legado, status
        // SEM estoque_atual, preco_venda, setor_atividade_nome, marca_nome -> deve exibir "—" (indisponível)
        const PRODUTOS_GRUPO = Array.from({ length: 23 }, (_, i) => ({
          id: 'prd-grp-' + (i + 1),
          codigo: 'REV-' + String(100 + i).padStart(4, '0'),
          descricao: i === 2 ? 'Vergalhao CA-50 10mm Barra 12m' : 'Produto Revenda Grupo ' + (i + 1),
          unidade_medida: i % 2 === 0 ? 'BR' : 'KG',
          tipo_item: 'Revenda',
          grupo_legado: i === 2 ? 'FERRO CA-50' : 'ACO CONSTRUCAO',
          status: 'Ativo',
          group_id: GRP,
          empresa_id: i % 2 === 0 ? EMP_CPA : EMP_3Z,
        }));
        const PRODUTOS_CPA = [
          {
            id: 'prd-cpa-1',
            codigo: 'CPA-0088',
            descricao: 'Tela Soldada Q138 CPA',
            unidade_medida: 'PN',
            tipo_item: 'Revenda',
            grupo_legado: 'TELA SOLDADA',
            status: 'Ativo',
            group_id: GRP,
            empresa_id: EMP_CPA,
          },
        ];
        const PRODUTOS_3Z = [
          {
            id: 'prd-3z-1',
            codigo: 'TRZ-0099',
            descricao: 'Arame Recozido 18 3Z',
            unidade_medida: 'KG',
            tipo_item: 'Revenda',
            grupo_legado: 'ARAMES 3Z',
            status: 'Ativo',
            group_id: GRP,
            empresa_id: EMP_3Z,
          },
        ];

        window.fetch = async (input, init = {}) => {
          const url = typeof input === 'string' ? input : (input?.url || String(input));
          if (url.includes('/api/v1/produtos')) {
            const u = new URL(url, window.location.origin);
            const headers = init?.headers || {};
            const empHeader = headers['X-Empresa-Id'] || headers['x-empresa-id'] || null;
            const search = (u.searchParams.get('search') || u.searchParams.get('q') || '').trim();
            requests.push({ empresaId: empHeader, search, offset: u.searchParams.get('offset') || '0' });

            if (empHeader === EMP_CPA && delayCpaResolve === 'ARMED') {
              await new Promise((resolve) => { delayCpaResolve = resolve; });
            }

            const pool = !empHeader ? PRODUTOS_GRUPO : empHeader === EMP_3Z ? PRODUTOS_3Z : PRODUTOS_CPA;
            const term = search.toLowerCase();
            const filtered = term
              ? pool.filter((p) => p.codigo.toLowerCase().includes(term) || p.descricao.toLowerCase().includes(term))
              : pool;
            const limit = Number(u.searchParams.get('limit') || 20);
            const offset = Number(u.searchParams.get('offset') || 0);
            const pageItems = filtered.slice(offset, offset + limit);
            return new Response(JSON.stringify({
              data: pageItems,
              meta: { total: filtered.length, hasMore: offset + pageItems.length < filtered.length },
            }), { status: 200, headers: { 'Content-Type': 'application/json' } });
          }
          return origFetch(input, init);
        };

        const errors = [];
        window.addEventListener('error', (e) => errors.push(String(e?.message || e)));
        window.addEventListener('unhandledrejection', (e) => errors.push(String(e?.reason || e)));

        function Harness() {
          const [tick, setTick] = useState(0);
          const [showProdutos, setShowProdutos] = useState(false);
          window.__rerender = () => setTick((n) => n + 1);
          window.__setShowProdutos = setShowProdutos;
          return (
            <div data-tick={tick}>
              {!showProdutos ? <Cadastros /> : <VisualizadorProdutos />}
            </div>
          );
        }

        const rootEl = document.getElementById('root');
        const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
        createRoot(rootEl).render(
          <MemoryRouter initialEntries={['/Cadastros']}>
            <QueryClientProvider client={qc}>
              <Harness />
            </QueryClientProvider>
          </MemoryRouter>,
        );

        const wait = async (fn, label, timeoutMs = 5000) => {
          const start = Date.now();
          while (Date.now() - start < timeoutMs) {
            const v = fn();
            if (v) return v;
            await new Promise((r) => setTimeout(r, 25));
          }
          throw new Error('TIMEOUT:' + label + ' | reqs=' + JSON.stringify(requests) + ' | err=' + JSON.stringify(errors) + ' | text=' + (document.body.textContent || '').slice(0, 400));
        };

        const setInputVal = (input, val) => {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          setter.call(input, val);
          input.dispatchEvent(new Event('input', { bubbles: true }));
        };

        async function run() {
          const out = {};
          await wait(() => rootEl.querySelector('[data-cadastros-status-bar="true"]'), 'cadastros ready');

          // 1) Troca de Empresa em curso (isLoading=true e empresaAtual ainda null):
          // deve mostrar "Carregando contexto" e NUNCA "Selecione um grupo ou empresa"
          __setCtxState({ isLoading: true, contexto: 'empresa', grupoAtual: null, empresaAtual: null });
          window.__rerender();
          await wait(() => Boolean(rootEl.querySelector('[data-cadastros-contexto-loading="true"]')), 'cadastros context loading banner');
          out.loadingShowsClearState = (rootEl.textContent || '').includes('Carregando contexto da empresa');
          out.loadingSuppressesMisleadingWarning = !(rootEl.textContent || '').includes('Selecione um grupo ou empresa');

          // Restaurar contexto Grupo CPA e abrir VisualizadorProdutos
          __setHttpSession({ token: 'tok-grp', actorId: ACTOR, groupId: GRP, empresaId: null });
          __setCtxState({
            isLoading: false,
            contexto: 'grupo',
            grupoAtual: { id: GRP, nome_do_grupo: 'Grupo CPA' },
            empresaAtual: null,
          });
          window.dispatchEvent(new Event(HTTP_CONTEXT_CHANGED));
          window.__setShowProdutos(true);
          window.__rerender();

          // 2) Produtos de Revenda no Grupo CPA: paginacao, unidade, classificacao e indisponibilidade
          await wait(() => (rootEl.textContent || '').includes('23 total') && (rootEl.textContent || '').includes('Vergalhao CA-50 10mm Barra 12m'), 'produtos grupo page 1');
          const headerText = Array.from(rootEl.querySelectorAll('thead th')).map((th) => th.textContent?.trim() || '').join(' | ');
          const bodyTextGrupo = rootEl.textContent || '';
          out.grupoHeadersHaveUnidadeAndClassificacao = headerText.includes('Unidade') && headerText.includes('Classificação');
          out.grupoShowsUnidadeAndClassificacao = bodyTextGrupo.includes('BR') && bodyTextGrupo.includes('FERRO CA-50');
          out.grupoShowsIndisponibilidadeNote = Boolean(rootEl.querySelector('[data-produto-indisponibilidade="operacional"]'));
          // Campos sem evidencia (estoque_atual, preco_venda) devem renderizar '—'
          const vergalhaoRow = Array.from(rootEl.querySelectorAll('tbody tr')).find((tr) => (tr.textContent || '').includes('REV-0102'));
          out.vergalhaoCellsContainUnavailableDash = Boolean(vergalhaoRow && (vergalhaoRow.textContent || '').includes('—'));

          // Paginacao no Grupo CPA -> pagina 2 (REV-0120)
          const nextBtn = await wait(() => rootEl.querySelector('[data-action="Cadastros.Produto.proxima-pagina"]'), 'produtos next page');
          nextBtn.click();
          await wait(() => (rootEl.textContent || '').includes('REV-0120'), 'produtos grupo page 2');
          out.grupoPaginationPage2Ok = true;

          // Busca por codigo + descricao + tela vazia (0 total)
          const searchInput = await wait(() => rootEl.querySelector('[data-action="Cadastros.Produto.buscar"]'), 'produtos search');
          setInputVal(searchInput, 'REV-0102');
          await wait(() => (rootEl.textContent || '').includes('1 total') && (rootEl.textContent || '').includes('Vergalhao CA-50'), 'produto busca codigo');
          out.grupoBuscaCodigoOk = true;

          setInputVal(searchInput, 'INEXISTENTE-9999');
          await wait(() => (rootEl.textContent || '').includes('0 total') && (rootEl.textContent || '').includes('Nenhum resultado para "INEXISTENTE-9999"'), 'produto tela vazia');
          out.telaVaziaOk = true;

          setInputVal(searchInput, '');
          await wait(() => (rootEl.textContent || '').includes('23 total'), 'produto limpa busca');

          // 3) Troca rapida de contexto: Grupo CPA -> CPA (resposta atrasada!) -> 3Z (resposta rapida)
          delayCpaResolve = 'ARMED';
          __setHttpSession({ token: 'tok-cpa', actorId: ACTOR, groupId: GRP, empresaId: EMP_CPA });
          __setCtxState({
            isLoading: false,
            contexto: 'empresa',
            grupoAtual: { id: GRP, nome_do_grupo: 'Grupo CPA' },
            empresaAtual: { id: EMP_CPA, group_id: GRP, nome_fantasia: 'CPA Matriz' },
          });
          window.dispatchEvent(new Event(HTTP_CONTEXT_CHANGED));
          window.__rerender();

          // Aguarda requisicao CPA entrar em voo
          await wait(() => typeof delayCpaResolve === 'function', 'cpa request in flight');

          // Antes de CPA responder, usuario troca rapido para 3Z!
          __setHttpSession({ token: 'tok-3z', actorId: ACTOR, groupId: GRP, empresaId: EMP_3Z });
          __setCtxState({
            isLoading: false,
            contexto: 'empresa',
            grupoAtual: { id: GRP, nome_do_grupo: 'Grupo CPA' },
            empresaAtual: { id: EMP_3Z, group_id: GRP, nome_fantasia: '3Z Filial' },
          });
          window.dispatchEvent(new Event(HTTP_CONTEXT_CHANGED));
          window.__rerender();

          await wait(() => (rootEl.textContent || '').includes('Arame Recozido 18 3Z') && (rootEl.textContent || '').includes('ARAMES 3Z'), '3Z loaded');

          // Agora libera a resposta ATRASADA de CPA — ela DEVE ser descartada!
          const releaseStaleCpa = delayCpaResolve;
          delayCpaResolve = null;
          releaseStaleCpa();
          await new Promise((r) => setTimeout(r, 150));

          const finalText3z = rootEl.textContent || '';
          out.staleCpaDiscardedIn3z = finalText3z.includes('Arame Recozido 18 3Z') && !finalText3z.includes('Tela Soldada Q138 CPA');

          // Por fim, troca para CPA sem atraso e confirma dados CPA isolados
          __setHttpSession({ token: 'tok-cpa-final', actorId: ACTOR, groupId: GRP, empresaId: EMP_CPA });
          __setCtxState({
            isLoading: false,
            contexto: 'empresa',
            grupoAtual: { id: GRP, nome_do_grupo: 'Grupo CPA' },
            empresaAtual: { id: EMP_CPA, group_id: GRP, nome_fantasia: 'CPA Matriz' },
          });
          window.dispatchEvent(new Event(HTTP_CONTEXT_CHANGED));
          window.__rerender();
          await wait(() => (rootEl.textContent || '').includes('Tela Soldada Q138 CPA') && (rootEl.textContent || '').includes('TELA SOLDADA'), 'CPA loaded cleanly');
          out.cpaFinalIsolated = !(rootEl.textContent || '').includes('Arame Recozido 18 3Z');

          // 4) Alias grupo_id: empresaAtual só com grupo_id (sem group_id) alinhado à sessão
          // não deve ficar preso em "Carregando contexto…" nem bloquear o select de contexto.
          window.__setShowProdutos(false);
          __setHttpSession({ token: 'tok-3z-alias', actorId: ACTOR, groupId: GRP, empresaId: EMP_3Z });
          __setCtxState({
            isLoading: false,
            contexto: 'empresa',
            grupoAtual: null,
            empresaAtual: { id: EMP_3Z, grupo_id: GRP, nome_fantasia: '3Z Filial' },
          });
          window.dispatchEvent(new Event(HTTP_CONTEXT_CHANGED));
          window.__rerender();
          await wait(() => Boolean(rootEl.querySelector('[data-cadastros-status-bar="true"]')), 'cadastros with grupo_id alias');
          const estadoAlias = rootEl.querySelector('[data-cadastros-contexto-estado]')?.getAttribute('data-cadastros-contexto-estado');
          out.grupoIdAliasClearsLoading = estadoAlias === 'ativo';
          out.grupoIdAliasSuppressesMisleadingWarning = !(rootEl.textContent || '').includes('Selecione um grupo ou empresa');
          out.grupoIdAliasShowsEmpresa = (rootEl.textContent || '').includes('Empresa: 3Z Filial');

          return out;
        }

        run()
          .then((res) => origFetch('/result', { method: 'POST', body: JSON.stringify(res) }))
          .catch((err) => origFetch('/result', { method: 'POST', body: JSON.stringify({ error: String(err && err.stack || err) }) }));
      `,
    },
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    define: {
      "import.meta.env": JSON.stringify({
        VITE_ERP_BACKEND_MODE: "http",
        VITE_ERP_HTTP_PRODUTO_READ: "true",
        VITE_ERP_HTTP_BASE_URL: "",
      }),
    },
    plugins: [
      {
        name: "produtos-context-switch-mocks",
        setup(b) {
          const modules = {
            context: `
              let state = {
                isLoading: false,
                contexto: 'grupo',
                grupoAtual: { id: '11111111-1111-4111-8111-111111111111', nome_do_grupo: 'Grupo CPA' },
                empresaAtual: null,
              };
              export const __setCtxState = (next) => { state = { ...state, ...next }; };
              export const useContextoVisual = () => ({
                ...state,
                estaNoGrupo: state.contexto === 'grupo',
                empresasDoGrupo: [
                  { id: '22222222-2222-4222-8222-222222222222', group_id: '11111111-1111-4111-8111-111111111111', nome_fantasia: 'CPA Matriz' },
                  { id: '33333333-3333-4333-8333-333333333333', group_id: '11111111-1111-4111-8111-111111111111', nome_fantasia: '3Z Filial' },
                ],
                contextoCanonico: {
                  groupId: state.grupoAtual?.id || state.empresaAtual?.group_id || null,
                  empresaId: state.empresaAtual?.id || null,
                  scopeType: state.contexto,
                },
                createInContext: async () => ({ id: 'audit-1' }),
                updateInContext: async () => ({}),
                deleteInContext: async () => ({}),
                getInContext: async () => null,
                filterInContext: async () => [],
              });
              export default useContextoVisual;
            `,
            httpSession: `
              export const HTTP_CONTEXT_CHANGED = 'erp-http-context-changed';
              let sess = {
                token: 'tok-grp',
                actorId: '44444444-4444-4444-8444-444444444444',
                groupId: '11111111-1111-4111-8111-111111111111',
                empresaId: null,
              };
              export const __setHttpSession = (next) => { sess = next; };
              export const readErpHttpSession = () => sess;
              export const getErpHttpSession = () => sess;
            `,
            permissions: `
              export default function usePermissions() {
                return {
                  user: { id: '44444444-4444-4444-8444-444444444444', full_name: 'Operador Cadastros' },
                  isLoading: false,
                  isAdmin: () => true,
                  hasPermission: () => true,
                  hasPermissionKey: () => true,
                  canCreate: () => true,
                  canEdit: () => true,
                  canDelete: () => true,
                };
              }
            `,
            user: `export const useUser = () => ({ user: { id: '44444444-4444-4444-8444-444444444444', full_name: 'Operador Cadastros' } });`,
            windowManager: `
              export const useWindow = () => ({ windows: [], activeWindowId: null, openWindow: () => {}, closeWindow: () => {} });
              export const useWindowManager = useWindow;
            `,
            base44: `
              import { readErpHttpSession } from '@/api/erpHttpSession';
              export const isHttpBackendMode = true;
              export const isLocalOnlyMode = false;
              export const isApiKeyMode = false;
              export const localApiUser = null;
              export const erpBackendMode = 'http';
              export const isHttpProdutoEnabled = true;
              export const isHttpClienteListMode = false;
              export const isHttpCliente360Enabled = false;
              export const invokeErpIa = async () => ({});
              const headersForSession = () => {
                const s = readErpHttpSession() || {};
                const h = { Authorization: 'Bearer ' + (s.token || '') };
                if (s.groupId) h['X-Group-Id'] = s.groupId;
                if (s.empresaId) h['X-Empresa-Id'] = s.empresaId;
                return h;
              };
              export const getHttpProdutoApi = () => ({
                listCatalogPage: async ({ search, limit, offset, signal } = {}) => {
                  const qs = new URLSearchParams();
                  if (search) qs.set('search', search);
                  if (limit != null) qs.set('limit', String(limit));
                  if (offset != null) qs.set('offset', String(offset));
                  const resp = await window.fetch('/api/v1/produtos?' + qs.toString(), { headers: headersForSession(), signal });
                  if (!resp.ok) throw new Error('HTTP_' + resp.status);
                  return await resp.json();
                },
              });
              export const listHttpClientePage = async () => ({ data: [], meta: { total: 0, hasMore: false } });
              export const base44 = { functions: { invoke: async () => ({ data: {} }) }, entities: {} };
            `,
            countsHook: `
              export default function useCadastrosAllCounts() {
                return { counts: {}, totals: { bloco1: null, bloco2: null, bloco3: null, bloco4: null, bloco5: null, bloco6: null }, isLoading: false, countsUnavailable: false, countsPartial: false, missing: [] };
              }
            `,
            toast: `export const useToast = () => ({ toast: () => {} }); export const toast = Object.assign(() => {}, { error: () => {}, success: () => {} });`,
            noopComp: `import React from 'react'; export default function Noop() { return null; }`,
          };

          b.onResolve({ filter: /^@\// }, (args) => {
            const rel = args.path.slice(2);
            if (rel === "components/lib/useContextoVisual") return { namespace: "pc-mock", path: "context" };
            if (rel === "api/erpHttpSession") return { namespace: "pc-mock", path: "httpSession" };
            if (rel === "components/lib/usePermissions") return { namespace: "pc-mock", path: "permissions" };
            if (rel === "components/lib/UserContext") return { namespace: "pc-mock", path: "user" };
            if (rel === "components/lib/useWindow" || rel === "components/lib/WindowManager") return { namespace: "pc-mock", path: "windowManager" };
            if (rel === "api/base44Client") return { namespace: "pc-mock", path: "base44" };
            if (rel === "components/cadastros/hooks/useCadastrosAllCounts") return { namespace: "pc-mock", path: "countsHook" };
            if (rel === "components/ui/use-toast") return { namespace: "pc-mock", path: "toast" };
            if (
              rel.includes("ProdutoFormV22_Completo")
              || rel.includes("ExternalAppsHub")
              || rel.startsWith("components/cadastros/blocks/Bloco")
            ) {
              return { namespace: "pc-mock", path: "noopComp" };
            }
            return null;
          });

          b.onResolve({ filter: /(?:^|\/)(UserContext|usePermissions|useContextoVisual|GerenciadorJanelas)(?:\.jsx?)?$/ }, (args) => {
            if (args.path.includes("UserContext")) return { namespace: "pc-mock", path: "user" };
            if (args.path.includes("usePermissions")) return { namespace: "pc-mock", path: "permissions" };
            if (args.path.includes("useContextoVisual")) return { namespace: "pc-mock", path: "context" };
            if (args.path.includes("GerenciadorJanelas")) return { namespace: "pc-mock", path: "noopComp" };
            return null;
          });

          b.onLoad({ filter: /.*/, namespace: "pc-mock" }, ({ path }) => ({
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

  const profile = await mkdtemp(join(tmpdir(), "erp-prod-ctx-browser-"));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const child = spawn(
    binary,
    ["--headless", "--disable-gpu", "--no-sandbox", "--no-first-run", "--no-default-browser-check", `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}`],
    { stdio: "ignore", windowsHide: true },
  );
  child.on("error", (error) => finish({ error: error.code }));
  const timer = setTimeout(() => finish({ error: "PRODUTOS_CTX_BROWSER_TIMEOUT" }), 30000);

  try {
    const res = await report;
    assert.equal(res.error, undefined, JSON.stringify(res));
    assert.equal(res.loadingShowsClearState, true, "Troca de empresa deve exibir estado de carregamento claro");
    assert.equal(res.loadingSuppressesMisleadingWarning, true, "Troca de empresa nao pode exibir mensagem enganosa de selecionar contexto");
    assert.equal(res.grupoHeadersHaveUnidadeAndClassificacao, true, "Produtos de Revenda deve exibir colunas Unidade e Classificação");
    assert.equal(res.grupoShowsUnidadeAndClassificacao, true, "Produtos de Revenda deve exibir valores oficiais de Unidade e Classificação");
    assert.equal(res.grupoShowsIndisponibilidadeNote, true, "Produtos de Revenda deve exibir nota explicita de indisponibilidade");
    assert.equal(res.vergalhaoCellsContainUnavailableDash, true, "Campos sem evidencia devem exibir '—' (nao zero)");
    assert.equal(res.grupoPaginationPage2Ok, true, "Paginacao de Produtos no Grupo CPA");
    assert.equal(res.grupoBuscaCodigoOk, true, "Busca de Produtos por codigo");
    assert.equal(res.telaVaziaOk, true, "Tela vazia com 0 total");
    assert.equal(res.staleCpaDiscardedIn3z, true, "Resposta atrasada de CPA deve ser descartada apos troca rapida para 3Z");
    assert.equal(res.cpaFinalIsolated, true, "Volta para CPA exibe somente registros da CPA");
    assert.equal(res.grupoIdAliasClearsLoading, true, "Alias grupo_id deve alinhar sessão e limpar estado Carregando");
    assert.equal(res.grupoIdAliasSuppressesMisleadingWarning, true, "Alias grupo_id nao deve exibir alerta enganoso de selecionar contexto");
    assert.equal(res.grupoIdAliasShowsEmpresa, true, "Alias grupo_id deve exibir Empresa: 3Z Filial");

    t.diagnostic("Mounted Chrome Cadastros context loading + empty state + Produtos de Revenda (Grupo CPA/CPA/3Z + rapid switch stale discard + grupo_id alias) passed");
  } finally {
    clearTimeout(timer);
    if (child.pid && child.exitCode === null && child.signalCode === null) {
      const exited = new Promise((resolve) => child.once("exit", resolve));
      child.kill();
      const outcome = await Promise.race([
        exited.then(() => "exited"),
        new Promise((resolve) => setTimeout(() => resolve("timeout"), 2000)),
      ]);
      if (outcome === "timeout" && child.exitCode === null) {
        child.kill("SIGKILL");
        await Promise.race([exited, new Promise((resolve) => setTimeout(resolve, 1000))]);
      }
    }
    server.closeAllConnections?.();
    server.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }).catch(() => {});
  }
});
