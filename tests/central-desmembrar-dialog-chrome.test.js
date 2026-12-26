import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

function resolveChromeBinary() {
  const cache = join(homedir(), '.cache', 'ms-playwright');
  const installed = existsSync(cache)
    ? readdirSync(cache)
      .filter((name) => /^chromium-\d+$/.test(name))
      .flatMap((name) => ['chrome-linux/chrome', 'chrome-linux64/chrome'].map((file) => join(cache, name, file)))
    : [];
  const windowsCandidates = process.platform === 'win32'
    ? [
        'C:/Program Files/Google/Chrome/Application/chrome.exe',
        'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
      ]
    : [];
  return (
    process.env.CHROME_BIN
    || [...windowsCandidates, '/usr/local/bin/google-chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', ...installed].find(existsSync)
  );
}

test('Chrome real: DesmembrarDialog exige seleção + conferência e confirma itens escolhidos', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React, { useEffect, useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import DesmembrarDialog from './src/components/comercial/DesmembrarDialog.jsx';

        const itens = [
          { id: 'i1', descricao: 'Vergalhão 10mm', quantidade: 5, unidade: 'BR', valor_total: 250 },
          { id: 'i2', descricao: 'Arame Recozido', quantidade: 2, unidade: 'KG', valor_total: 40 },
        ];

        function App() {
          const [resultado, setResultado] = useState('pendente');
          useEffect(() => {
            let step = 0;
            const iv = setInterval(() => {
              if (step === 0) {
                const cb = document.querySelector('[data-item-checkbox="i1"]');
                if (cb) { cb.click(); step = 1; }
              } else if (step === 1) {
                const rev = document.querySelector('[data-testid="desmembrar-revisado"]');
                if (rev && !rev.checked) { rev.click(); step = 2; }
              } else if (step === 2) {
                const btn = document.querySelector('[data-testid="desmembrar-confirmar"]');
                if (btn && !btn.disabled) { btn.click(); step = 3; clearInterval(iv); }
              }
            }, 40);
            return () => clearInterval(iv);
          }, []);
          return (
            <div>
              <DesmembrarDialog
                aberto={true}
                itens={itens}
                onConfirmar={(ids, rev) => setResultado(ids.join(',') + ':' + String(rev))}
              />
              <div data-testid="desmembrar-resultado">{resultado}</div>
            </div>
          );
        }
        createRoot(document.getElementById('root')).render(<App />);
      `,
    },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'browser',
    jsx: 'automatic',
    define: { 'import.meta.env': '{}' },
  });

  const js = bundle.outputFiles[0].text;
  const html = '<!doctype html><html><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>';
  const server = createServer((req, res) => {
    if (req.url === '/app.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(js);
      return;
    }
    if (req.url?.startsWith('/api/')) {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ id: 'u1', full_name: 'Operador Teste', email: 'op@teste.local' }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-desmembrar-dlg-'));

  try {
    const dom = await new Promise((resolve, reject) => {
      const child = spawn(binary, [
        '--headless=new',
        '--no-sandbox',
        '--disable-gpu',
        `--user-data-dir=${userDataDir}`,
        '--virtual-time-budget=5000',
        '--dump-dom',
        `http://127.0.0.1:${port}/`,
      ]);
      let out = '';
      let err = '';
      child.stdout.on('data', (d) => { out += d; });
      child.stderr.on('data', (d) => { err += d; });
      child.on('error', reject);
      child.on('close', (code) => (code === 0 ? resolve(out) : reject(new Error(err || `exit ${code}`))));
    });

    assert.match(dom, /Desmembrar itens/);
    const resumo = dom.match(/data-testid="desmembrar-resumo"[^>]*>([\s\S]*?)<\/span>/)?.[1] || '';
    assert.match(resumo, /^1/);
    const resultado = dom.match(/data-testid="desmembrar-resultado"[^>]*>([^<]*)</)?.[1];
    assert.equal(resultado, 'i1:true');
  } finally {
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});

