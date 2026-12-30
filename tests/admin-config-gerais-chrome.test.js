import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { renderChromeDom } from './helpers/adminChrome.js';
import esbuild from 'esbuild';

const ROOT = process.cwd();

test('ParametrosGeraisPanel e ToggleConfigGlobal renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'admin-config-gerais-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import ParametrosGeraisPanel from '@/components/administracao-sistema/configuracoes-gerais/ParametrosGeraisPanel';
    import { Switch } from '@/components/ui/switch';
    import ToggleConfigGlobal from '@/components/sistema/ToggleConfigGlobal';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    function SwitchProbe() {
      const button = React.useRef(null);
      const [checked, setChecked] = React.useState(false);
      const [clicks, setClicks] = React.useState(0);
      React.useEffect(() => { button.current.click(); }, []);
      return <Switch ref={button} id="switch-com-clique" aria-label="Configuração clicável"
        checked={checked} onCheckedChange={setChecked} onClick={() => setClicks(value => value + 1)}
        data-clicks={clicks} />;
    }

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <div className="p-4 space-y-6">
            <ParametrosGeraisPanel />
            <SwitchProbe />
            <Switch id="switch-sem-valor" aria-label="Configuração sem valor" />
            <ToggleConfigGlobal configKey="teste_chrome" label="Toggle Isolado Chrome" description="Descrição teste" defaultValue={true} />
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

  const dom = await renderChromeDom({
    bundle: fs.readFileSync(outJs, 'utf8'),
    readySelector: '#switch-com-clique[aria-checked="true"][data-clicks="1"]',
    tmpDir,
  });

  assert.match(dom, /Configurações Globais do Sistema/);
  assert.match(dom, /Segurança &amp; RBAC/);
  assert.match(dom, /Toggle Isolado Chrome/);
  const unsetSwitch = dom.match(/<button[^>]*id="switch-sem-valor"[^>]*>/)?.[0];
  assert.match(unsetSwitch ?? "", /aria-checked="false"/);
  assert.match(dom, /id="switch-com-clique"[^>]*data-clicks="1"[^>]*aria-checked="true"/);
});
