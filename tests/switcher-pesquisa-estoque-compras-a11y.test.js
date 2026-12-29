/**
 * Recorte 40 — EmpresaSwitcher, PesquisaUniversal, Timeline, Estoque, Compras, Auditoria a11y.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('EmpresaSwitcher: busca tipada multiempresa', () => {
  const src = readFileSync('src/components/EmpresaSwitcher.jsx', 'utf8');
  assert.match(src, /type="search"/);
  assert.match(src, /aria-label="Buscar empresa por nome ou CNPJ"/);
  assert.match(src, /placeholder="Buscar empresa por nome ou CNPJ…"/);
  assert.match(src, /data-action="empresa-switcher-busca"/);
  assert.match(src, /ChevronDown[\s\S]{0,40}?aria-hidden/);
});

test('PesquisaUniversal: type=search + aria-busy + empty status', () => {
  const src = readFileSync('src/components/PesquisaUniversal.jsx', 'utf8');
  assert.match(src, /type="search"/);
  assert.match(src, /aria-label="Pesquisa universal em todos os módulos"/);
  assert.match(src, /aria-busy=\{buscando \? 'true' : 'false'\}/);
  assert.match(src, /placeholder="Pesquisar em TODOS os módulos: nome, CPF, CNPJ, email, telefone, descrição…"/);
  assert.match(src, /role="status"/);
  assert.match(src, /data-action="pesquisa-universal"/);
});

test('TimelineCliente + Movimentacoes + Compras + Auditoria: buscas tipadas', () => {
  const timeline = readFileSync('src/components/cliente/TimelineCliente.jsx', 'utf8');
  const mov = readFileSync('src/components/estoque/MovimentacoesTab.jsx', 'utf8');
  const oc = readFileSync('src/components/compras/OrdensCompraHeader.jsx', 'utf8');
  const forn = readFileSync('src/components/compras/FornecedoresTabOptimized.jsx', 'utf8');
  const logs = readFileSync('src/components/auditoria/LogsAuditoria.jsx', 'utf8');
  assert.match(timeline, /type="search"/);
  assert.match(timeline, /aria-label="Buscar na timeline do cliente"/);
  assert.match(timeline, /placeholder="Buscar na timeline…"/);
  assert.match(mov, /type="search"/);
  assert.match(mov, /aria-label="Buscar movimentações de estoque por produto, documento, lote ou responsável"/);
  assert.match(oc, /type="search"/);
  assert.match(oc, /aria-label="Buscar ordens de compra por OC, fornecedor, status, solicitante ou centro de custo"/);
  assert.match(forn, /type="search"/);
  assert.match(forn, /aria-label="Buscar fornecedores por nome, documento, telefone, e-mail, categoria ou tipo"/);
  assert.match(logs, /htmlFor="logs-auditoria-usuario"/);
  assert.match(logs, /type="search"/);
  assert.match(logs, /placeholder="Buscar…"/);
});

test('PesquisaUniversal drops pending results once the term or context is abandoned', async () => {
  const { default: ts } = await import('typescript');
  const { runInNewContext } = await import('node:vm');
  const source = readFileSync('src/components/PesquisaUniversal.jsx', 'utf8');
  const { outputText } = ts.transpileModule(source + '\nexport { PesquisaNoEscopo };', {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true },
  });
  const updates = [];
  let cleanup;
  let executeSearch;
  let stateIndex = 0;
  let reads = 0;
  let finish;
  const pending = new Promise(resolve => { finish = resolve; });
  const modules = {
    react: {
      createElement: () => null,
      useState(initial) {
        const index = stateIndex++;
        return [index === 0 ? 'cliente' : initial, value => updates.push([index, value])];
      },
      useEffect(effect) { cleanup = effect(); },
    },
    '@/api/base44Client': {
      base44: {
        entities: new Proxy({}, { get: () => ({ list: () => { reads++; return pending; } }) }),
      },
    },
    'react-router-dom': { useNavigate: () => () => {} },
  };
  const context = {
    exports: {},
    require: name => modules[name] || {},
    setTimeout: callback => { executeSearch = callback; },
    clearTimeout: () => {},
  };
  runInNewContext(outputText, context);
  context.exports.PesquisaNoEscopo({
    open: true,
    podeBuscar: true,
    filtrarPorContexto: () => assert.fail('A resposta antiga não deve chegar ao filtro.'),
  });
  executeSearch();
  assert.ok(reads > 0);
  cleanup();
  finish([]);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(updates, []);
});
