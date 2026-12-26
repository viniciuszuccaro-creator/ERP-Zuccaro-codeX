import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);

function resolveChromeBinary() {
  return [process.env.CHROME_BIN, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']
    .filter(Boolean)
    .find((c) => fs.existsSync(c)) || null;
}

test('rh/ponto-eletronico renderiza pontos SP, hook e biometria com RBAC fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import BiometriaValidation from '@/components/rh/ponto-eletronico/BiometriaValidation';
    import PontosHojeList from '@/components/rh/ponto-eletronico/PontosHojeList';
    import usePontoEletronico from '@/components/rh/ponto-eletronico/usePontoEletronico';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    function HookProbe() {
      const hook = usePontoEletronico();
      return (
        <span data-testid="hook-meta">
          {JSON.stringify({
            hasHandler: typeof hook.handleRegistrarPonto === 'function',
            hasHoras: hook.calcularHorasHoje('c1'),
            isRegistering: hook.isRegistering,
          })}
        </span>
      );
    }

    function App() {
      return (
        <div>
          <HookProbe />
          <div id="pontos">
            <PontosHojeList
              pontosHoje={[
                {
                  id: 'pt1',
                  tipo: 'entrada',
                  colaborador_nome: 'Maria Souza',
                  data_hora: '2026-12-25T15:30:00Z',
                  requer_aprovacao: true,
                },
              ]}
            />
          </div>
          <div id="bio-sem-perm">
            <BiometriaValidation
              cameraAtiva={false}
              registroPonto={{ localizacao_gps: { latitude: 0, longitude: 0 }, biometria_validada: false }}
              podeCriar={false}
            />
          </div>
          <div id="bio-com-perm">
            <BiometriaValidation
              cameraAtiva={false}
              registroPonto={{ localizacao_gps: { latitude: -23.5, longitude: -46.6 }, biometria_validada: true }}
              podeCriar={true}
            />
          </div>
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
  `;

  const built = await esbuild.build({
    stdin: { contents: entry, resolveDir: process.cwd(), loader: 'jsx' },
    bundle: true,
    write: false,
    format: 'esm',
    alias: { '@': path.resolve(process.cwd(), 'src') },
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' },
  });
  const js = built.outputFiles[0].text;

  const server = http.createServer((req, res) => {
    if (req.url === '/app.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end(js);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>');
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(
      chromeBin,
      ['--headless', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    );

    const meta = JSON.parse(dom.match(/data-testid="hook-meta">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(meta.hasHandler, true);
    assert.equal(meta.hasHoras, '0h');
    assert.equal(meta.isRegistering, false);

    assert.match(dom, /Maria Souza/);
    assert.match(dom, /12:30/);
    assert.match(dom, /Requer aprovação/);

    const dis = /\sdisabled(?:=""|>)/;
    const [, semPerm, comPerm] = dom.split(/<div id="(?:bio-sem-perm|bio-com-perm)">/);
    assert.match(semPerm.match(/<button[^>]*btn-ativar-camera[^>]*>/)[0], dis);
    assert.match(semPerm.match(/<button[^>]*btn-validar-biometria[^>]*>/)[0], dis);
    assert.match(semPerm.match(/<button[^>]*btn-capturar-gps[^>]*>/)[0], dis);

    assert.doesNotMatch(comPerm.match(/<button[^>]*btn-ativar-camera[^>]*>/)[0], dis);
    assert.match(comPerm.match(/<button[^>]*btn-validar-biometria[^>]*>/)[0], dis); // já validada
    assert.doesNotMatch(comPerm.match(/<button[^>]*btn-capturar-gps[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
