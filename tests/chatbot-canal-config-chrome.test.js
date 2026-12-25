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

test('chatbot/canal-config tabs renderizam controles nativos com RBAC fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import CanalTabBasico, { parseInteiroPositivoMin } from '@/components/chatbot/canal-config/CanalTabBasico';
    import CanalTabHorarios from '@/components/chatbot/canal-config/CanalTabHorarios';
    import CanalTabIA from '@/components/chatbot/canal-config/CanalTabIA';
    import CanalTabSLA from '@/components/chatbot/canal-config/CanalTabSLA';

    const meta = JSON.stringify({
      timeoutOk: parseInteiroPositivoMin('45', 1, 30),
      timeoutZero: parseInteiroPositivoMin('0', 1, 30),
    });

    createRoot(document.getElementById('root')).render(
      <div>
        <span data-testid="meta">{meta}</span>
        <div id="sem-perm">
          <CanalTabBasico canalSelecionado="WhatsApp" />
          <CanalTabHorarios />
          <CanalTabIA />
          <CanalTabSLA />
        </div>
        <div id="com-perm">
          <CanalTabBasico canalSelecionado="WhatsApp" podeEditar={true} />
          <CanalTabHorarios podeEditar={true} />
          <CanalTabIA podeEditar={true} />
          <CanalTabSLA podeEditar={true} />
        </div>
      </div>
    );
  `;

  const built = await esbuild.build({
    stdin: { contents: entry, resolveDir: process.cwd(), loader: 'jsx' },
    bundle: true, format: 'esm', jsx: 'automatic', write: false,
    alias: { '@': path.resolve('src') }, define: { 'import.meta.env': '{}' },
  });
  const js = built.outputFiles[0].text;
  const server = http.createServer((req, res) => {
    if (req.url === '/app.js') { res.writeHead(200, { 'Content-Type': 'application/javascript' }); res.end(js); return; }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>');
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(chromeBin,
      ['--headless', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });

    const meta = JSON.parse(dom.match(/data-testid="meta">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(meta.timeoutOk, 45);
    assert.equal(meta.timeoutZero, 30);

    const [, semPerm, comPerm] = dom.split(/<div id="(?:sem-perm|com-perm)">/);
    const dis = /\sdisabled(?:=""|>)/;
    for (const id of ['btn-salvar-canal-basico', 'btn-salvar-canal-horarios', 'btn-salvar-canal-ia', 'btn-salvar-canal-sla']) {
      assert.match(semPerm.match(new RegExp(`<button[^>]*${id}[^>]*>`))[0], dis);
      assert.doesNotMatch(comPerm.match(new RegExp(`<button[^>]*${id}[^>]*>`))[0], dis);
    }
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
