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

test("Chrome montado: CadastroFornecedorCompleto (editar, erro preservando rascunho, salvar, reabrir preservando codigo_legado com zeros a esquerda, somente leitura)", { timeout: 35000 }, async (t) => {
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
        import { TooltipProvider } from '@/components/ui/tooltip';
        import CadastroFornecedorCompleto from '@/components/cadastros/CadastroFornecedorCompleto';
        import { __setPerms } from '@/components/lib/usePermissions';
        import { __setFailNextSave, __getSavedPayloads, __getStoreRecord } from '@/components/lib/useContextoVisual';

        const INITIAL_FORNECEDOR = {
          id: 'forn-sint-1',
          codigo: 'FOR-00012',
          codigo_legado: '000456',
          source_system: 'erp-legado',
          legacy_id: 'LEG-FOR-000456',
          migration_batch: 'lote-sint-01',
          nome: 'Acos Sinteticos do Sul Ltda',
          razao_social: 'Acos Sinteticos do Sul Ltda',
          nome_fantasia: 'Acos Sul',
          tipo_pessoa: 'Pessoa Juridica',
          cpf_cnpj: '11222333000181',
          cnpj: '11222333000181',
          email: 'vendas@acossul.exemplo',
          telefone: '(11) 3000-1111',
          whatsapp: '(11) 98888-1111',
          contato_responsavel: 'Carlos Sintetico',
          endereco: 'Av Industrial, 100',
          bairro: 'Distrito Industrial',
          cidade: 'Sao Paulo',
          estado: 'SP',
          cep: '01001-000',
          endereco_cobranca: {
            endereco: 'Av Paulista, 500',
            bairro: 'Bela Vista',
            cidade: 'Sao Paulo',
            estado: 'SP',
            cep: '01310-100',
          },
          categoria: 'Matéria Prima',
          status_fornecedor: 'Ativo',
          status: 'Ativo',
          group_id: '11111111-1111-4111-8111-111111111111',
          empresa_id: '22222222-2222-4222-8222-222222222222',
          empresa_dona_id: '22222222-2222-4222-8222-222222222222',
          updated_date: '2026-11-30T10:00:00.000Z',
        };

        const errors = [];
        window.addEventListener('error', (e) => errors.push(String(e?.message || e)));
        window.addEventListener('unhandledrejection', (e) => errors.push(String(e?.reason || e)));

        function Harness() {
          const [record, setRecord] = useState(INITIAL_FORNECEDOR);
          const [mountKey, setMountKey] = useState(1);
          window.__reopenRecord = (next) => {
            setRecord(next);
            setMountKey((k) => k + 1);
          };
          return (
            <div className="w-full h-screen bg-slate-50" data-mount-key={mountKey}>
              <CadastroFornecedorCompleto
                key={mountKey}
                fornecedor={record}
                windowMode={true}
                onSuccess={() => {}}
              />
            </div>
          );
        }

        const rootEl = document.getElementById('root');
        const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        createRoot(rootEl).render(
          <QueryClientProvider client={qc}>
            <TooltipProvider>
              <Harness />
            </TooltipProvider>
          </QueryClientProvider>,
        );

        const wait = async (fn, label, timeoutMs = 4000) => {
          const start = Date.now();
          while (Date.now() - start < timeoutMs) {
            const v = fn();
            if (v) return v;
            await new Promise((r) => setTimeout(r, 25));
          }
          throw new Error('TIMEOUT:' + label + ' | err=' + JSON.stringify(errors) + ' | text=' + (document.body.textContent || '').slice(0, 350));
        };

        const setInputVal = (input, val) => {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          setter.call(input, val);
          input.dispatchEvent(new Event('input', { bubbles: true }));
        };

        const activateTab = (label) => {
          const tab = Array.from(document.querySelectorAll('[role="tab"]')).find((el) => (el.textContent || '').includes(label));
          tab.focus();
          tab.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
          tab.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, isPrimary: true, pointerType: 'mouse' }));
          tab.click();
          tab.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        };

        async function run() {
          const out = {};

          // 1) Abertura inicial: codigo_legado com zeros a esquerda visivel e bloqueado (importado)
          const legadoInput = await wait(() => document.querySelector('#fornecedor_codigo_legado'), 'legado input');
          out.initialLegadoValue = legadoInput.value;
          out.initialLegadoDisabled = Boolean(legadoInput.disabled || legadoInput.readOnly);
          out.legadoBadgePresent = Boolean(document.querySelector('[data-fornecedor-codigo-legado="000456"]'));
          out.provenanceVisible = Boolean(document.querySelector('[data-fornecedor-legado-provenance="true"]'));

          // 2) Ir para aba Contato e Endereco -> verificar telefone, whatsapp, email, endereco e cobranca
          activateTab('Contato e Endereço');

          const emailInput = await wait(() => document.querySelector('#email'), 'email input');
          const telInput = document.querySelector('#telefone');
          const whatsInput = document.querySelector('#whatsapp');
          const endInput = document.querySelector('#endereco');
          const cobEndInput = document.querySelector('#cobranca_endereco');
          out.initialContactFields = {
            email: emailInput.value,
            telefone: telInput.value,
            whatsapp: whatsInput.value,
            endereco: endInput.value,
            cobrancaEndereco: cobEndInput.value,
          };

          // Editar campos de contato e endereco
          setInputVal(emailInput, 'compras@acossul.exemplo');
          setInputVal(telInput, '(11) 3000-9999');
          setInputVal(whatsInput, '(11) 97777-2222');
          setInputVal(endInput, 'Rodovia Anhanguera, Km 25');
          await new Promise((r) => setTimeout(r, 30));

          // 3) Simular falha de salvamento (503) -> erro inline visivel e rascunho preservado!
          __setFailNextSave('Serviço temporariamente indisponível (503)');
          const findSaveBtn = () => Array.from(document.querySelectorAll('button')).find((b) => (b.textContent || '').includes('Salvar Fornecedor'));
          const saveBtn = await wait(findSaveBtn, 'save btn');
          saveBtn.click();
          const errBanner = await wait(() => document.querySelector('[data-fornecedor-save-error="true"]'), 'save error alert');
          out.saveErrorText = errBanner.textContent || '';
          out.draftPreservedAfterError = document.querySelector('#email')?.value === 'compras@acossul.exemplo'
            && document.querySelector('#whatsapp')?.value === '(11) 97777-2222';

          // 4) Salvar com sucesso e reabrir -> confirma persistencia e zeros a esquerda no codigo_legado
          __setFailNextSave(null);
          findSaveBtn().click();
          await wait(() => __getSavedPayloads().length === 1, 'saved payload 1');
          const persisted = __getStoreRecord();
          out.savedPayloadLegado = persisted?.codigo_legado;
          out.savedPayloadWhatsapp = persisted?.whatsapp;

          window.__reopenRecord({ ...persisted, updated_date: '2026-11-30T11:00:00.000Z' });
          const reopenedLegado = await wait(() => document.querySelector('#fornecedor_codigo_legado'), 'reopened legado');
          out.reopenedLegadoValue = reopenedLegado.value;

          activateTab('Contato e Endereço');
          const reopenedEmail = await wait(() => document.querySelector('#email'), 'reopened email');
          out.reopenedContactFields = {
            email: reopenedEmail.value,
            telefone: document.querySelector('#telefone')?.value,
            whatsapp: document.querySelector('#whatsapp')?.value,
            endereco: document.querySelector('#endereco')?.value,
          };

          // 5) Acesso somente leitura: banner visivel, campos desabilitados, salvar desabilitado e 0 escritas
          __setPerms({ canEdit: false, canCreate: false, isAdmin: false });
          window.__reopenRecord({ ...persisted, updated_date: '2026-11-30T12:00:00.000Z' });
          const roBanner = await wait(() => document.querySelector('[data-fornecedor-readonly="true"]'), 'readonly banner');
          const roSaveBtn = findSaveBtn();
          const roFieldset = document.querySelector('fieldset');
          const roNomeInput = document.querySelector('#nome');
          if (roSaveBtn) roSaveBtn.click();
          await new Promise((r) => setTimeout(r, 80));

          out.readOnly = {
            bannerText: roBanner.textContent || '',
            saveDisabled: Boolean(!roSaveBtn || roSaveBtn.disabled),
            fieldsetDisabled: Boolean(roFieldset?.disabled),
            nomeMatchesDisabled: Boolean(roNomeInput?.matches(':disabled')),
            totalWritesAfterReadOnlyClick: __getSavedPayloads().length,
          };

          // 6) Novo fornecedor (sem legado): payload omite codigo_legado/source_system/legacy_id/migration_batch vazios
          __setPerms({ canEdit: true, canCreate: true, canDelete: true, isAdmin: true });
          const writesBeforeCreate = __getSavedPayloads().length;
          window.__reopenRecord(null);
          const novoNome = await wait(() => {
            const el = document.querySelector('#nome');
            return el && !document.querySelector('[data-fornecedor-readonly="true"]') ? el : null;
          }, 'novo fornecedor form');
          const novoRazao = document.querySelector('#razao_social');
          setInputVal(novoNome, 'Fornecedor Novo Sintetico');
          if (novoRazao) setInputVal(novoRazao, 'Fornecedor Novo Sintetico LTDA');
          findSaveBtn().click();
          await wait(() => __getSavedPayloads().length === writesBeforeCreate + 1, 'novo fornecedor salvo');
          const created = __getSavedPayloads()[writesBeforeCreate];
          out.createOmitsEmptyLegacy = {
            hasCodigoLegadoKey: Object.prototype.hasOwnProperty.call(created, 'codigo_legado'),
            hasSourceSystemKey: Object.prototype.hasOwnProperty.call(created, 'source_system'),
            hasLegacyIdKey: Object.prototype.hasOwnProperty.call(created, 'legacy_id'),
            hasMigrationBatchKey: Object.prototype.hasOwnProperty.call(created, 'migration_batch'),
            nome: created.nome,
          };

          return out;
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
        name: "fornecedor-mounted-mocks",
        setup(b) {
          const modules = {
            context: `
              let failNextSave = null;
              let savedPayloads = [];
              let storeRecord = null;
              export const __setFailNextSave = (msg) => { failNextSave = msg; };
              export const __getSavedPayloads = () => savedPayloads;
              export const __getStoreRecord = () => storeRecord;
              export const useContextoVisual = () => ({
                contexto: 'empresa',
                estaNoGrupo: false,
                grupoAtual: { id: '11111111-1111-4111-8111-111111111111', nome_do_grupo: 'Grupo CPA' },
                empresaAtual: { id: '22222222-2222-4222-8222-222222222222', group_id: '11111111-1111-4111-8111-111111111111', nome_fantasia: 'CPA Matriz' },
                createInContext: async (_entity, payload) => {
                  if (failNextSave) throw new Error(failNextSave);
                  const saved = { id: 'forn-new-1', ...payload };
                  savedPayloads.push(saved);
                  storeRecord = saved;
                  return saved;
                },
                updateInContext: async (_entity, id, payload) => {
                  if (failNextSave) throw new Error(failNextSave);
                  const saved = { id, ...payload };
                  savedPayloads.push(saved);
                  storeRecord = saved;
                  return saved;
                },
                deleteInContext: async () => ({}),
              });
              export default useContextoVisual;
            `,
            permissions: `
              let perms = { canEdit: true, canCreate: true, canDelete: true, isAdmin: true };
              export const __setPerms = (next) => { perms = { ...perms, ...next }; };
              export default function usePermissions() {
                return {
                  isLoading: false,
                  isAdmin: () => perms.isAdmin,
                  canCreate: () => perms.canCreate,
                  canEdit: () => perms.canEdit,
                  canDelete: () => perms.canDelete,
                  hasFieldPermission: () => perms.canEdit,
                  hasPermission: () => perms.canEdit,
                  hasPermissionKey: () => perms.canEdit,
                };
              }
            `,
            toast: `export const useToast = () => ({ toast: () => {} });`,
            buscaPublica: `import React from 'react'; export function BotaoBuscaAutomatica() { return null; }`,
          };

          b.onResolve({ filter: /^@\// }, (args) => {
            const rel = args.path.slice(2);
            if (rel === "components/lib/useContextoVisual") return { namespace: "fn-mock", path: "context" };
            if (rel === "components/lib/usePermissions") return { namespace: "fn-mock", path: "permissions" };
            if (rel === "components/ui/use-toast") return { namespace: "fn-mock", path: "toast" };
            if (rel === "components/lib/BuscaDadosPublicos") return { namespace: "fn-mock", path: "buscaPublica" };
            return null;
          });

          b.onLoad({ filter: /.*/, namespace: "fn-mock" }, ({ path }) => ({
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

  const profile = await mkdtemp(join(tmpdir(), "erp-forn-browser-"));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const child = spawn(
    binary,
    ["--headless", "--disable-gpu", "--no-sandbox", "--no-first-run", "--no-default-browser-check", `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}`],
    { stdio: "ignore", windowsHide: true },
  );
  child.on("error", (error) => finish({ error: error.code }));
  const timer = setTimeout(() => finish({ error: "FORNECEDOR_BROWSER_TIMEOUT" }), 30000);

  try {
    const res = await report;
    assert.equal(res.error, undefined, JSON.stringify(res));
    assert.equal(res.initialLegadoValue, "000456", "codigo_legado preserva zeros a esquerda");
    assert.equal(res.initialLegadoDisabled, true, "codigo_legado importado e somente leitura");
    assert.equal(res.legadoBadgePresent, true);
    assert.equal(res.provenanceVisible, true);
    assert.deepEqual(res.initialContactFields, {
      email: "vendas@acossul.exemplo",
      telefone: "(11) 3000-1111",
      whatsapp: "(11) 98888-1111",
      endereco: "Av Industrial, 100",
      cobrancaEndereco: "Av Paulista, 500",
    });
    assert.match(res.saveErrorText, /503/);
    assert.equal(res.draftPreservedAfterError, true, "Rascunho preservado apos falha de salvamento");
    assert.equal(res.savedPayloadLegado, "000456", "Payload salvo preserva zeros a esquerda no codigo_legado");
    assert.equal(res.savedPayloadWhatsapp, "(11) 97777-2222");
    assert.equal(res.reopenedLegadoValue, "000456");
    assert.deepEqual(res.reopenedContactFields, {
      email: "compras@acossul.exemplo",
      telefone: "(11) 3000-9999",
      whatsapp: "(11) 97777-2222",
      endereco: "Rodovia Anhanguera, Km 25",
    });
    assert.match(res.readOnly.bannerText, /Modo somente leitura/);
    assert.equal(res.readOnly.saveDisabled, true);
    assert.equal(res.readOnly.fieldsetDisabled, true);
    assert.equal(res.readOnly.nomeMatchesDisabled, true);
    assert.equal(res.readOnly.totalWritesAfterReadOnlyClick, 1, "Perfil somente leitura executa ZERO novas gravacoes");
    assert.equal(res.createOmitsEmptyLegacy.hasCodigoLegadoKey, false, "Novo fornecedor omite codigo_legado vazio");
    assert.equal(res.createOmitsEmptyLegacy.hasSourceSystemKey, false, "Novo fornecedor omite source_system vazio");
    assert.equal(res.createOmitsEmptyLegacy.hasLegacyIdKey, false, "Novo fornecedor omite legacy_id vazio");
    assert.equal(res.createOmitsEmptyLegacy.hasMigrationBatchKey, false, "Novo fornecedor omite migration_batch vazio");
    assert.match(res.createOmitsEmptyLegacy.nome || "", /Fornecedor Novo Sintetico/);

    t.diagnostic("Mounted Chrome CadastroFornecedorCompleto test passed (edit, save error preserving draft, save+reopen preserving leading zeros, read-only, omit empty legacy on create)");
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