test('Chrome real: DesmembrarDialog bloqueia confirmacao ao retomar pendente com dois itens e indice 7', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React, { useEffect, useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import DesmembrarDialog from './src/components/comercial/DesmembrarDialog.jsx';

        const itens = [
          { id: 'i1', descricao: 'Vergalhão 10mm', quantidade: 5, unidade: 'BR', valor_total: 250 },
          { id: 'i2', descricao: 'Arame Recozido', quantidade: 2, unidade: 'KG', valor_total: 40 },
        ];

        function App() {
          const [resultado, setResultado] = useState('bloqueado');
          useEffect(() => {
            const timer = setTimeout(() => {
              const rev = document.querySelector('[data-testid="desmembrar-revisado"]');
              if (rev && !rev.checked) rev.click();
              setTimeout(() => {
                const btn = document.querySelector('[data-testid="desmembrar-confirmar"]');
                document.body.setAttribute('data-confirmar-disabled', String(Boolean(btn?.disabled)));
                btn?.click();
                setTimeout(() => {
                  document.body.setAttribute('data-harness-ready', 'true');
                }, 50);
              }, 50);
            }, 80);
            return () => clearTimeout(timer);
          }, []);
          return (
            <div>
              <DesmembrarDialog
                aberto={true}
                itens={itens}
                modo="desmembrar"
                controle={{ operacao_id: 'op-7', acao: 'desmembrar', fase: 'pendente', indices: [7] }}
                onConfirmar={(ids, rev) => setResultado(ids.join(',') + ':' + String(rev))}
              />
              <div data-testid="desmembrar-resultado">{resultado}</div>
            </div>
          );
        }
        createRoot(document.getElementById('root')).render(<App />);
      `,
    },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'browser',
    jsx: 'automatic',
    define: { 'import.meta.env': '{}' },
  });

  const js = bundle.outputFiles[0].text;
  const html = '<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>';
  const server = createServer((req, res) => {
    if (req.url === '/app.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(js);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-desmembrar-idx7-'));

  try {
    const dom = await new Promise((resolve, reject) => {
      const child = spawn(binary, [
        '--headless=new',
        '--no-sandbox',
        '--disable-gpu',
        `--user-data-dir=${userDataDir}`,
        '--virtual-time-budget=5000',
        '--dump-dom',
        `http://127.0.0.1:${port}/`,
      ]);
      let out = '';
      let err = '';
      child.stdout.on('data', (d) => { out += d; });
      child.stderr.on('data', (d) => { err += d; });
      child.on('error', reject);
      child.on('close', (code) => (code === 0 ? resolve(out) : reject(new Error(err || `exit ${code}`))));
    });

    assert.match(dom, /data-harness-ready="true"/);
    assert.match(dom, /data-confirmar-disabled="true"/);
    assert.match(dom, /data-testid="desmembrar-selecao-invalida"/);
    const resultado = dom.match(/data-testid="desmembrar-resultado"[^>]*>([^<]*)</)?.[1];
    assert.equal(resultado, 'bloqueado');
  } finally {
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});

