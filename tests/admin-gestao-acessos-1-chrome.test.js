import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();

test('gestao-acessos parte 1 renderiza em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'admin-ga1-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import AccessScopeSummary from '@/components/administracao-sistema/gestao-acessos/AccessScopeSummary';
    import RBACStatsBar from '@/components/administracao-sistema/gestao-acessos/RBACStatsBar';
    import PerfilCard from '@/components/administracao-sistema/gestao-acessos/PerfilCard';
    import PerfilFormModal from '@/components/administracao-sistema/gestao-acessos/PerfilFormModal';
    import RBACDashboard from '@/components/administracao-sistema/gestao-acessos/RBACDashboard';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    function App() {
      const [formPerfil, setFormPerfil] = useState({
        nome_perfil: 'Vendedor Padrão',
        nivel_perfil: 'Operacional',
        ativo: true,
        descricao: 'Acesso comercial',
        permissoes: { comercial: { pedidos: ['visualizar', 'criar'] } },
      });

      return (
        <div className="p-4 space-y-6">
          <AccessScopeSummary
            accessScope={{ scope: 'empresa', contextoValido: true }}
            empresaAtual={{ nome_fantasia: 'Zuccaro Matriz' }}
            usuarios={[{ id: 'u1', email: 'v@z.com' }]}
            perfis={[formPerfil]}
          />
          <RBACStatsBar perfis={[formPerfil]} usuarios={[{ id: 'u1', email: 'v@z.com' }]} usuariosPerfil={[{ usuario_id: 'u1', ativo: true }]} />
          <PerfilCard perfil={formPerfil} usuariosCount={1} onEdit={() => {}} onDelete={() => {}} />
          <RBACDashboard />
          <PerfilFormModal
            perfilAberto={{ novo: false, nome_perfil: 'Vendedor Padrão' }}
            formPerfil={formPerfil}
            setFormPerfil={setFormPerfil}
            onClose={() => {}}
            onSubmit={() => {}}
          />
        </div>
      );
    }

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <App />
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

  const jsCode = fs.readFileSync(outJs, 'utf8');
  const server = http.createServer((req, res) => {
    if (req.url === '/bundle.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end(jsCode);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><html><body><div id="root"></div><script type="module" src="/bundle.js"></script></body></html>');
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    const { stdout } = await execFileAsync(process.env.CHROME_BIN || '/usr/bin/google-chrome', [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ], { timeout: 15_000 });
    assert.match(stdout, /Escopo de Governança/);
    assert.match(stdout, /Perfis RBAC/);
    assert.match(stdout, /Mapa de Permissões RBAC/);
    assert.match(stdout, /Editar: Vendedor Padrão/);
    for (const [label, role] of [['Status', 'switch'], ['Descrição', 'textarea']]) {
      const fieldId = stdout.match(new RegExp('<label[^>]+for="([^"]+)"[^>]*>' + label + '</label>'))?.[1];
      assert.ok(fieldId, 'O rótulo deve apontar para um campo: ' + label);
      const field = stdout.match(new RegExp('<[^>]+id="' + fieldId + '"[^>]*>'))?.[0];
      assert.ok(field && (role === 'switch' ? field.includes('role="switch"') : field.startsWith('<textarea')));
    }
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
