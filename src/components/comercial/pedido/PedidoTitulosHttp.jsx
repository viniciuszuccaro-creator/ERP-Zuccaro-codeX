import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createHttpApiClient } from '@/api/httpApiClient';
import { HTTP_CONTEXT_CHANGED, readErpHttpSession } from '@/api/erpHttpSession';
import usePermissions from '@/components/lib/usePermissions';
import { parseOfficialMoneyMicros, resolveTituloRowSummary } from '../centralVendas360Flow';

const ROW_BADGE_TONE = {
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  indigo: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  sky: 'bg-sky-50 text-sky-800 border-sky-200',
  violet: 'bg-violet-50 text-violet-800 border-violet-200',
  blue: 'bg-blue-50 text-blue-800 border-blue-200',
  rose: 'bg-rose-50 text-rose-800 border-rose-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
};

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const money = (value) => {
  // Keep the original decimal string through formatting, including numeric(16,2) limits.
  if (parseOfficialMoneyMicros(value) === null) return '—';
  return brl.format(value);
};
const sameScope = (a, b) => a?.token === b?.token && a?.actorId === b?.actorId && a?.groupId === b?.groupId && a?.empresaId === b?.empresaId;
const blank = { centro_custo_id: '', plano_contas_id: '' };

const parseParcelaKey = (raw) => {
  if (typeof raw === 'number') return Number.isInteger(raw) && raw >= 1 ? raw : null;
  if (typeof raw === 'string' && /^[1-9]\d*$/.test(raw.trim())) {
    const n = Number(raw.trim());
    return Number.isSafeInteger(n) && n >= 1 ? n : null;
  }
  return null;
};

const hasOpenOfficialSaldo = (row) => {
  const summary = resolveTituloRowSummary(row);
  if (summary.estado === 'estornado' || summary.estado === 'indisponivel' || summary.estado === 'quitado') {
    return false;
  }
  const micros = parseOfficialMoneyMicros(row?.saldo);
  return micros !== null && micros > 0n;
};

