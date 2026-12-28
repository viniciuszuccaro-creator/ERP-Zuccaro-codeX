import assert from 'node:assert/strict';
import test from 'node:test';
import { loadConfig, publicConfigView } from '../src/config/env.ts';
import { createOpenAiAccessReviewProvider } from '../src/services/openAiAccessReviewProvider.ts';

const facts = { ativos: 4, inativos: 2, administradoresAtivos: 1, inativacoes: 3, reativacoes: 2, concessoesLeitura: 5, revogacoesLeitura: 1, days: 30 };
const config = { apiKey: 'fixture-key', model: 'fixture-model' };

test('OpenAI access review sends only aggregate facts and requests structured output', async () => {
  const signal = new AbortController().signal;
  const provider = createOpenAiAccessReviewProvider(config, async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/responses');
    assert.equal(options?.signal, signal);
    assert.equal(options?.redirect, 'error');
    assert.equal(new Headers(options?.headers).get('Authorization'), 'Bearer fixture-key');
    const body = JSON.parse(String(options?.body));
    assert.equal(body.model, config.model);
    assert.equal(body.store, false);
    assert.equal(body.text.format.strict, true);
    assert.deepEqual(JSON.parse(body.input), facts);
    return Response.json({
      status: 'completed',
      output: [{ type: 'message', content: [{ type: 'output_text', text: '{"resumo":"Confira os vínculos administrativos."}' }] }],
    });
  });
  const extended = { ...facts, actor_id: 'private-id', reason: 'private reason' };
  assert.deepEqual(await provider.explainAccessReview(extended, signal), { resumo: 'Confira os vínculos administrativos.' });
});

test('invalid aggregates and cancelled reviews never reach OpenAI', async () => {
  let calls = 0;
  const provider = createOpenAiAccessReviewProvider(config, async () => {
    calls += 1;
    return new Response(null, { status: 500 });
  });
  const controller = new AbortController();
  for (const ativos of [-1, 0.5, Infinity, { private: 'unexpected value' }]) {
    await assert.rejects(provider.explainAccessReview({ ...facts, ativos } as typeof facts, controller.signal));
  }
  await assert.rejects(provider.explainAccessReview({ ...facts, days: 31 }, controller.signal));
  await assert.rejects(
    provider.explainAccessReview({ ...facts, administradoresAtivos: facts.ativos + 1 }, controller.signal),
    /Active administrators cannot exceed active memberships/,
  );
  controller.abort();
  await assert.rejects(provider.explainAccessReview(facts, controller.signal));
  assert.equal(calls, 0);
});

test('OpenAI access review rejects refusals and incomplete output', async () => {
  const signal = new AbortController().signal;
  for (const response of [
    { status: 'incomplete', output: [] },
    { status: 'completed', output: [{ type: 'message', content: [{ type: 'refusal' }] }] },
  ]) {
    const provider = createOpenAiAccessReviewProvider(config, async () => Response.json(response));
    await assert.rejects(provider.explainAccessReview(facts, signal));
  }
});

test('access review stops reading a streamed response beyond the byte limit', async () => {
  let cancelled = false;
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new Uint8Array(40 * 1024));
      controller.enqueue(new Uint8Array(40 * 1024));
    },
    cancel() { cancelled = true; },
  });
  const provider = createOpenAiAccessReviewProvider(config, async () => new Response(body));
  await assert.rejects(provider.explainAccessReview(facts, new AbortController().signal), /exceeds byte limit/);
  assert.equal(cancelled, true);
});

test('access review rejects a response with invalid UTF-8 inside an otherwise valid summary', async () => {
  const envelope = JSON.stringify({
    status: 'completed',
    output: [{ type: 'message', content: [{ type: 'output_text', text: '{"resumo":"#"}' }] }],
  });
  const bytes = new TextEncoder().encode(envelope);
  bytes[bytes.indexOf(0x23)] = 0xff;
  const provider = createOpenAiAccessReviewProvider(config, async () => new Response(bytes));
  await assert.rejects(provider.explainAccessReview(facts, new AbortController().signal), TypeError);
});

test('aborting an access review cancels a pending response stream', async () => {
  const controller = new AbortController();
  let cancelled = false;
  const body = new ReadableStream<Uint8Array>({
    pull() { controller.abort(); },
    cancel() { cancelled = true; },
  }, { highWaterMark: 0 });
  const provider = createOpenAiAccessReviewProvider(config, async () => new Response(body));
  await assert.rejects(provider.explainAccessReview(facts, controller.signal), { name: 'AbortError' });
  assert.equal(cancelled, true);
});

test('access review provider config is opt-in, HML only, and excluded from public config', () => {
  const env = {
    ERP_ENV: 'hml',
    ERP_AUTH_MODE: 'supabase_user',
    ENABLE_TENANT_CONTEXT: 'true',
    DATABASE_URL: 'postgres://fixture',
    AUTH_DATABASE_URL: 'postgres://fixture-auth',
    SUPABASE_URL: 'https://example.invalid',
    SUPABASE_ANON_KEY: 'fixture-anon',
    OPENAI_API_KEY: config.apiKey,
    OPENAI_ACCESS_REVIEW_MODEL: config.model,
  };
  assert.equal(loadConfig(env).openAiAccessReview, undefined);
  const enabled = { ...env, ENABLE_ACCESS_REVIEW_AI_HML: 'true' };
  assert.throws(() => loadConfig({ ...enabled, ERP_ENV: 'prod' }), /requires authenticated HML/);
  assert.throws(() => loadConfig({ ...enabled, OPENAI_API_KEY: '' }), /OpenAI key/);
  const runtime = loadConfig(enabled);
  assert.deepEqual(runtime.openAiAccessReview, config);
  assert.doesNotMatch(JSON.stringify(publicConfigView(runtime)), /fixture-key|fixture-model/);
});
