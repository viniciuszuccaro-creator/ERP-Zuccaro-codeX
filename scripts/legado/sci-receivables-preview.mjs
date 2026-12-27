import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { z } from 'zod';

// #655. Contrato interno de ensaio, posterior à identificação de Empresa e Cliente.
// Datas civis já convertidas. Nenhuma leitura do SCI, resolução de vínculos ou carga.
const literal = z.string().min(1).refine(s => s === s.trim() && !/[\u0000-\u001f\u007f]/u.test(s));
const date = z.string().date().refine(s => !s.startsWith('0000'));
const cents = z.number().int().safe().nonnegative();
const scope = z.object({ empresa: literal, modalidade: literal, corte: date }).strict();
const key = scope.extend({ titulo: literal, parcela: literal });
const installment = key.extend({
  documento: literal, clienteOrigem: literal, clienteId: z.string().uuid(), pedidoId: z.string().uuid().optional(),
  movimento: date, vencimento: date, originalCentavos: cents.positive(), saldoCentavos: cents,
});
const event = key.extend({
  evento: literal, efetiva: date, valorCentavos: cents.positive(),
  remessa: literal.optional(), retorno: literal.optional(), comprovante: literal.optional(),
});
const receipt = scope.extend({
  relatorio: literal, filtros: literal,
  parcelas: z.array(installment),
  eventos: z.array(z.discriminatedUnion('tipo', [
    event.extend({ tipo: z.literal('baixa') }),
    event.extend({ tipo: z.literal('estorno'), baixaOriginal: literal }),
  ])),
  totais: z.object({
    titulos: cents, parcelas: cents, originalCentavos: cents, baixasCentavos: cents,
    estornosCentavos: cents, saldoCentavos: cents,
  }).strict(),
});

function requireProof(valid, code) {
  if (!valid) throw new Error(code);
}

const sameScope = (a, b) => a.empresa === b.empresa && a.modalidade === b.modalidade && a.corte === b.corte;
const identity = row => JSON.stringify([row.titulo, row.parcela]);

// Os objetos já passaram pelo mesmo schema estrito e só têm campos escalares.
function unique(rows, keyOf, code) {
  const map = new Map();
  for (const row of rows) {
    const key = keyOf(row);
    if (map.has(key)) requireProof(JSON.stringify(map.get(key)) === JSON.stringify(row), code);
    else map.set(key, row);
  }
  return map;
}

// Escopo esperado fornecido separadamente. Falhas estruturais e ambiguidades
// interrompem o ensaio. Ajustes, juros e descontos ainda exigem contrato próprio.
export function previewSciReceivables(expected, input) {
  const wanted = scope.safeParse(expected);
  const parsed = receipt.safeParse(input);
  requireProof(wanted.success && parsed.success, 'SCI_FORMATO');
  const data = parsed.data;
  requireProof(sameScope(wanted.data, data), 'SCI_ESCOPO');
  for (const rows of [data.parcelas, data.eventos]) {
    for (const row of rows) requireProof(sameScope(data, row), 'SCI_ESCOPO');
  }

  const items = unique(data.parcelas, identity, 'SCI_PARCELA_AMBIGUA');
  const events = unique(data.eventos, e => e.evento, 'SCI_EVENTO_AMBIGUO');
  const titles = new Set();
  const dailyChanges = new Map();
  const reversed = new Map();
  let original = 0n, paid = 0n, restored = 0n;
  for (const [key, item] of items) {
    requireProof(item.movimento <= data.corte, 'SCI_CORTE');
    titles.add(item.titulo);
    dailyChanges.set(key, new Map());
    original += BigInt(item.originalCentavos);
  }
  for (const e of events.values()) {
    const key = identity(e);
    const item = items.get(key);
    requireProof(item, 'SCI_PARCELA_AUSENTE');
    requireProof(item.movimento <= e.efetiva && e.efetiva <= data.corte, 'SCI_CORTE');
    const amount = BigInt(e.valorCentavos);
    if (e.tipo === 'baixa') {
      paid += amount;
    } else {
      const payment = events.get(e.baixaOriginal);
      requireProof(payment?.tipo === 'baixa' && identity(payment) === key && payment.efetiva <= e.efetiva,
        'SCI_REFERENCIA_ESTORNO');
      const total = (reversed.get(payment.evento) ?? 0n) + amount;
      requireProof(total <= BigInt(payment.valorCentavos), 'SCI_ESTORNO_EXCEDENTE');
      reversed.set(payment.evento, total);
      restored += amount;
    }
    const days = dailyChanges.get(key);
    const delta = e.tipo === 'baixa' ? -amount : amount;
    days.set(e.efetiva, (days.get(e.efetiva) ?? 0n) + delta);
  }

  let divergentes = 0, parcelasComFechamentoNegativo = 0;
  for (const [key, item] of items) {
    // As datas civis ISO definem a ordem entre dias, sem sequência intradiária.
    const days = dailyChanges.get(key);
    let balance = BigInt(item.originalCentavos);
    let negative = false;
    for (const day of [...days.keys()].sort()) {
      balance += days.get(day);
      if (balance < 0n) negative = true;
    }
    if (negative) parcelasComFechamentoNegativo++;
    if (negative || balance !== BigInt(item.saldoCentavos)) divergentes++;
  }
  const computed = {
    titulos: titles.size, parcelas: items.size, originalCentavos: original,
    baixasCentavos: paid, estornosCentavos: restored, saldoCentavos: original - paid + restored,
  };
  const totaisDivergentes = Object.keys(computed).filter(k => BigInt(computed[k]) !== BigInt(data.totais[k]));
  return {
    confere: divergentes === 0 && totaisDivergentes.length === 0, executavel: false,
    conciliadas: items.size - divergentes, divergentes, parcelasComFechamentoNegativo, totaisDivergentes,
    eventosUnicos: events.size, eventosRepetidos: data.eventos.length - events.size,
    parcelasRepetidas: data.parcelas.length - items.size,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [scopeFile, receiptFile, extra] = process.argv.slice(2);
  if (!scopeFile || !receiptFile || extra !== undefined) {
    console.error('Uso: node scripts/legado/sci-receivables-preview.mjs <escopo.json> <extrato.json>');
    process.exitCode = 2;
  } else {
    try {
      const expected = JSON.parse(readFileSync(scopeFile, 'utf8'));
      const input = JSON.parse(readFileSync(receiptFile, 'utf8'));
      const summary = previewSciReceivables(expected, input);
      console.log(JSON.stringify(summary));
      if (!summary.confere) process.exitCode = 1;
    } catch (error) {
      const code = /^SCI_[A-Z_]+$/.test(error?.message) ? error.message : 'SCI_ENTRADA_INVALIDA';
      console.error(JSON.stringify({ confere: false, executavel: false, erro: code }));
      process.exitCode = 2;
    }
  }
}
