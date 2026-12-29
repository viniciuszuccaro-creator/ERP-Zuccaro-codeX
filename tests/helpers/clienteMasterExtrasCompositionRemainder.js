import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { clienteMasterExtrasRemainder as historical } from './clienteMasterExtrasRemainder.js';

// Exact composition layer; the original extension helper and its golden stay untouched.
export const clienteMasterExtrasComposition = JSON.parse(fs.readFileSync(
  new URL('./clienteMasterExtrasCompositionManifest.json', import.meta.url), 'utf8'));
const hash = source => createHash('sha256').update(source).digest('hex');
const countOnlyHunks = {
  'server/src/services/clienteService.ts': [
    ['const limit = !options.operacao && options.limit === 0 ? 0 : Math.min(Math.max(options.limit ?? 50, 1), 200);',
      'const limit = Math.min(Math.max(options.limit ?? 50, 1), 200);'],
    ['hasMore: limit > 0 && offset + page.rows.length < page.total,', 'hasMore: offset + page.rows.length < page.total,'],
  ],
  'server/src/repositories/postgresClienteRepository.ts': [
    ['    if (!filter.operacao && !exportOptions && filter.limit === 0) return { rows: [], total };\n', ''],
  ],
  'server/src/repositories/inMemoryClienteRepository.ts': [
    ['    if (!filter.operacao && filter.limit === 0) return { rows: [], total: all.length };\n', ''],
  ],
};

const reviewedContactSchemaHunks = {
  "server/src/repositories/clienteTypes.ts": [
    [
      "\nexport const clienteContatosSchema = z.array(clienteContatoSchema).max(200);\nconst clienteContatosVersionSchema = z.string().regex(/^[a-f0-9]{64}$/);\n\nexport const clienteContatosReplaceSchema = z.object({\n  expectedVersion: clienteContatosVersionSchema,\n  contatos: clienteContatosSchema.optional(),\n}).strict().superRefine((command, ctx) => {\n",
      "\nexport const clienteContatosReplaceSchema = z.object({\n  expectedVersion: z.string().regex(/^[a-f0-9]{64}$/),\n  contatos: z.array(clienteContatoSchema).max(200).optional(),\n}).strict().superRefine((command, ctx) => {\n"
    ],
    [
      "export const clienteContatoItemSchema = clienteContatoSchema;\nexport const CLIENTE_CONTATOS_MAX = 200;\n",
      "export const clienteContatoItemSchema = clienteContatoSchema;\nexport const clienteContatosSchema = z.array(clienteContatoSchema).max(200);\nexport const CLIENTE_CONTATOS_MAX = 200;\n"
    ],
    [
      "  celular: z.string().trim().max(40).optional().nullable(),\n  contatos: clienteContatosSchema.optional(),\n  expectedVersion: clienteContatosVersionSchema.optional(),\n  status: z.string().trim().max(40).optional(),\n",
      "  celular: z.string().trim().max(40).optional().nullable(),\n  contatos: clienteContatosReplaceSchema.innerType().shape.contatos,\n  expectedVersion: clienteContatosReplaceSchema.innerType().shape.expectedVersion.optional(),\n  status: z.string().trim().max(40).optional(),\n"
    ],
    [
      "    });\n    if (!result.success) result.error.issues.forEach((issue) => ctx.addIssue({ ...issue }));\n  }\n",
      "    });\n    if (!result.success) result.error.issues.forEach((issue) => ctx.addIssue(issue));\n  }\n"
    ]
  ],
  "server/src/services/clienteLegacyNameCorrection.ts": [
    [
      "import { clienteContatosReplaceSchema, clienteContatosSchema } from '../repositories/clienteTypes.js';\n",
      "import { clienteContatosReplaceSchema } from '../repositories/clienteTypes.js';\n"
    ],
    [
      "    contatos: clienteContatosSchema.optional(), sourceProof: ndjsonProof,\n",
      "    contatos: clienteContatosReplaceSchema.innerType().shape.contatos, sourceProof: ndjsonProof,\n"
    ],
    [
      "  snapshot: z.object({ contatos: clienteContatosSchema.nullable() }).passthrough(),\n",
      "  snapshot: z.object({ contatos: clienteContatosReplaceSchema.innerType().shape.contatos.unwrap().nullable() }).passthrough(),\n"
    ]
  ]
};

export function restoreReviewedContactSchemas(file, text) {
  if (file === 'server/src/repositories/clienteTypes.ts' && text.includes('export const inscricaoEstadualSchema = ')) {
    const declaration = 'export const inscricaoEstadualSchema = z.string().trim().max(40).optional().nullable();\n\n';
    const field = 'inscricao_estadual: inscricaoEstadualSchema,';
    assert.equal(text.split(declaration).length, 2);
    assert.equal(text.split(field).length, 3);
    text = text.replace(declaration, '')
      .replaceAll(field, 'inscricao_estadual: z.string().trim().max(40).optional().nullable(),');
  }
  if (file === 'server/src/repositories/clienteTypes.ts') {
    const revised = "email: z.string().trim().email().max(180).nullable().or(z.literal('')).transform((v) => (v === '' ? null : v)).optional(),";
    text = text.replace(revised, "email: z.string().trim().email().max(180).optional().nullable().or(z.literal('')).transform((v) => (v === '' ? null : v)),");
  }
  for (const [after, before] of reviewedContactSchemaHunks[file] ?? []) {
    if (!text.includes(after)) continue;
    assert.equal(text.split(after).length, 2, `${file}: exact contact schema hunk`);
    text = text.replace(after, () => before);
  }
  return text;
}

export function clienteMasterExtrasRemainder(file, text) {
  text = restoreReviewedContactSchemas(file, text);
  const entry = clienteMasterExtrasComposition.entries[file];
  const newline = text.includes('\r\n') ? '\r\n' : '\n';
  for (const [after, before] of countOnlyHunks[file] ?? []) {
    const exact = after.replaceAll('\n', newline);
    if (!text.includes(exact)) continue;
    assert.equal(text.split(exact).length, 2, `${file}: exact count-only hunk`);
    text = text.replace(exact, () => before.replaceAll('\n', newline));
  }
  const source = text.replace(/\r\n/g, '\n');
  if (!entry) return historical(file, text);
  if (hash(source) === entry.hash) return text;
  if (!entry.hunks.some(([after]) => source.includes(after))) {
    const previous = historical(file, text);
    assert.ok(entry.ancestorHashes.includes(hash(previous.replace(/\r\n/g, '\n'))),
      `${file}: reviewed ancestor required; malformed composition cannot bypass the guard`);
    return previous;
  }
  let before = source;
  for (const [after, previous] of entry.hunks) {
    assert.equal(before.split(after).length, 2, `${file}: exact keep-both composition hunk`);
    before = before.replace(after, () => previous);
  }
  assert.equal(hash(before), entry.hash, `${file}: entire reviewed pre-composition source`);
  return text.includes('\r\n') ? before.replace(/\n/g, '\r\n') : before;
}
