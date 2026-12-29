import { z } from 'zod';
import type { IaProvider } from './iaContextualService.js';

const count = z.number().int().min(0).max(2_147_483_647);
const aggregateSchema = z.object({
  ativos: count,
  inativos: count,
  administradoresAtivos: count,
  inativacoes: count,
  reativacoes: count,
  concessoesLeitura: count,
  revogacoesLeitura: count,
  days: z.literal(30),
}).refine(({ ativos, administradoresAtivos }) => administradoresAtivos <= ativos, {
  path: ['administradoresAtivos'],
  message: 'Active administrators cannot exceed active memberships',
});

const responseSchema = z.object({
  status: z.literal('completed'),
  output: z.array(z.object({
    type: z.string(),
    content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional(),
  })),
});
const explanationSchema = z.object({ resumo: z.string().trim().min(1).max(1600) }).strict();

const maxResponseBytes = 64 * 1024;

async function readAccessReviewResponse(response: Response, signal: AbortSignal): Promise<unknown> {
  if (!response.body) throw new Error('OpenAI access review response unavailable');
  const reader = response.body.getReader();
  const cancel = () => { void reader.cancel().catch(() => undefined); };
  signal.addEventListener('abort', cancel, { once: true });
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    signal.throwIfAborted();
    while (true) {
      const { done, value } = await reader.read();
      signal.throwIfAborted();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxResponseBytes) throw new Error('OpenAI access review response exceeds byte limit');
      chunks.push(value);
    }
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks, bytes)));
  } catch (error) {
    cancel();
    throw error;
  } finally {
    signal.removeEventListener('abort', cancel);
    reader.releaseLock();
  }
}

export function createOpenAiAccessReviewProvider(
  config: Readonly<{ apiKey: string; model: string }>,
  fetchImpl: typeof fetch = fetch,
): Required<Pick<IaProvider, 'explainAccessReview'>> {
  return {
    async explainAccessReview(facts, signal) {
      const aggregates = aggregateSchema.parse(facts);
      signal.throwIfAborted();
      const response = await fetchImpl('https://api.openai.com/v1/responses', {
        method: 'POST',
        signal,
        redirect: 'error',
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: config.model,
          store: false,
          max_output_tokens: 700,
          instructions: 'Explique em português do Brasil os totais auditados de acesso em até dois parágrafos curtos. '
            + 'Use somente as contagens fornecidas. Não identifique pessoas, atribua causas ou conclua que há '
            + 'uma violação. Sugira o que um responsável pode conferir em uma revisão humana.',
          input: JSON.stringify(aggregates),
          text: {
            format: {
              type: 'json_schema',
              name: 'revisao_acessos',
              strict: true,
              schema: {
                type: 'object',
                properties: { resumo: { type: 'string' } },
                required: ['resumo'],
                additionalProperties: false,
              },
            },
          },
        }),
      });
      if (!response.ok) {
        void response.body?.cancel().catch(() => undefined);
        throw new Error('OpenAI access review request failed');
      }

      const parsed = responseSchema.parse(await readAccessReviewResponse(response, signal));
      const content = parsed.output.filter(item => item.type === 'message').flatMap(item => item.content ?? []);
      const messages = content.filter(item => item.type === 'output_text');
      if (content.some(item => item.type === 'refusal') || messages.length !== 1 || !messages[0].text) {
        throw new Error('OpenAI access review response unavailable');
      }
      return explanationSchema.parse(JSON.parse(messages[0].text));
    },
  };
}
