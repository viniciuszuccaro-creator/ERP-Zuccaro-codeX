import test from 'node:test';
import { globSync } from 'node:fs';
import { build } from 'esbuild';

test('entrypoints Base44 resolvem os módulos compartilhados no checkout', async () => {
  await build({
    entryPoints: globSync('base44/functions/*/entry.ts'),
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    logOverride: { 'duplicate-object-key': 'error' },
    external: ['npm:*', 'https:*'],
    outdir: 'base44-function-imports',
    write: false,
  });
});
