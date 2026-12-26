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

test('remessa-retorno UI formata BRL/datas sem UTC shift e respeita RBAC fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import RemessaTab, { formatarDataCNAB, formatarBRLCNAB } from '@/components/financeiro/remessa-retorno/RemessaTab';
    import RetornoTab from '@/components/financeiro/remessa-retorno/RetornoTab';
    import HistoricoTab from '@/components/financeiro/remessa-retorno/HistoricoTab';
    import RemessaDialog from '@/components/financeiro/remessa-retorno/RemessaDialog';

    const TITULOS = [
      { id: 't1', cliente: 'Cliente 1', descricao: 'Boleto 1', data_vencimento: '2026-12-28', valor: 1500.5 },
    ];
    const ARQUIVOS = [
      { id: 'a1', tipo_arquivo: 'Remessa', banco_nome: 'Itau', numero_arquivo: 1, data_geracao: '2026-12-25', quantidade_titulos: 1, valor_total: 1500.5, status: 'Gerado', conteudo_arquivo: 'REG:1' },
    ];
    const meta = JSON.stringify({
      dataCivil: formatarDataCNAB('2026-12-28'),
      brlNeg: formatarBRLCNAB(-1),
    });

    createRoot(document.getElementById('root')).render(
      <div>
        <span data-testid="meta">{meta}</span>
        <div id="sem-perm">
          <RemessaTab titulosAptosRemessa={TITULOS} titulosSelecionados={['t1']} valorTotalSelecionado={1500.5} />
          <RetornoTab />
          <HistoricoTab arquivos={ARQUIVOS} />
          <RemessaDialog open={true} titulosSelecionados={['t1']} valorTotalSelecionado={1500.5} bancos={[{ id: 'b1', codigo: '341', nome: 'Itau' }]} />
        </div>
        <div id="com-perm">
          <RemessaTab titulosAptosRemessa={TITULOS} titulosSelecionados={['t1']} valorTotalSelecionado={1500.5} contextoValido={true} podeGerarRemessa={true} />
          <RetornoTab contextoValido={true} podeProcessarRetorno={true} />
          <HistoricoTab arquivos={ARQUIVOS} podeBaixar={true} />
          <RemessaDialog open={true} titulosSelecionados={['t1']} valorTotalSelecionado={1500.5} bancos={[{ id: 'b1', codigo: '341', nome: 'Itau' }]} contextoValido={true} podeGerarRemessa={true} />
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
    assert.equal(meta.dataCivil, '28/12/2026');
    assert.equal(meta.brlNeg, '—');

    const [, semPerm, comPerm] = dom.split(/<div id="(?:sem-perm|com-perm)">/);
    const dis = /\sdisabled(?:=""|>)/;

    assert.match(semPerm, /28\/12\/2026/);
    assert.match(semPerm, /R\$(?:&nbsp;|\s)*1\.500,50/);

    assert.match(semPerm.match(/<button[^>]*btn-gerar-remessa[^>]*>/)[0], dis);
    assert.match(semPerm.match(/<input[^>]*input-arquivo-retorno[^>]*>/)[0], dis);
    assert.match(semPerm.match(/<button[^>]*btn-baixar-cnab-a1[^>]*>/)[0], dis);
    assert.match(semPerm.match(/<button[^>]*btn-confirmar-remessa-dialog[^>]*>/)[0], dis);

    assert.doesNotMatch(comPerm.match(/<button[^>]*btn-gerar-remessa[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<input[^>]*input-arquivo-retorno[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<button[^>]*btn-baixar-cnab-a1[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<button[^>]*btn-confirmar-remessa-dialog[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
