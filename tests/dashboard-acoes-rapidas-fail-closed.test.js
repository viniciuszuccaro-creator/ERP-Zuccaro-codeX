/**
 * Dashboard atalhos: fail-closed sem contexto (não só disabled).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const read = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const file = 'src/components/dashboard/DashboardAcoesRapidas.jsx';

test('DashboardAcoesRapidas: contrato fail-closed — sem contexto não monta data-action', () => {
  const src = read(file);
  assert.match(src, /data-block="dashboard-acoes-rapidas"/);
  assert.match(src, /data-context-state="sem-contexto"/);
  assert.match(src, /data-context-state="pronto"/);
  assert.match(src, /if \(!hasContextoAtivo\)/);
  assert.doesNotMatch(src, /disabled=\{!hasContextoAtivo\}/);
  assert.match(src, /data-action=\{`Dashboard\.atalho\.\$\{key\}`\}/);
  assert.match(src, /Atalhos bloqueados/);
});

test('DashboardAcoesRapidas: render — sem contexto zero atalho; com contexto monta permitidos', async () => {
  const require = createRequire(import.meta.url);
  const source = read(file);
  const uiNames = [...new Set([...source.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]@\/components\/ui\/[^'"]+['"]/g)]
    .flatMap((m) => m[1].split(',').map((s) => s.trim()).filter(Boolean)))];
  const icons = [...source.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]lucide-react['"]/g)]
    .flatMap((m) => m[1].split(',').map((s) => s.trim()).filter(Boolean));
  const mocks = {
    ui: `import React from 'react';const leaf=({children,...p})=>React.createElement('button',p,children);${uiNames.map((n) => `export const ${n}=leaf;`).join('')}`,
    icons: icons.map((n) => `export const ${n}=()=>null;`).join('\n'),
    utils: "export const createPageUrl=(name)=>'/'+name;",
  };
  const bundled = await build({
    stdin: { contents: source, loader: 'jsx', resolveDir: `${process.cwd()}/src/components/dashboard`, sourcefile: file },
    write: false,
    bundle: true,
    format: 'cjs',
    platform: 'node',
    logLevel: 'silent',
    plugins: [{
      name: 'dashboard-atalhos-mocks',
      setup(builder) {
        builder.onResolve({ filter: /^react$/ }, () => ({ path: require.resolve('react'), external: true }));
        builder.onResolve({ filter: /^lucide-react$/ }, () => ({ path: 'icons', namespace: 'fixture' }));
        builder.onResolve({ filter: /^@\/components\/ui\// }, () => ({ path: 'ui', namespace: 'fixture' }));
        builder.onResolve({ filter: /^@\/utils$/ }, () => ({ path: 'utils', namespace: 'fixture' }));
        builder.onLoad({ filter: /.*/, namespace: 'fixture' }, (args) => ({
          contents: mocks[args.path],
          loader: 'jsx',
          resolveDir: process.cwd(),
        }));
      },
    }],
  });
  const module = { exports: {} };
  runInNewContext(bundled.outputFiles[0].text, { module, exports: module.exports, require, console });
  const Comp = module.exports.default;
  assert.equal(typeof Comp, 'function');

  const semContexto = renderToStaticMarkup(React.createElement(Comp, {
    hasContextoAtivo: false,
    canSeeComercial: true,
    canSeeFinanceiro: true,
  }));
  assert.match(semContexto, /data-block="dashboard-acoes-rapidas"/);
  assert.match(semContexto, /data-context-state="sem-contexto"/);
  assert.doesNotMatch(semContexto, /data-action="Dashboard\.atalho\./);

  const comContexto = renderToStaticMarkup(React.createElement(Comp, {
    hasContextoAtivo: true,
    canSeeComercial: true,
    canSeeFinanceiro: false,
    canSeeCadastros: true,
  }));
  assert.match(comContexto, /data-context-state="pronto"/);
  assert.match(comContexto, /data-action="Dashboard\.atalho\.comercial"/);
  assert.match(comContexto, /data-action="Dashboard\.atalho\.cadastros"/);
  assert.doesNotMatch(comContexto, /data-action="Dashboard\.atalho\.financeiro"/);

  const semPermissao = renderToStaticMarkup(React.createElement(Comp, {
    hasContextoAtivo: true,
  }));
  assert.equal(semPermissao, '');
});
