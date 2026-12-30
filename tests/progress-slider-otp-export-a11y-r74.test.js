import { converterParaCSV, encodeCsvCell } from "../src/components/lib/exportacao-excel/csvCore.js";
/**
 * Recorte 74 — Progress/Slider/OTP defaults + ExportButton a11y.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Progress tem aria-label e aria-valuetext padrão', () => {
  const src = readFileSync('src/components/ui/progress.jsx', 'utf8');
  assert.match(src, /aria-label=\{ariaLabel \?\? "Progresso"\}/);
  assert.match(src, /aria-valuetext=\{ariaValueText \?\? `\$\{rounded\}%`\}/);
  assert.match(src, /role="progressbar"/);
});

test('Slider tem aria-label padrão', () => {
  const src = readFileSync('src/components/ui/slider.jsx', 'utf8');
  assert.match(src, /aria-label=\{ariaLabel \?\? "Controle deslizante"\}/);
});

test('InputOTP nomeado e separador decorativo', () => {
  const src = readFileSync('src/components/ui/input-otp.jsx', 'utf8');
  assert.match(src, /aria-label=\{ariaLabel \?\? "Código de verificação"\}/);
  assert.match(src, /role="separator" aria-hidden/);
  assert.match(src, /<Minus aria-hidden \/>/);
});

test('ExportButton a11y e mensagens com acentuação', () => {
  const src = readFileSync('src/components/ExportButton.jsx', 'utf8');
  assert.match(src, /aria-label="Exportar dados"/);
  assert.match(src, /Download className="w-4 h-4 mr-2" aria-hidden/);
  assert.match(src, /Exportação bloqueada por permissão ou contexto/);
  assert.doesNotMatch(src, /Exportacao bloqueada por permissao/);
});

test('WizardPedido Progress nomeado', () => {
  const src = readFileSync('src/components/comercial/WizardPedidoLateral.jsx', 'utf8');
  assert.match(src, /aria-label="Progresso do wizard do pedido"/);
});

test('ExportButton descarta confirmação de CSV e JSON emitida na sessão anterior', async () => {
  const source = readFileSync('src/components/ExportButton.jsx', 'utf8');
  for (const [name, format] of [['exportToCSV', 'csv'], ['exportToJSON', 'json']]) {
    const start = source.indexOf(`const ${name} = `) + `const ${name} = `.length;
    const end = source.indexOf('\n  };', start) + '\n  }'.length;
    const exportRevision = { current: 0 };
    let confirm;
    const confirmation = new Promise(resolve => { confirm = resolve; });
    const handler = new Function('exportRevision', 'canExport', 'normalizeExportRows',
      `return (${source.slice(start, end)});`)(
        exportRevision,
        value => { assert.equal(value, format); return confirmation; },
        () => assert.fail('Uma sessão anterior não pode preparar um download'),
      );
    const pending = handler();
    exportRevision.current++;
    confirm(true);
    await pending;
  }
});

test('CSV compartilha o escape de cabeçalhos e valores entre exportadores', () => {
  assert.equal(encodeCsvCell('Cliente; "Matriz"'), '"Cliente; ""Matriz"""');
  assert.equal(encodeCsvCell('Primeira linha\nSegunda linha'), '"Primeira linha\nSegunda linha"');
  assert.equal(encodeCsvCell('  - texto'), "\"'  - texto\"");
  assert.equal(encodeCsvCell(-12), '"-12"');
  assert.equal(converterParaCSV([{ nome: 'Filial, Centro' }], [{ key: 'nome', label: 'Nome "oficial"' }]),
    '"Nome ""oficial"""\n"Filial, Centro"');
});

test('download CSV libera a URL temporária após iniciar o download, inclusive quando o clique falha', () => {
  const source = readFileSync('src/components/lib/exportacao-excel/csvCore.js', 'utf8');
  const start = source.indexOf('export function baixarCSV');
  const end = source.indexOf('\n}', start) + 2;
  for (const fails of [false, true]) {
    const events = [];
    let release;
    const link = {
      download: '', style: {},
      click() {
        events.push('click');
        if (fails) throw new Error('click indisponível');
      },
      remove() { events.push('remove'); },
    };
    const download = new Function('document', 'URL', 'setTimeout',
      `${source.slice(start, end).replace('export ', '')}\nreturn baixarCSV;`)(
        { createElement: () => link, body: { appendChild: () => events.push('append') } },
        { createObjectURL: () => 'blob:csv', revokeObjectURL: url => events.push(url) },
        callback => { release = callback; },
      );
    if (fails) assert.throws(() => download('dados.csv', 'Cabeçalho'), /click indisponível/);
    else download('dados.csv', 'Cabeçalho');
    assert.equal(link.download, 'dados.csv');
    assert.deepEqual(events, ['append', 'click', 'remove']);
    release();
    assert.deepEqual(events, ['append', 'click', 'remove', 'blob:csv']);
  }
});
