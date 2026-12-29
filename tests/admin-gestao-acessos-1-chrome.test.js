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
    import React, { useEffect, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import AccessScopeSummary from '@/components/administracao-sistema/gestao-acessos/AccessScopeSummary';
    import RBACStatsBar from '@/components/administracao-sistema/gestao-acessos/RBACStatsBar';
    import PerfilCard from '@/components/administracao-sistema/gestao-acessos/PerfilCard';
    import PerfilFormModal from '@/components/administracao-sistema/gestao-acessos/PerfilFormModal';
    import RBACDashboard from '@/components/administracao-sistema/gestao-acessos/RBACDashboard';
    import PermissoesAccordion from '@/components/administracao-sistema/gestao-acessos/PermissoesAccordion';

    const catalogo = {
      teste: { nome: 'Catálogo restrito', cor: 'blue', icone: 'Shield', secoes: { ficha: { nome: 'Ficha' } } },
    };
    const acoes = [{ id: 'visualizar', nome: 'Visualizar ficha', icone: 'Eye' }];
    const permissaoEdicao = "Sistema.Controle de Acesso.editar";

    function EditorFixture({ disabled, protegido = false }) {
      const [chamadas, setChamadas] = useState(0);
      const [abertos, setAbertos] = useState(['teste']);
      const contar = () => setChamadas((valor) => valor + 1);

      return <section data-editor={protegido ? 'protegido' : disabled ? 'leitura' : 'edicao'} data-chamadas={chamadas}>
        <PermissoesAccordion
          estruturaSistema={catalogo}
          acoes={acoes}
          permissaoEdicao={protegido ? permissaoEdicao : undefined}
          formPermissoes={{}}
          modulosExpandidos={abertos}
          onModulosExpandidosChange={setAbertos}
          onToggleModulo={contar}
          onToggleSecao={contar}
          onTogglePermissao={contar}
          disabled={disabled}
        />
      </section>;
    }

    function EditorCheck() {
      useEffect(() => {
        const timer = setTimeout(() => {
          for (const modo of ['edicao', 'leitura']) {
            const painel = document.querySelector('[data-editor="' + modo + '"]');
            const controles = [...painel.querySelectorAll('[data-action^="RBAC.Permiss"]')];
            const expansao = painel.querySelector('[aria-expanded]');
            const correto = controles.length === 3 && expansao?.getAttribute('aria-expanded') === 'true'
              && controles.every((controle) => controle.disabled === (modo === 'leitura'));
            controles.forEach((controle) => controle.click());
            setTimeout(() => {
              painel.dataset.resultado = correto
                && expansao.getAttribute('aria-expanded') === 'true'
                && painel.dataset.chamadas === (modo === 'leitura' ? '0' : '3') ? 'ok' : 'erro';
            }, 100);
          }
        }, 100);
        return () => clearTimeout(timer);
      }, []);
      return <><EditorFixture disabled={false} /><EditorFixture disabled /><EditorFixture disabled={false} protegido /></>;
    }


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
          <EditorCheck />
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
    const { stdout, stderr } = await execFileAsync(process.env.CHROME_BIN || '/usr/bin/google-chrome', [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ]);
    assert.doesNotMatch(stderr, /Uncaught[^\n]+/);
    assert.match(stdout, /Escopo de Governança/);
    assert.match(stdout, /Perfis RBAC/);
    assert.match(stdout, /Mapa de Permissões RBAC/);
    assert.match(stdout, /Editar: Vendedor Padrão/);
    assert.match(stdout, /data-editor="edicao"[^>]*data-resultado="ok"/);
    assert.match(stdout, /data-editor="leitura"[^>]*data-resultado="ok"/);
    assert.match(stdout, /data-editor="protegido"/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
