import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const baseline = '140046d3a';
const reviewedHead = '0e45e5cfb';
const historicalFiles = new Set([
  "src/api/localBase44Client.js",
  "src/components/integracoes/TesteGoogleMaps.jsx",
  "src/components/integracoes/TesteTransportadoras.jsx",
  "tests/cursor-callback-record-state.test.js",
  "tests/cursor-identidade-consolidacao.test.js",
  "tests/cursor-residual-independent.test.js"
]);

// Test harness changes in this commit, applied before the pinned historical delta.
const reviewedHarnessChanges = {
  "tests/cursor-identidade-consolidacao.test.js": [
    [
      "import { erp1228ReviewedDelta } from './helpers/erp1228ReviewedDelta.js';\nimport { clienteConferenciaRemainder } from './helpers/consolidation81Remainder.js';\nimport test from 'node:test';\nimport assert from 'node:assert/strict';\n",
      "import { clienteConferenciaRemainder } from './helpers/consolidation81Remainder.js';\nimport test from 'node:test';\nimport assert from 'node:assert/strict';\n"
    ],
    [
      "test('operational routes and sensitive infrastructure remain unchanged by this cohort', () => {\n  for (const path of ['server/src/app.ts', 'server/src/api/router.ts',\n    'src/api/localCadastroMasterPolicy.js']) assert.equal(clienteConferenciaRemainder(path, read(path)), head(path));\n  assert.equal(httpMirrorAnnotationRemainder(erp1228ReviewedDelta('src/api/localBase44Client.js', read('src/api/localBase44Client.js'))), head('src/api/localBase44Client.js'));\n  const path = 'src/components/cadastros/cadastroEditLoadPolicy.js';\n  const annotation = ' * @param {{entityName?: string, expectedId?: string | number,\\n'\n    + ' * listRow?: Record<string, unknown> | null, fullRecord?: Record<string, unknown> | null,\\n'\n",
      "test('operational routes and sensitive infrastructure remain unchanged by this cohort', () => {\n  for (const path of ['server/src/app.ts', 'server/src/api/router.ts',\n    'src/api/localCadastroMasterPolicy.js']) assert.equal(clienteConferenciaRemainder(path, read(path)), head(path));\n  assert.equal(httpMirrorAnnotationRemainder(read('src/api/localBase44Client.js')), head('src/api/localBase44Client.js'));\n  const path = 'src/components/cadastros/cadastroEditLoadPolicy.js';\n  const annotation = ' * @param {{entityName?: string, expectedId?: string | number,\\n'\n    + ' * listRow?: Record<string, unknown> | null, fullRecord?: Record<string, unknown> | null,\\n'\n"
    ]
  ],
  "tests/guard-ofx-a1-consolidacao.test.js": [
    [
      "import { erp1228ReviewedDelta } from './helpers/erp1228ReviewedDelta.js';\nimport { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';\nconst readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, readFileSync(file, ...args));\nimport { clienteConferenciaRemainder } from './helpers/consolidation81Remainder.js';\n",
      "import { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';\nconst readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, readFileSync(file, ...args));\nimport { clienteConferenciaRemainder } from './helpers/consolidation81Remainder.js';\n"
    ],
    [
      "\ntest('operational app router and Cursor recovery remain unchanged', () => {\n  for (const path of ['server/src/app.ts', 'server/src/api/router.ts']) assert.equal(clienteConferenciaRemainder(path, read(path)), head(path));\n  assert.equal(httpMirrorAnnotationRemainder(erp1228ReviewedDelta('src/api/localBase44Client.js', read('src/api/localBase44Client.js'))), head('src/api/localBase44Client.js'));\n});\n\nconst expected = { groupId: '11111111-1111-4111-8111-111111111111', empresaId: '22222222-2222-4222-8222-222222222222', actorId: '33333333-3333-4333-8333-333333333333' };\n",
      "\ntest('operational app router and Cursor recovery remain unchanged', () => {\n  for (const path of ['server/src/app.ts', 'server/src/api/router.ts']) assert.equal(clienteConferenciaRemainder(path, read(path)), head(path));\n  assert.equal(httpMirrorAnnotationRemainder(read('src/api/localBase44Client.js')), head('src/api/localBase44Client.js'));\n});\n\nconst expected = { groupId: '11111111-1111-4111-8111-111111111111', empresaId: '22222222-2222-4222-8222-222222222222', actorId: '33333333-3333-4333-8333-333333333333' };\n"
    ]
  ],
  "tests/guard-session-http-ia-consolidacao.test.js": [
    [
      "import { erp1228ReviewedDelta } from './helpers/erp1228ReviewedDelta.js';\nimport { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';\nconst readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, readFileSync(file, ...args));\nimport test from 'node:test';\n",
      "import { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';\nconst readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, readFileSync(file, ...args));\nimport test from 'node:test';\n"
    ],
    [
      "  for (const name of ['isHttpExpedicaoEnabled', 'isHttpExpedicaoMode']) {\n    assert.equal(declaration(read(facade), name), declaration(head(facade), name));\n  }\n  assert.equal(httpMirrorAnnotationRemainder(erp1228ReviewedDelta('src/api/localBase44Client.js', read('src/api/localBase44Client.js'))), head('src/api/localBase44Client.js'));\n});\n\ntest('existing Base44 facade statements and imports remain intact outside new IA entry', () => {\n",
      "  for (const name of ['isHttpExpedicaoEnabled', 'isHttpExpedicaoMode']) {\n    assert.equal(declaration(read(facade), name), declaration(head(facade), name));\n  }\n  assert.equal(httpMirrorAnnotationRemainder(read('src/api/localBase44Client.js')), head('src/api/localBase44Client.js'));\n});\n\ntest('existing Base44 facade statements and imports remain intact outside new IA entry', () => {\n"
    ]
  ]
};
const cachedHunks = new Map();

function historicalHunks(file) {
  if (!historicalFiles.has(file)) return [];
  if (cachedHunks.has(file)) return cachedHunks.get(file);
  const diff = execFileSync('git', ['diff', '--no-ext-diff', '--unified=3', baseline, reviewedHead, '--', file], { encoding: 'utf8' });
  const hunks = diff.split(/^@@ .* @@.*\n/m).slice(1).map(hunk => {
    const lines = hunk.match(/^[ +\-].*\n/gm) ?? [];
    return [
      lines.filter(line => line[0] !== '-').map(line => line.slice(1)).join(''),
      lines.filter(line => line[0] !== '+').map(line => line.slice(1)).join(''),
    ];
  });
  assert.ok(hunks.length, file + ': reviewed history is required');
  cachedHunks.set(file, hunks);
  return hunks;
}

// Remove only exact reviewed changes; original hashes still guard the remainder.
export function erp1228ReviewedDelta(file, input) {
  const hunks = [...(reviewedHarnessChanges[file] ?? []), ...historicalHunks(file)];
  if (!hunks.length) return input;
  let source = String(input).replace(/\r\n/g, '\n');
  for (const [current, previous] of hunks) {
    assert.equal(source.split(current).length, 2, file + ': exact reviewed #1228 change');
    source = source.replace(current, () => previous);
  }
  return source;
}