test('DesmembrarDialog bloqueia indices parciais [0, 7] em lista de 2 itens e permite [0, 1] e vinculada', async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React, { useEffect, useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import DesmembrarDialog from './src/components/comercial/DesmembrarDialog.jsx';

        const itens = [
          { id: 'i1', descricao: 'Vergalhão 10mm', quantidade: 5, unidade: 'BR', valor_total: 250 },
          { id: 'i2', descricao: 'Arame Recozido', quantidade: 2, unidade: 'KG', valor_total: 40 },
        ];

        function App() {
          const [etapa, setEtapa] = useState(0);
          const [resParcial, setResParcial] = useState('bloqueado');
          const [resNum0, setResNum0] = useState('bloqueado');
          const [resObj, setResObj] = useState('bloqueado');
          const [resNull1, setResNull1] = useState('bloqueado');
          const [resStr01, setResStr01] = useState('bloqueado');
          const [resDup00, setResDup00] = useState('bloqueado');
          const [resDup11, setResDup11] = useState('bloqueado');
          const [resDup01, setResDup01] = useState('pendente');
          const [resValido, setResValido] = useState('pendente');
          const [resVinculada, setResVinculada] = useState('pendente');

          const cenarios = [
            { id: 'parcial', modo: 'desmembrar', operacao_id: 'op-07', acao: 'desmembrar', fase: 'pendente', indices: [0, 7], onDone: (ids, rev) => setResParcial(ids.join(',') + ':' + String(rev)) },
            { id: 'num0', modo: 'desmembrar', operacao_id: 'op-num0', acao: 'desmembrar', fase: 'pendente', indices: 0, onDone: (ids, rev) => setResNum0(ids.join(',') + ':' + String(rev)) },
            { id: 'obj', modo: 'desmembrar', operacao_id: 'op-obj', acao: 'desmembrar', fase: 'pendente', indices: {}, onDone: (ids, rev) => setResObj(ids.join(',') + ':' + String(rev)) },
            { id: 'null1', modo: 'desmembrar', operacao_id: 'op-null1', acao: 'desmembrar', fase: 'pendente', indices: [null, 1], onDone: (ids, rev) => setResNull1(ids.join(',') + ':' + String(rev)) },
            { id: 'str01', modo: 'desmembrar', operacao_id: 'op-str01', acao: 'desmembrar', fase: 'pendente', indices: ['0,1'], onDone: (ids, rev) => setResStr01(ids.join(',') + ':' + String(rev)) },
            { id: 'dup00', modo: 'duplicar', operacao_id: 'op-dup00', acao: 'duplicar', fase: 'pendente', indices: [0, 0], onDone: (ids, rev) => setResDup00(ids.join(',') + ':' + String(rev)) },
            { id: 'dup11', modo: 'duplicar', operacao_id: 'op-dup11', acao: 'duplicar', fase: 'pendente', indices: [1, 1], onDone: (ids, rev) => setResDup11(ids.join(',') + ':' + String(rev)) },
            { id: 'dup01', modo: 'duplicar', operacao_id: 'op-dup01', acao: 'duplicar', fase: 'pendente', indices: [0, 1], onDone: (ids, rev) => setResDup01(ids.join(',') + ':' + String(rev)) },
            { id: 'valido', modo: 'desmembrar', operacao_id: 'op-01', acao: 'desmembrar', fase: 'pendente', indices: [0, 1], onDone: (ids, rev) => setResValido(ids.join(',') + ':' + String(rev)) },
            { id: 'vinculada', modo: 'desmembrar', operacao_id: 'op-vinc', acao: 'desmembrar', fase: 'vinculada', indices: [], onDone: (ids, rev) => setResVinculada(ids.join(',') + ':' + String(rev)) },
          ];
          const atual = cenarios[etapa];

          useEffect(() => {
            const c = cenarios[etapa];
            const timer = setTimeout(() => {
              const rev = document.querySelector('[data-testid="desmembrar-revisado"]');
              if (rev && !rev.checked) rev.click();
              setTimeout(() => {
                const btn = document.querySelector('[data-testid="desmembrar-confirmar"]');
                const invalida = Boolean(document.querySelector('[data-testid="desmembrar-selecao-invalida"]'));
                document.body.setAttribute('data-aberto-' + c.id, String(Boolean(btn)));
                document.body.setAttribute('data-disabled-' + c.id, String(Boolean(btn?.disabled)));
                document.body.setAttribute('data-invalida-' + c.id, String(invalida));
                btn?.click();
                setTimeout(() => {
                  if (etapa < cenarios.length - 1) {
                    setEtapa(etapa + 1);
                  } else {
                    document.body.setAttribute('data-harness-ready', 'true');
                  }
                }, 35);
              }, 35);
            }, 50);
            return () => clearTimeout(timer);
          }, [etapa]);

          return (
            <div>
              <DesmembrarDialog
                key={atual.id}
                aberto={true}
                itens={itens}
                modo={atual.modo}
                controle={{ operacao_id: atual.operacao_id, acao: atual.acao, fase: atual.fase, indices: atual.indices }}
                onConfirmar={atual.onDone}
              />
              <div data-testid="res-parcial">{resParcial}</div>
              <div data-testid="res-num0">{resNum0}</div>
              <div data-testid="res-obj">{resObj}</div>
              <div data-testid="res-null1">{resNull1}</div>
              <div data-testid="res-str01">{resStr01}</div>
              <div data-testid="res-dup00">{resDup00}</div>
              <div data-testid="res-dup11">{resDup11}</div>
              <div data-testid="res-dup01">{resDup01}</div>
              <div data-testid="res-valido">{resValido}</div>
              <div data-testid="res-vinculada">{resVinculada}</div>
            </div>
          );
        }
        createRoot(document.getElementById('root')).render(<App />);
      `,
    },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'browser',
    jsx: 'automatic',
    define: { 'import.meta.env': '{}' },
  });

  const js = bundle.outputFiles[0].text;
  const html = '<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>';
  const server = createServer((req, res) => {
    if (req.url === '/app.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(js);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-desmembrar-idx07-'));

  try {
    const dom = await new Promise((resolve, reject) => {
      const child = spawn(binary, [
        '--headless=new',
        '--no-sandbox',
        '--disable-gpu',
        `--user-data-dir=${userDataDir}`,
        '--virtual-time-budget=6000',
        '--dump-dom',
        `http://127.0.0.1:${port}/`,
      ]);
      let out = '';
      let err = '';
      child.stdout.on('data', (d) => { out += d; });
      child.stderr.on('data', (d) => { err += d; });
      child.on('error', reject);
      child.on('close', (code) => (code === 0 ? resolve(out) : reject(new Error(err || `exit ${code}`))));
    });

    assert.match(dom, /data-harness-ready="true"/);
    assert.match(dom, /data-disabled-parcial="true"/);
    assert.match(dom, /data-invalida-parcial="true"/);
    assert.match(dom, /data-aberto-num0="true"/);
    assert.match(dom, /data-disabled-num0="true"/);
    assert.match(dom, /data-invalida-num0="true"/);
    assert.match(dom, /data-aberto-obj="true"/);
    assert.match(dom, /data-disabled-obj="true"/);
    assert.match(dom, /data-invalida-obj="true"/);
    assert.match(dom, /data-aberto-null1="true"/);
    assert.match(dom, /data-disabled-null1="true"/);
    assert.match(dom, /data-invalida-null1="true"/);
    assert.match(dom, /data-aberto-str01="true"/);
    assert.match(dom, /data-disabled-str01="true"/);
    assert.match(dom, /data-invalida-str01="true"/);
    assert.match(dom, /data-disabled-dup00="true"/);
    assert.match(dom, /data-invalida-dup00="true"/);
    assert.match(dom, /data-disabled-dup11="true"/);
    assert.match(dom, /data-invalida-dup11="true"/);
    assert.match(dom, /data-disabled-dup01="false"/);
    assert.match(dom, /data-invalida-dup01="false"/);
    assert.match(dom, /data-disabled-valido="false"/);
    assert.match(dom, /data-invalida-valido="false"/);
    assert.match(dom, /data-disabled-vinculada="false"/);
    assert.match(dom, /data-invalida-vinculada="false"/);
    assert.equal(dom.match(/data-testid="res-parcial"[^>]*>([^<]*)</)?.[1], 'bloqueado');
    assert.equal(dom.match(/data-testid="res-num0"[^>]*>([^<]*)</)?.[1], 'bloqueado');
    assert.equal(dom.match(/data-testid="res-obj"[^>]*>([^<]*)</)?.[1], 'bloqueado');
    assert.equal(dom.match(/data-testid="res-null1"[^>]*>([^<]*)</)?.[1], 'bloqueado');
    assert.equal(dom.match(/data-testid="res-str01"[^>]*>([^<]*)</)?.[1], 'bloqueado');
    assert.equal(dom.match(/data-testid="res-dup00"[^>]*>([^<]*)</)?.[1], 'bloqueado');
    assert.equal(dom.match(/data-testid="res-dup11"[^>]*>([^<]*)</)?.[1], 'bloqueado');
    assert.equal(dom.match(/data-testid="res-dup01"[^>]*>([^<]*)</)?.[1], 'i1,i2:true');
    assert.equal(dom.match(/data-testid="res-valido"[^>]*>([^<]*)</)?.[1], 'i1,i2:true');
    assert.equal(dom.match(/data-testid="res-vinculada"[^>]*>([^<]*)</)?.[1], ':true');
  } finally {
    server.closeAllConnections?.();
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});

