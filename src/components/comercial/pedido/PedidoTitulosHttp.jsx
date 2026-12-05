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

const money = (value) => {
  if (value === null || value === undefined || value === '') return '—';
  const num = Number(value);
  return Number.isFinite(num)
    ? num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    : '—';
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
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const active = useRef(null);
  const pending = useRef(null);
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
  useEffect(() => {
    const scopeKey = [pedido.id, groupId, pedido.empresa_id, session?.token, session?.actorId, session?.groupId, session?.empresaId].join('|');
    const clear = () => {
      active.current?.abort();
      active.current = null;
      pending.current = null;
      setRows(null);
      setCatalog(null);
      setVinculos(blank);
      setPayment({ parcela: '', valor: '' });
      setBusy(false);
      setMessage('');
      notifyState({ status: 'idle', titulos: null });
    };
    if (lastScopeKey.current !== null && lastScopeKey.current !== scopeKey) {
      clear();
    }
    lastScopeKey.current = scopeKey;
    window.addEventListener(HTTP_CONTEXT_CHANGED, clear);
    return () => { window.removeEventListener(HTTP_CONTEXT_CHANGED, clear); active.current?.abort(); active.current = null; };
  }, [pedido.id, groupId, pedido.empresa_id, session?.token, session?.actorId, session?.groupId, session?.empresaId]);

  const applyTitulosRows = (nextRows) => {
    if (!Array.isArray(nextRows)) {
      setRows(null);
      pending.current = null;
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
        pending.current = null;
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
        pending.current = null;
        const msg = 'Títulos recebidos sem parcela válida (chave Pedido + parcela violada).';
        setMessage(msg);
        notifyState({ status: 'error', titulos: null, errorMessage: msg });
        return;
      }
      const compositeKey = `${rowPedidoId || expectedPedidoId}:${parcelaKey}`;
      if (seenKeys.has(compositeKey)) {
        setRows(null);
        pending.current = null;
        const msg = 'Títulos recebidos com parcelas duplicadas (chave Pedido + parcela violada).';
        setMessage(msg);
        notifyState({ status: 'error', titulos: null, errorMessage: msg });
        return;
      }
      seenKeys.add(compositeKey);
    }
    setRows(nextRows);
    notifyState({ status: nextRows.length ? 'ready' : 'empty', titulos: nextRows });
  };

  const run = async (execute, accept, { clearRowsOnError = false } = {}) => {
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
        if (error?.code === 'TITULO_NAO_ENCONTRADO') {
          applyTitulosRows([]);
        } else {
          if (clearRowsOnError || error?.status === 401 || error?.status === 403 || error?.status === 409) {
            setRows(null);
            pending.current = null;
          }
          const msg = error?.status === 409
            ? 'Contexto ou sessão alterada durante a consulta financeira.'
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
    if (pending.current?.key !== key) pending.current = { key, evento: crypto.randomUUID() };
    run((api, options) => api.baixarTitulo(pedido.id, { parcela, valor, evento: pending.current.evento }, options), result => {
      pending.current = null;
      setPayment({ parcela: '', valor: '' });
      applyTitulosRows(result.titulos);
    });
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
    {message && <p role="alert" aria-live="assertive">{message}</p>}
  </section>;
}