export default function PedidoTitulosHttp({ pedido, onTitulosStateChange = null }) {
  const { hasPermission, isLoading } = usePermissions();
  const [rows, setRows] = useState(null);
  const [vinculos, setVinculos] = useState(blank);
  const [catalog, setCatalog] = useState(null);
  const [payment, setPayment] = useState({ parcela: '', valor: '' });
  const [page, setPage] = useState(null);
  const [eventId, setEventId] = useState('');
  const [reason, setReason] = useState('');
  const [notice, setNotice] = useState('');
  const resetEvents = () => {
    setPage(null);
    setEventId('');
    setReason('');
    setNotice('');
  };
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const active = useRef(null);
  const pending = useRef(new Map());
  const lastScopeKey = useRef(null);
  const notifyState = (next) => {
    if (typeof onTitulosStateChange === 'function') onTitulosStateChange(next);
  };
  const session = readErpHttpSession();
  const groupId = pedido.group_id || pedido.grupo_id;
  const allowed = !isLoading && session?.token && session?.empresaId === pedido.empresa_id && session?.groupId === groupId;
  const canBill = allowed && hasPermission('Comercial', 'pedidos', 'faturar');
  const canView = allowed && hasPermission('Financeiro', 'contas_receber', 'visualizar');
  const canPay = allowed && hasPermission('Financeiro', 'contas_receber', 'baixar');
  const canReverse = canView && hasPermission('Financeiro', 'contas_receber', 'estornar');
  useEffect(() => {
    const scopeKey = JSON.stringify([pedido.id, groupId, pedido.empresa_id, session?.token, session?.actorId, session?.groupId, session?.empresaId]);
    const clear = () => {
      active.current?.abort();
      active.current = null;
      setRows(null);
      resetEvents();
      setCatalog(null);
      setVinculos(blank);
      setPayment({ parcela: '', valor: '' });
      setBusy(false);
      setMessage('');
      notifyState({ status: 'idle', titulos: null });
    };
    // A permission refresh invalidates the view, but not an uncertain payment in the same session.
    if (lastScopeKey.current !== null) {
      if (lastScopeKey.current !== scopeKey) pending.current.clear();
      clear();
    }
    lastScopeKey.current = scopeKey;
    const onContextChange = () => {
      if (!sameScope(session, readErpHttpSession())) pending.current.clear();
      clear();
    };
    window.addEventListener(HTTP_CONTEXT_CHANGED, onContextChange);
    return () => { window.removeEventListener(HTTP_CONTEXT_CHANGED, onContextChange); active.current?.abort(); active.current = null; };
  }, [pedido.id, groupId, pedido.empresa_id, session?.token, session?.actorId, session?.groupId, session?.empresaId, canReverse]);

  const applyTitulosRows = (nextRows) => {
    resetEvents();
    if (!Array.isArray(nextRows)) {
      setRows(null);
      const msg = 'Resposta oficial de títulos inválida.';
      setMessage(msg);
      notifyState({ status: 'error', titulos: null, errorMessage: msg });
      return;
    }
    const expectedPedidoId = String(pedido?.id || '').trim();
    const seenKeys = new Set();
    const requireRowPedidoId = typeof onTitulosStateChange === 'function';
    for (const row of nextRows) {
      const rowPedidoId = row?.pedido_id != null ? String(row.pedido_id).trim() : '';
      if ((requireRowPedidoId && !rowPedidoId) || (rowPedidoId && expectedPedidoId && rowPedidoId !== expectedPedidoId)) {
        setRows(null);
        const msg = !rowPedidoId
          ? 'Títulos recebidos sem pedido_id (chave Pedido + parcela violada).'
          : 'Títulos recebidos não pertencem ao pedido selecionado (pedido_id divergente).';
        setMessage(msg);
        notifyState({ status: 'error', titulos: null, errorMessage: msg });
        return;
      }
      const parcelaKey = parseParcelaKey(row?.parcela);
      if (parcelaKey === null) {
        setRows(null);
        const msg = 'Títulos recebidos sem parcela válida (chave Pedido + parcela violada).';
        setMessage(msg);
        notifyState({ status: 'error', titulos: null, errorMessage: msg });
        return;
      }
      const compositeKey = `${rowPedidoId || expectedPedidoId}:${parcelaKey}`;
      if (seenKeys.has(compositeKey)) {
        setRows(null);
        const msg = 'Títulos recebidos com parcelas duplicadas (chave Pedido + parcela violada).';
        setMessage(msg);
        notifyState({ status: 'error', titulos: null, errorMessage: msg });
        return;
      }
      seenKeys.add(compositeKey);
    }
    setRows(nextRows);
    notifyState({ status: nextRows.length ? 'ready' : 'empty', titulos: nextRows });
    return true;
  };

  const run = async (execute, accept, { clearRowsOnError = false, eventRequest = false } = {}) => {
    if (!allowed || active.current || !sameScope(session, readErpHttpSession())) return;
    const controller = new AbortController();
    active.current = controller;
    const api = createHttpApiClient({ getScope: () => session }).pedidos;
    setBusy(true);
    setMessage('');
    try {
      const result = await execute(api, { signal: controller.signal });
      if (!controller.signal.aborted && sameScope(session, readErpHttpSession())) accept(result);
    } catch (error) {
      if (!controller.signal.aborted && sameScope(session, readErpHttpSession())) {
        if (eventRequest && error?.status === 503 && error?.code === 'ESTORNO_INDISPONIVEL') {
          resetEvents();
          setMessage('Estorno indisponível. Nenhum estorno foi realizado. Os títulos continuam disponíveis para consulta.');
          return;
        }
        if (!eventRequest && error?.code === 'TITULO_NAO_ENCONTRADO') {
          applyTitulosRows([]);
        } else {
          // Reading titles cannot resolve the outcome of an unacknowledged payment.
          if (clearRowsOnError || error?.status === 401 || error?.status === 403 || error?.status === 409) {
            resetEvents();
            setRows(null);
          }
          const msg = error?.status === 409
            ? (eventRequest ? 'Conflito financeiro. Consulte os títulos novamente.' : 'Contexto ou sessão alterada durante a consulta financeira.')
            : (error?.status === 401 || error?.status === 403)
              ? 'Operação não autorizada.'
              : 'Operação financeira indisponível ou recusada.';
          setMessage(msg);
          notifyState({ status: 'error', titulos: null, errorMessage: msg });
        }
      }
    } finally {
      if (active.current === controller) { active.current = null; setBusy(false); }
    }
  };
  const loadCatalog = () => run((api, options) => api.vinculosContabeis(pedido.id, options),
    result => setCatalog([result.centros, result.planos]));
  const settle = () => {
    const valor = payment.valor.trim().replace(',', '.');
    if (!/^(?:0|[1-9]\d{0,13})\.\d{2}$/.test(valor) || valor === '0.00') {
      setMessage('Informe um valor positivo com duas casas decimais.');
      return;
    }
    const parcela = Number(payment.parcela);
    if (!rows?.some(row => Number(row.parcela) === parcela && hasOpenOfficialSaldo(row))) return;
    const key = JSON.stringify([parcela, valor]);
    run(async (api, options) => {
      const evento = pending.current.get(key) ?? crypto.randomUUID();
      pending.current.set(key, evento);
      const result = await api.baixarTitulo(pedido.id, { parcela, valor, evento }, options);
      const target = Array.isArray(result?.titulos) && result.titulos.find(row => row?.pedido_id === pedido.id && row.parcela === parcela);
      if (typeof result?.replay !== 'boolean' || !target ||
          !['baixa_parcial', 'quitado'].includes(resolveTituloRowSummary(target).estado)) {
        throw Error('BAIXA_INVALIDA');
      }
      return { evento, titulos: result.titulos };
    }, ({ evento, titulos }) => {
      if (!applyTitulosRows(titulos) || pending.current.get(key) !== evento) return;
      pending.current.delete(key);
      setPayment({ parcela: '', valor: '' });
    });
  };
  const selected = page?.baixas.find(item => item.evento === eventId && !item.estornado);
  const motivo = reason.trim().normalize('NFC');
  const validReason = /^[^\p{C}\p{Zl}\p{Zp}]+$/u.test(reason) && /^.{3,500}$/u.test(motivo) && /\p{L}/u.test(motivo);
  const listEvents = (parcela, cursor = null) => {
    if (!canReverse || busy) return;
    resetEvents();
    run((api, { signal }) => api.consultarBaixas(pedido.id, { parcela, limite: 25, cursor, signal }), result => {
      const items = result?.baixas;
      const next = result?.proximo_cursor;
      if (!Array.isArray(items) || items.length > 25 ||
          (next !== null && (!items.length || next !== items.at(-1)?.evento)) ||
          items.some((item, index) => item?.pedido_id !== pedido.id || item.parcela !== parcela ||
            typeof item.estornado !== 'boolean' || typeof item.evento !== 'string' ||
            !/^[a-zA-Z0-9_.:-]{1,120}$/.test(item.evento) ||
            item.evento <= (index ? items[index - 1].evento : cursor || '') ||
            typeof item.valor !== 'string' || !/^(?:0|[1-9]\d{0,13})\.\d{2}$/.test(item.valor) || item.valor === '0.00')) {
        setMessage('Resposta de baixas inválida. Consulte novamente.');
        return;
      }
      setPage({ parcela, baixas: items, next, cursor });
    }, { eventRequest: true });
  };
  const reverse = () => {
    if (!canReverse || !selected || !validReason || busy) return;
    const { parcela, evento, valor } = selected;
    run(async (api, options) => {
      const receipt = await api.estornarBaixa(pedido.id, { parcela, evento, valor, motivo }, options);
      if (options.signal.aborted || !sameScope(session, readErpHttpSession())) return;
      if (receipt?.evento !== evento || receipt.parcela !== parcela || receipt.valor !== valor ||
          typeof receipt.replay !== 'boolean') throw Error('ESTORNO_INVALIDO');
      try {
        const fresh = await api.titulos(pedido.id, options);
        return { fresh, replay: receipt.replay };
      } catch {
        // A failed read does not invalidate the confirmed financial operation.
        return { fresh: null, replay: receipt.replay };
      }
    }, ({ fresh, replay }) => {
      const key = JSON.stringify([parcela, valor]);
      if (pending.current.get(key) === evento) {
        pending.current.delete(key);
        setPayment(draft => Number(draft.parcela) === parcela && draft.valor.trim().replace(',', '.') === valor
          ? { parcela: '', valor: '' } : draft);
      }
      const target = Array.isArray(fresh) && fresh.find(row => row?.pedido_id === pedido.id && row.parcela === parcela);
      if (target && resolveTituloRowSummary(target).estado !== 'indisponivel' && applyTitulosRows(fresh)) {
        setNotice(replay ? 'Estorno já registrado. Títulos consultados novamente.' : 'Estorno registrado. Títulos consultados novamente.');
      } else {
        resetEvents();
        setRows(null);
        const msg = 'Estorno confirmado. Saldo indisponível. Consulte os títulos novamente.';
        setMessage(msg);
        notifyState({ status: 'error', titulos: null, errorMessage: msg });
      }
    }, { eventRequest: true, clearRowsOnError: true });
  };
  const hasPlannedFinanceiro = Boolean(
    (Array.isArray(pedido?.parcelas) && pedido.parcelas.length > 0)
    || (Array.isArray(pedido?.parcelas_planejadas) && pedido.parcelas_planejadas.length > 0)
    || pedido?.condicao_pagamento_id
    || pedido?.forma_pagamento
  );
  const titulosSummaries = Array.isArray(rows) ? rows.map((row) => ({ row, summary: resolveTituloRowSummary(row) })) : [];
  const hasMissingModalidade = titulosSummaries.some(({ summary }) => summary.modalidade.kind === 'indisponivel');
  const sectionEstado = busy
    ? 'loading'
    : message && !rows
      ? 'indisponivel'
      : rows === null
        ? 'idle'
        : rows.length === 0
          ? (hasPlannedFinanceiro ? 'planejado' : 'vazio')
          : titulosSummaries.some(({ summary }) => summary.estado === 'indisponivel')
            ? 'indisponivel'
            : 'pronto';

  return <section className="space-y-3 border-b pb-4" aria-label="Títulos do pedido" data-titulos-estado={sectionEstado} aria-busy={busy ? 'true' : undefined}>
    <div className="flex flex-wrap items-center gap-2">
      <h3 className="mr-auto font-semibold" id="pedido-titulos-heading">Títulos do pedido</h3>
      {canView && <Button type="button" variant="outline" disabled={busy} aria-busy={busy ? 'true' : undefined} data-action="pedido-consultar-titulos" onClick={() => run((api, options) => api.titulos(pedido.id, options), applyTitulosRows, { clearRowsOnError: true })}>Consultar títulos</Button>}
      {canBill && !rows?.length && <Button type="button" variant="outline" disabled={busy} aria-busy={busy ? 'true' : undefined} data-action="pedido-titulos-vincular" onClick={loadCatalog}>Selecionar vínculos</Button>}
    </div>
    {busy ? <p className="text-xs text-slate-500" role="status" aria-live="polite" data-testid="pedido-titulos-carregando">Carregando títulos…</p> : null}
    {canBill && catalog && !rows?.length && <div className="flex flex-wrap items-end gap-2">
      {[['centro_custo_id', 'Centro de custo'], ['plano_contas_id', 'Plano de contas']].map(([key, label], index) =>
        <div key={key} className="grid gap-1 text-sm">
          <label htmlFor={`pedido-titulo-${key}`}>{label}</label>
          <select id={`pedido-titulo-${key}`} className="rounded border p-2" value={vinculos[key]} disabled={busy} aria-label={label} onChange={e => setVinculos({ ...vinculos, [key]: e.target.value })}>
            <option value="">Selecione…</option>
            {catalog[index].map(row => <option key={row.id} value={row.id}>{row.descricao || row.nome || row.codigo}</option>)}
          </select>
        </div>)}
      <Button type="button" disabled={busy || !vinculos.centro_custo_id || !vinculos.plano_contas_id} aria-busy={busy ? 'true' : undefined} data-action="pedido-gerar-titulos"
        onClick={() => run((api, options) => api.faturar(pedido.id, vinculos, options), result => applyTitulosRows(result.titulos))}>Gerar títulos</Button>
    </div>}
    {canView && rows && (rows.length ? <div className="space-y-2 overflow-x-auto">
      <table className="w-full text-left text-sm" aria-labelledby="pedido-titulos-heading">
        <thead>
          <tr className="border-b text-xs text-slate-600">
            <th className="py-1.5 pr-2" scope="col">Parcela</th>
            <th className="py-1.5 pr-2" scope="col">Modalidade</th>
            <th className="py-1.5 pr-2" scope="col">Situação</th>
            <th className="py-1.5 pr-2" scope="col">Vencimento</th>
            <th className="py-1.5 pr-2" scope="col">Valor original</th>
            <th className="py-1.5 pr-2" scope="col">Valor recebido</th>
            <th className="py-1.5" scope="col">Saldo</th>
          </tr>
        </thead>
        <tbody>{titulosSummaries.map(({ row, summary }) => (
          <tr key={`${row.pedido_id || pedido.id}-${row.parcela}`} className="border-b last:border-b-0" data-titulo-parcela={String(row.parcela)}>
            <td className="py-1.5 pr-2 font-mono">{row.parcela}</td>
            <td className="py-1.5 pr-2" data-titulo-modalidade={summary.modalidade.kind}>
              {summary.modalidade.label || <span className="text-xs text-slate-400">Não informada</span>}
            </td>
            <td className="py-1.5 pr-2">
              <span
                className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium ${ROW_BADGE_TONE[summary.tone] || ROW_BADGE_TONE.amber}`}
                data-titulo-estado={summary.estado}
              >
                {summary.label}
              </span>
            </td>
            <td className="py-1.5 pr-2">{row.data_vencimento || '—'}</td>
            <td className="py-1.5 pr-2">{money(row.valor)}</td>
            <td className="py-1.5 pr-2">{money(row.valor_recebido)}</td>
            <td className="py-1.5 font-medium">{money(row.saldo)}</td>
          </tr>
        ))}</tbody>
      </table>
      {hasMissingModalidade && (
        <p className="text-[11px] text-slate-500" data-titulos-contrato-nota="modalidade">
          Modalidade exibida apenas quando informada pelo contrato oficial do título; “Não informada” indica campo ausente no endpoint atual.
        </p>
      )}
    </div> : <div className="space-y-1">
      <p role="status">Nenhum título encontrado.</p>
      {hasPlannedFinanceiro && (
        <p className="rounded border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900" data-titulos-planejamento="true">
          Planejamento financeiro: condição/parcelas previstas no pedido, aguardando faturamento e emissão dos títulos oficiais (nenhum recebimento ou quitação confirmado).
        </p>
      )}
    </div>)}
    {canView && canPay && rows?.some(hasOpenOfficialSaldo) && <div className="flex flex-wrap items-end gap-2">
      <div className="grid gap-1 text-sm">
        <label htmlFor="pedido-titulo-baixa-parcela">Parcela</label>
        <select id="pedido-titulo-baixa-parcela" className="rounded border p-2" disabled={busy} value={payment.parcela} aria-label="Parcela para baixa"
          onChange={e => setPayment({ ...payment, parcela: e.target.value })}>
          <option value="">Selecione…</option>
          {rows.filter(hasOpenOfficialSaldo).map(row => <option key={`${row.pedido_id || pedido.id}-${row.parcela}`} value={row.parcela}>{row.parcela}</option>)}
        </select>
      </div>
      <div className="grid gap-1 text-sm">
        <label htmlFor="pedido-titulo-baixa-valor">Valor recebido</label>
        <Input id="pedido-titulo-baixa-valor" type="text" inputMode="decimal" autoComplete="off" spellCheck={false} disabled={busy} value={payment.valor} aria-label="Valor recebido na baixa"
          onChange={e => setPayment({ ...payment, valor: e.target.value })} />
      </div>
      <Button type="button" disabled={busy || !payment.parcela || !payment.valor} aria-busy={busy ? 'true' : undefined} data-action="pedido-registrar-baixa" onClick={settle}>Registrar baixa</Button>
    </div>}
    {canReverse && rows?.length > 0 && <fieldset disabled={busy} className="space-y-2 rounded border p-3 text-sm">
      <legend className="px-1 font-medium">Estorno de baixa</legend>
      <label className="grid gap-1">Consultar baixas da parcela
        <select className="rounded border p-2" value={page?.parcela ?? ''} aria-label="Consultar baixas da parcela"
          onChange={e => e.target.value ? listEvents(Number(e.target.value)) : resetEvents()}>
          <option value="">Selecione uma parcela</option>
          {rows.map(row => <option key={row.parcela} value={row.parcela}>Parcela {row.parcela}</option>)}
        </select>
      </label>
      {page && <>
        {page.baixas.length ? <label className="grid gap-1">Baixa original
          <select className="min-w-0 rounded border p-2" aria-label="Baixa original" value={eventId}
            onChange={e => { setEventId(e.target.value); setReason(''); }}>
            <option value="">Selecione uma baixa</option>
            {page.baixas.map(item => <option key={item.evento} value={item.evento} disabled={item.estornado}>
              {money(item.valor)} · {item.evento}{item.estornado ? ' (já estornada)' : ''}
            </option>)}
          </select>
        </label> : <p role="status">Nenhuma baixa nesta página.</p>}
        {page.cursor && <Button type="button" variant="outline" onClick={() => listEvents(page.parcela)}>Primeira página</Button>}
        {page.next && <Button type="button" variant="outline" onClick={() => listEvents(page.parcela, page.next)}>Próximas baixas</Button>}
        {selected && <>
          <label className="grid gap-1">Motivo do estorno (3 a 500 caracteres, com letra)
            <Input aria-label="Motivo do estorno" required value={reason} onChange={e => setReason(e.target.value)} />
          </label>
          <p>O estorno integral de {money(selected.valor)} reabre o saldo da parcela {page.parcela}.</p>
          <Button type="button" variant="destructive" data-action="pedido-estornar-baixa" disabled={busy || !validReason} onClick={reverse}>Confirmar estorno</Button>
        </>}
      </>}
    </fieldset>}
    {notice && !message && <p role="status">{notice}</p>}
    {message && <p role="alert" aria-live="assertive">{message}</p>}
  </section>;
}
