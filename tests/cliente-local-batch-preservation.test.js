import { organizacionalSourceForPath, organizacionalRemainder, pedidoSummaryRouterHunk } from './helpers/organizacionalRemainder.js';
const readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, readFileSync(file, ...args));
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { clienteLocalBatchRemainder, localBatchRoutesHunk } from './helpers/clienteLocalBatchRemainder.js';
import { clienteConferenciaRemainder } from './helpers/consolidation81Remainder.js';
import { clienteLocalOperationalRemainder } from './helpers/clienteLocalOperationalRemainder.js';

test('address review PostgreSQL suite is wired to the required database and rejects skipped runs', () => {
  const runner = readOrganizacionalSource('server/scripts/runPostgresTests.mjs', 'utf8');
  assert.match(runner, /\['LEGACY_ADDRESS_REVIEW', 'tests\/legacy-address-postgres\.test\.ts'\]/);
  assert.match(runner, /label === 'LEGACY_ADDRESS_REVIEW' \? \{ LEGACY_ADDRESS_PG_TEST_URL: process\.env\.DATABASE_URL \}/);
  assert.match(runner, /result\.status !== 0 \|\| total < 1 \|\| skipped > 0/);
});

test('local batch preserves entire prior router and historical guard comparisons', () => {
  const file = 'server/src/api/router.ts';
  const source = clienteLocalOperationalRemainder(file, readOrganizacionalSource(file, 'utf8')).replace(/\r\n/g, '\n');
  const previous = execFileSync('git', ['show', `64f0dcf2:${file}`], { encoding: 'utf8' }).replace(/\r\n/g, '\n');
  assert.equal(clienteLocalBatchRemainder(file, source, true), previous);
  assert.doesNotThrow(() => clienteConferenciaRemainder(file, source));
  for (const changed of [source + '\n// OUTSIDE_CHANGE\n',
    source.replace('req.query.cliente_id : undefined', 'req.query.cliente_id : "FORGED"'),
    source.replace('requireTenantScope, async (req', 'async (req'),
    source.replace('service.sync(', 'service.create('),
    source.replace(localBatchRoutesHunk, ''),
    source + localBatchRoutesHunk,
    source.replace('req.body));', 'req.query));')]) {
    assert.throws(() => clienteLocalBatchRemainder(file, changed, true));
  }
});

test('operational address wiring peels only exact additions and retains every ancestral byte', () => {
  for (const file of ['server/src/api/router.ts', 'src/api/httpApiClient.js', 'src/components/cadastros/CadastroClienteCompleto.jsx']) {
    const source = readOrganizacionalSource(file, 'utf8').replace(/\r\n/g, '\n');
    const previous = execFileSync('git', ['show', `84f820d823e87499b0037b0ea2c75e508369afaf:${file}`], { encoding: 'utf8' }).replace(/\r\n/g, '\n');
    assert.equal(clienteLocalOperationalRemainder(file, source), previous);
    assert.equal(clienteLocalOperationalRemainder(file, previous), previous);
    assert.notEqual(clienteLocalOperationalRemainder(file, source + '\n// OUTSIDE\n'), previous);
    if (file === 'src/api/httpApiClient.js') {
      const match = source.match(/(  const pedidos = \{\n)([\s\S]+?titulos\/baixa[^\n]*\n)/);
      assert.ok(match);
      const [, anchor, finance] = match;
      const changed = source.replace(finance, finance.replace("method: 'POST'", "method: 'PATCH'"));
      assert.throws(() => clienteLocalOperationalRemainder(file, changed));
      assert.throws(() => clienteLocalOperationalRemainder(file, source.replace(anchor + finance, anchor) + finance));
      assert.throws(() => clienteConferenciaRemainder(file, source.replace(finance, finance + finance)));
    }
    if (file.endsWith('.jsx')) {
      assert.notEqual(clienteLocalOperationalRemainder(file, source.replace('allowReviewEdit />', 'allowReviewEdit={false} />')), previous);
      continue;
    }
    const marker = file.endsWith('router.ts') ? "req.query.include_review === 'true'" : 'createClienteLocalBatchHttpApi({ request, getScope, createHttpError })';
    const forged = source.replace(marker, marker + ' + FORGED');
    assert.throws(() => file.endsWith('router.ts')
      ? clienteLocalBatchRemainder(file, forged, true)
      : clienteConferenciaRemainder(file, forged));
  }
});

// Raw source is checked before projection; this does not bless arbitrary current router text.
test('Pedido summary preserves the full prior router and rejects missing repeated modified and outside bytes', async () => {
  const file = 'server/src/api/router.ts';
  const { entregasResumoRoute } = await import('./helpers/organizacionalRemainder.js');
  const current = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  assert.equal(current.split(entregasResumoRoute).length, 2);
  const raw = current.replace(entregasResumoRoute, '');
  assert.equal(organizacionalRemainder(file, current), organizacionalRemainder(file, raw));
  for (const mutation of [current + entregasResumoRoute, current.replace('resumoEntregasSolicitadas(', 'resumoEntregasSolicitadas( ')]) {
    assert.throws(() => organizacionalRemainder(file, mutation));
  }
  const prior = execFileSync('git', ['show', '439802972c99e1ab254a0afd08c67e047c0560a3:' + file], { encoding: 'utf8' }).replace(/\r\n/g, '\n');
  const hunk = pedidoSummaryRouterHunk;
  assert.equal(raw.split(hunk.after).length, 2);
  const readOnlyMount = 'mountFornecedorRoutes(router, deps.fornecedorService, ctxFromReq, deps.config.fornecedorHttpReadOnly === true);';
  const priorMount = 'mountFornecedorRoutes(router, deps.fornecedorService, ctxFromReq);';
  assert.equal(raw.split(readOnlyMount).length, 2);
  assert.equal(raw.replace(hunk.after, () => hunk.before).replace(readOnlyMount, priorMount), prior);
  const historical = organizacionalRemainder(file, prior);
  assert.equal(organizacionalRemainder(file, raw), historical);
  for (const invalid of [raw.replace(hunk.after, ''), raw + hunk.after,
    raw.replace("req.authVerified !== true", "req.authVerified === true"),
    raw.replace("'no-store'", "'public'"),
    raw.replace('req.query.periodo_inicio, periodoFim: req.query.periodo_fim', 'undefined, periodoFim: undefined'),
    raw + '\n// OUTSIDE_SUMMARY_DELTA\n']) {
    let rejected = false;
    try { rejected = organizacionalRemainder(file, invalid) !== historical; } catch { rejected = true; }
    assert.equal(rejected, true);
  }
});

test('Group summary route projection cannot accept company limit-zero or a missing verified scope capability', () => {
  const file='server/src/api/router.ts';
  const raw=readFileSync(file,'utf8').replace(/\r\n/g,'\n');
  const expected=organizacionalRemainder(file,raw);
  for(const mutated of [
    raw.replace("value === '0' && !req.empresaId","value === '0'"),
    raw.replace('undefined, false, req.resolveAuthorizedPedidoEmpresas','undefined, false, undefined'),
  ]) {
    assert.notEqual(mutated,raw);
    assert.throws(()=>organizacionalRemainder(file,mutated));
  }
  assert.equal(typeof expected,'string');
});
