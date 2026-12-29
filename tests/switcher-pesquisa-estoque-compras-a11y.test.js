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

async function startSearch({ query, list, filtrarPorContexto }) {
  const { default: ts } = await import('typescript');
  const { runInNewContext } = await import('node:vm');
  const filters = await import('../src/components/cadastros/cadastrosSearchFilter.js');
  const source = readFileSync('src/components/PesquisaUniversal.jsx', 'utf8');
  const { outputText } = ts.transpileModule(source + '\nexport { PesquisaNoEscopo };', {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true },
  });
  const updates = [];
  let cleanup;
  let executeSearch;
  let stateIndex = 0;
  const modules = {
    react: {
      createElement: () => null,
      useState(initial) {
        const index = stateIndex++;
        return [index === 0 ? query : initial, value => updates.push([index, value])];
      },
      useEffect(effect) { cleanup = effect(); },
    },
    '@/api/base44Client': {
      base44: { entities: new Proxy({}, { get: (_, entity) => ({ list: () => list(entity) }) }) },
    },
    '@/components/cadastros/cadastrosSearchFilter': filters,
    '@/utils': { createPageUrl: page => '/' + page },
    'react-router-dom': { useNavigate: () => () => {} },
  };
  const context = {
    exports: {},
    require: name => modules[name] || {},
    setTimeout: callback => { executeSearch = callback; },
    clearTimeout: () => {},
  };
  runInNewContext(outputText, context);
  context.exports.PesquisaNoEscopo({ open: true, podeBuscar: true, filtrarPorContexto });
  executeSearch();
  return { cleanup, updates };
}

test('PesquisaUniversal drops pending results once the term or context is abandoned', async () => {
  let reads = 0;
  let finish;
  const pending = new Promise(resolve => { finish = resolve; });
  const { cleanup, updates } = await startSearch({
    query: 'cliente',
    list: () => { reads++; return pending; },
    filtrarPorContexto: () => assert.fail('A resposta antiga não deve chegar ao filtro.'),
  });
  assert.ok(reads > 0);
  cleanup();
  finish([]);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(updates, []);
});

test('PesquisaUniversal tolerates legacy field shapes while retaining the company filter', async () => {
  const rows = [
    null,
    { id: 'malformed', empresa_id: 'active', nome: {}, locais_entrega: { cidade: 'outside' }, contatos: [null] },
    { id: 'number', empresa_id: 'active', nome: 'Empresa A', cnpj: 7429 },
    { id: 'outside', empresa_id: 'other', nome: 'Empresa B', cnpj: 7429 },
  ];
  const { updates } = await startSearch({
    query: '7429',
    list: async entity => entity === 'Cliente' ? rows : { invalidList: true },
    filtrarPorContexto: records => records.filter(row => row.empresa_id === 'active'),
  });
  await new Promise(resolve => setImmediate(resolve));
  const results = updates.find(([index]) => index === 1)?.[1];
  assert.ok(results);
  assert.deepEqual(Array.from(results, row => row.url), ['/Cadastros?tab=clientes&view=number']);
});

test('PesquisaUniversal does not list records when normalization leaves an empty query', async () => {
  let reads = 0;
  const { updates } = await startSearch({
    query: '\u0301\u0301',
    list: () => { reads++; return []; },
    filtrarPorContexto: records => records,
  });
  assert.equal(reads, 0);
  assert.deepEqual(updates, [[2, false]]);
});

test('EmpresaSwitcher serializes context changes and unlocks after a failure', async () => {
  const { default: ts } = await import('typescript');
  const source = readFileSync('src/components/EmpresaSwitcher.jsx', 'utf8');
  const ast = ts.createSourceFile('EmpresaSwitcher.jsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  let handler;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === 'handleSelecaoContexto') {
      handler = node.initializer.getText(ast);
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.ok(handler);
  const calls = [];
  let fail;
  const pending = new Promise((_, reject) => { fail = reject; });
  const deps = {
    trocaEmCurso: { current: false },
    valorAtual: 'empresa:a',
    trocarParaEmpresa: { mutateAsync: id => { calls.push(['empresa', id]); return pending; } },
    trocarParaGrupo: { mutateAsync: async id => { calls.push(['grupo', id]); } },
    setOpen: () => {},
    setTermo: value => calls.push(['busca', value]),
  };
  const select = new Function(...Object.keys(deps), `return (${handler});`)(...Object.values(deps));
  const first = select('empresa:b');
  await select('grupo:c');
  assert.deepEqual(calls, [['empresa', 'b']]);
  fail(new Error('falha sintética'));
  await first;
  await select('empresa:a');
  await select('grupo:');
  await select('grupo:c');
  assert.deepEqual(calls, [['empresa', 'b'], ['grupo', 'c'], ['busca', '']]);
  assert.equal(deps.trocaEmCurso.current, false);
});

test('mobile header keeps company selection and universal search available by touch', () => {
  const layout = readFileSync('src/components/layout/AppLayoutShell.jsx', 'utf8');
  const switcher = readFileSync('src/components/EmpresaSwitcher.jsx', 'utf8');
  const company = layout.match(/<div className="([^"]+)"><EmpresaSwitcher \/><\/div>/);
  assert.ok(company);
  assert.match(company[1], /order-last w-full sm:order-none/);
  assert.doesNotMatch(company[1], /\bhidden\b/);
  const search = layout.match(/<button\b(?:(?!<button)[\s\S])*?data-action="layout-pesquisa-universal"/)?.[0];
  assert.ok(search);
  assert.match(search, /min-h-11 min-w-11/);
  assert.doesNotMatch(search, /\bhidden\b/);
  assert.match(switcher, /min-h-11 w-full sm:w-64/);
  assert.match(switcher, /--radix-select-trigger-width/);
});

test('EmpresaSwitcher searches numeric legacy CNPJ and preserves the HTTP context gate', async () => {
  const { default: ts } = await import('typescript');
  const { normalizeCadastroSearch } = await import('../src/components/cadastros/cadastrosSearchFilter.js');
  const source = readFileSync('src/components/EmpresaSwitcher.jsx', 'utf8');
  const ast = ts.createSourceFile('EmpresaSwitcher.jsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  let filter;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === 'empresasListadas') {
      filter = node.initializer.getText(ast);
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.ok(filter);
  const list = new Function('isHttpBackendMode', 'httpBound', 'empresasDisponiveis',
    'termoNormalizado', 'normalizeCadastroSearch', `return (${filter});`);
  const numeric = { id: 'a', nome_fantasia: 'Árvore', cnpj: 123456 };
  const rows = [null, numeric, { id: 'b', nome_fantasia: 'Barra', cnpj: '987654' }];
  assert.deepEqual(list(true, true, rows, '123', normalizeCadastroSearch), [numeric]);
  assert.deepEqual(list(true, true, rows, 'arvore', normalizeCadastroSearch), [numeric]);
  assert.deepEqual(list(true, false, rows, '123', normalizeCadastroSearch), []);
});
