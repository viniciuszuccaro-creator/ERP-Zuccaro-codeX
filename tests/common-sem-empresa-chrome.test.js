import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import esbuild from 'esbuild';

import { renderChromeDom } from './helpers/adminChrome.js';
const ROOT = process.cwd();

test('SemEmpresaBanner renderiza em Chrome real quando sem contexto ativo', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sem-emp-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import SemEmpresaBanner from '@/components/common/SemEmpresaBanner';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <div className="p-4" data-mounted="true">
            <SemEmpresaBanner modulo="Financeiro" />
          </div>
        </UserProvider>
      </QueryClientProvider>
    );
  `);

  await esbuild.build({
    entryPoints: [entryPath],
    bundle: true,
    outfile: outJs,
    format: 'esm',
    jsx: 'automatic',
    nodePaths: [path.join(ROOT, 'node_modules')],
    alias: { '@': path.join(ROOT, 'src') },
    loader: { '.png': 'dataurl' },
    define: {
      'process.env.NODE_ENV': '"production"',
      'import.meta.env': JSON.stringify({ MODE: 'test', DEV: false, PROD: true }),
    },
  });

  const html = await renderChromeDom({
    bundle: fs.readFileSync(outJs, 'utf8'),
    readySelector: "[data-mounted=\"true\"]",
    tmpDir,
  });
  assert.match(html, /data-mounted="true"/);
});
