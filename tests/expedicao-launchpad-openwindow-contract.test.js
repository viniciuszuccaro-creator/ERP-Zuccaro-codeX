/**
 * Interação launchpad → openWindow (sem browser): contrato estático no tip #197.
 * Prova que o clique do card chama handleModuleClick → openWindow (não é dead-end).
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

test('Expedicao launchpad: card clique → handleModuleClick → openWindow', async () => {
  const expedicao = await readFile(new URL('../src/pages/Expedicao.jsx', import.meta.url), 'utf8');
  const grid = await readFile(new URL('../src/components/expedicao/expedicao-launchpad/ModulosGridExpedicao.jsx', import.meta.url), 'utf8');
  const card = await readFile(new URL('../src/components/financeiro/LaunchpadCard.jsx', import.meta.url), 'utf8');
  const renderer = await readFile(new URL('../src/components/lib/WindowRenderer.jsx', import.meta.url), 'utf8');
  const modal = await readFile(new URL('../src/components/lib/WindowModal.jsx', import.meta.url), 'utf8');
  const shell = await readFile(new URL('../src/components/layout/AppLayoutShell.jsx', import.meta.url), 'utf8');
  const manager = await readFile(new URL('../src/components/lib/WindowManager.jsx', import.meta.url), 'utf8');
  const romaneio = await readFile(new URL('../src/components/logistica/IntegracaoRomaneio.jsx', import.meta.url), 'utf8');
  const hydrate = await readFile(new URL('../src/api/localBase44Client.js', import.meta.url), 'utf8');

  assert.match(expedicao, /const \{ openWindow \} = useWindow/);
  assert.match(expedicao, /const handleModuleClick = \(module\) =>/);
  assert.match(expedicao, /openWindow\(\s*module\.component/);
  assert.match(expedicao, /ModulosGridExpedicao modules=\{allowedModules\} onModuleClick=\{handleModuleClick\}/);
  assert.match(expedicao, /isPedidoStatusElegivelRomaneio/);
  assert.match(grid, /onClick=\{\(\) => onModuleClick\(module\)\}/);
  assert.match(card, /onClick=\{\(e\) =>/);
  assert.match(card, /e\.stopPropagation\(\);\s*onClick\?\.\(e\);/);
  assert.match(card, /data-action=\{dataAction\}/);
  assert.match(shell, /<WindowRenderer\s*\/>/);
  assert.match(renderer, /windows\.map/);
  assert.match(modal, /data-testid="erp-window"/);
  assert.match(modal, /data-window-title=/);
  assert.match(manager, /viewportW/);
  assert.match(manager, /Math\.min\(requestedW/);
  assert.match(romaneio, /resolveEmpresaOperacionalExpedicao/);
  assert.match(hydrate, /preservedTenantContext/);
  assert.match(hydrate, /if \(allowedEntities\)/);
});

test('window callbacks close on success, preserve rejected saves and isolate each module', async () => {
  const { default: ts } = await import('typescript');
  const { runInNewContext } = await import('node:vm');
  const source = await readFile(new URL('../src/components/lib/WindowRenderer.jsx', import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true },
  });

  const closed = [];
  const failure = new Error('synthetic save failure');
  const rejected = Promise.reject(failure);
  const successful = Promise.resolve('saved');
  const windows = [
    { id: 'failed', component: 'form', props: { onSubmit: () => rejected } },
    { id: 'saved', component: 'form', props: { onSuccess: () => successful } },
    { id: 'sync', component: 'form', props: { onSubmit: () => 'saved' } },
  ];
  const modules = {
    react: { createElement: (type, props, children) => ({ type, props, children }) },
    './WindowManager': { useWindowManager: () => ({ windows, closeWindow: id => closed.push(id) }) },
    './WindowModal': 'modal',
    './ErrorBoundary': 'boundary',
    'framer-motion': { AnimatePresence: 'presence' },
  };
  const context = { exports: {}, Promise, require: name => modules[name] };
  runInNewContext(outputText, context);
  const rendered = context.exports.default();
  assert.equal(rendered.children.length, 3);
  assert.ok(rendered.children.every(modal => modal.children.type === 'boundary'));

  const [failed, saved, sync] = Array.from(rendered.children, modal => modal.children.children.props);
  assert.equal(failed.onSubmit(), rejected);
  await assert.rejects(rejected, error => error === failure);
  assert.deepEqual(closed, []);
  assert.equal(saved.onSuccess(), successful);
  await successful;
  assert.equal(sync.onSubmit(), 'saved');
  assert.deepEqual(closed, ['saved', 'sync']);
});
