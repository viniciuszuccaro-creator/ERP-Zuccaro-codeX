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
  const candidates = [
    process.env.CHROME_BIN,
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);
  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
}

test('AssinaturaEletronica subcomponentes validam CPF, canvas e metadados SP em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel para o teste real');

  const entrySource = `
    import React, { useEffect, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import AssinaturaFormFields from '@/components/comercial/assinatura-eletronica/AssinaturaFormFields';
    import AssinaturaMetaCard from '@/components/comercial/assinatura-eletronica/AssinaturaMetaCard';
    import AssinaturaCanvas from '@/components/comercial/assinatura-eletronica/AssinaturaCanvas';
    import AssinaturaSuccessView from '@/components/comercial/assinatura-eletronica/AssinaturaSuccessView';
    import useAssinaturaCanvas from '@/components/comercial/assinatura-eletronica/useAssinaturaCanvas';
    import { isCpfValido } from '@/components/comercial/assinatura-eletronica/useAssinaturaData';

    function App() {
      const [dados, setDados] = useState({
        nome_completo: 'Vinicius Zuccaro',
        cpf: '111.111.111-11',
        email: 'invalido',
        cargo: 'Diretor',
        dispositivo: 'Desktop',
        navegador: 'Chrome',
      });

      const canvasHook = useAssinaturaCanvas();

      useEffect(() => {
        canvasHook.inicializarCanvas();
        const t = setTimeout(() => {
          document.body.setAttribute('data-cpf-invalido', String(!isCpfValido('111.111.111-11')));
          document.body.setAttribute('data-cpf-valido', String(isCpfValido('52998224725')));
          document.body.setAttribute('data-harness-ready', 'true');
        }, 120);
        return () => clearTimeout(t);
      }, []);

      return (
        <div>
          <AssinaturaFormFields dadosAssinatura={dados} setDadosAssinatura={setDados} />
          <AssinaturaMetaCard
            dadosAssinatura={dados}
            documentoId="abcdef1234567890abcdef"
            dataReferencia="2026-12-24T02:30:00Z"
          />
          <AssinaturaCanvas
            canvasRef={canvasHook.canvasRef}
            assinaturaVazia={canvasHook.assinaturaVazia}
            onIniciarDesenho={canvasHook.iniciarDesenho}
            onDesenhar={canvasHook.desenhar}
            onPararDesenho={canvasHook.pararDesenho}
            onLimpar={canvasHook.limparAssinatura}
          />
          <AssinaturaSuccessView
            dadosAssinatura={{ ...dados, cpf: '529.982.247-25' }}
            dataReferencia="2026-12-24T02:30:00Z"
            onBaixar={() => {}}
            onConcluir={() => {}}
          />
        </div>
      );
    }

    const root = createRoot(document.getElementById('root'));
    root.render(<App />);
  `;

  const built = await esbuild.build({
    stdin: {
      contents: entrySource,
      resolveDir: process.cwd(),
      loader: 'jsx',
    },
    bundle: true,
    format: 'esm',
    jsx: 'automatic',
    write: false,
    alias: { '@': path.resolve('src') },
    define: { 'import.meta.env': '{}' },
  });

  const jsBundle = built.outputFiles[0].text;
  const server = http.createServer((req, res) => {
    if (req.url === '/app.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(jsBundle);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>');
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(
      chromeBin,
      [
        '--headless',
        '--disable-gpu',
        '--no-sandbox',
        '--virtual-time-budget=3000',
        '--dump-dom',
        `http://127.0.0.1:${port}/`,
      ],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    );

    assert.match(dom, /data-harness-ready="true"/);
    assert.match(dom, /data-cpf-invalido="true"/);
    assert.match(dom, /data-cpf-valido="true"/);
    assert.match(dom, /data-testid="assinatura-erro-cpf"/);
    assert.match(dom, /data-testid="assinatura-erro-email"/);
    assert.match(dom, /data-testid="meta-ip">Registrado no servidor</);
    assert.match(dom, /data-testid="meta-data-hora">23\/12\/2026.*23:30</);
    assert.match(dom, /data-testid="btn-limpar-assinatura"[^>]*\sdisabled(?:=""|>)/);
    assert.match(dom, /data-testid="success-data-hora">23\/12\/2026.*23:30</);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