test('DesmembrarDialog estabiliza renderizacoes ao abrir sem itens, inclusive na fase vinculada', async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React, { Profiler, useEffect, useRef, useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import DesmembrarDialog from './src/components/comercial/DesmembrarDialog.jsx';

        function App() {
          const [etapa, setEtapa] = useState(0);
          const [resVinculada, setResVinculada] = useState('pendente');
          const rendersNormais = useRef(0);
          const rendersVinculada = useRef(0);

          useEffect(() => {
            const t1 = setTimeout(() => {
              const r1 = rendersNormais.current;
              setTimeout(() => {
                document.body.setAttribute('data-renders-sem-itens', String(rendersNormais.current));
                document.body.setAttribute('data-delta-sem-itens', String(rendersNormais.current - r1));
                setEtapa(1);
                setTimeout(() => {
                  const rev = document.querySelector('[data-testid="desmembrar-revisado"]');
                  if (rev && !rev.checked) rev.click();
                  setTimeout(() => {
                    const btn = document.querySelector('[data-testid="desmembrar-confirmar"]');
                    btn?.click();
                    setTimeout(() => {
                      const rv1 = rendersVinculada.current;
                      setTimeout(() => {
                        document.body.setAttribute('data-renders-vinculada-sem-itens', String(rendersVinculada.current));
                        document.body.setAttribute('data-delta-vinculada-sem-itens', String(rendersVinculada.current - rv1));
                        document.body.setAttribute('data-harness-ready', 'true');
                      }, 100);
                    }, 80);
                  }, 40);
                }, 150);
              }, 100);
            }, 120);
            return () => clearTimeout(t1);
          }, []);

          return (
            <div>
              {etapa === 0 ? (
                <Profiler id="sem-itens" onRender={() => { rendersNormais.current += 1; }}>
                  <DesmembrarDialog aberto={true} modo="desmembrar" />
                </Profiler>
              ) : (
                <Profiler id="vinculada-sem-itens" onRender={() => { rendersVinculada.current += 1; }}>
                  <DesmembrarDialog
                    aberto={true}
                    modo="desmembrar"
                    controle={{ operacao_id: 'op-vinc-sem-itens', acao: 'desmembrar', fase: 'vinculada', indices: [] }}
                    onConfirmar={(ids, rev) => setResVinculada(ids.join(',') + ':' + String(rev))}
                  />
                </Profiler>
              )}
              <div data-testid="res-vinculada-sem-itens">{resVinculada}</div>
            </div>
          );
        }
        createRoot(document.getElementById('root')).render(<App />);
      `,
    },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'browser',
    jsx: 'automatic',
    define: { 'import.meta.env': '{}' },
  });

  const js = bundle.outputFiles[0].text;
  const html = '<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>';
  const server = createServer((req, res) => {
    if (req.url === '/app.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(js);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-desmembrar-sem-itens-'));

  try {
    const dom = await new Promise((resolve, reject) => {
      const child = spawn(binary, [
        '--headless=new',
        '--no-sandbox',
        '--disable-gpu',
        `--user-data-dir=${userDataDir}`,
        '--virtual-time-budget=5000',
        '--dump-dom',
        `http://127.0.0.1:${port}/`,
      ]);
      let out = '';
      let err = '';
      child.stdout.on('data', (d) => { out += d; });
      child.stderr.on('data', (d) => { err += d; });
      child.on('error', reject);
      child.on('close', (code) => (code === 0 ? resolve(out) : reject(new Error(err || `exit ${code}`))));
    });

    assert.match(dom, /data-harness-ready="true"/);
    const rendersSemItens = Number(dom.match(/data-renders-sem-itens="(\d+)"/)?.[1] || '999');
    const deltaSemItens = Number(dom.match(/data-delta-sem-itens="(\d+)"/)?.[1] || '999');
    const rendersVincSemItens = Number(dom.match(/data-renders-vinculada-sem-itens="(\d+)"/)?.[1] || '999');
    const deltaVincSemItens = Number(dom.match(/data-delta-vinculada-sem-itens="(\d+)"/)?.[1] || '999');
    assert.ok(rendersSemItens > 0 && rendersSemItens <= 6, `renders sem itens deve estabilizar, recebido=${rendersSemItens}`);
    assert.equal(deltaSemItens, 0, `delta ocioso sem itens deve ser 0, recebido=${deltaSemItens}`);
    assert.ok(rendersVincSemItens > 0 && rendersVincSemItens <= 12, `renders vinculada sem itens deve estabilizar, recebido=${rendersVincSemItens}`);
    assert.equal(deltaVincSemItens, 0, `delta ocioso vinculada sem itens deve ser 0, recebido=${deltaVincSemItens}`);
    assert.equal(dom.match(/data-testid="res-vinculada-sem-itens"[^>]*>([^<]*)</)?.[1], ':true');
  } finally {
    server.closeAllConnections?.();
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});


