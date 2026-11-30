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
          root.render(
            <MemoryRouter initialEntries={['/Cadastros']}>
              <QueryClientProvider client={qc}>
                <LayoutShellHarness />
              </QueryClientProvider>
            </MemoryRouter>
          );

          await wait(() => Boolean(rootEl.querySelector('[data-cadastros-status-bar="true"]')), 'cadastros montado');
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
