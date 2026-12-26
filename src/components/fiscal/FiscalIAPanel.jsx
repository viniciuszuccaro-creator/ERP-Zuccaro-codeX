// Painel de apresentação e análise consultiva fiscal (recuperado do Base44: FiscalIAPanel.jsx).
// Fail-closed em RBAC, escopo grupo/empresa, parse numérico estrito e apresentação explícita de regime, vigência, finalidade e CBS/IBS.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, CheckCircle2, RefreshCw, Sparkles, TrendingUp } from 'lucide-react';

function extrairConsistente(candidatos) {
  const valores = candidatos
    .filter((v) => v !== null && v !== undefined && String(v).trim() !== '')
    .map((v) => String(v));
  if (valores.length === 0) return { ok: false, valor: null };
  const primeiro = valores[0];
  if (valores.some((v) => v !== primeiro)) return { ok: false, valor: null };
  return { ok: true, valor: primeiro };
}

function notaPertenceAoEscopo(nota, { empresaId, groupId }) {
  if (!nota || typeof nota !== 'object' || !empresaId || !groupId) return false;
  const reg = nota.registro && typeof nota.registro === 'object' ? nota.registro : null;
  const emp = extrairConsistente([
    nota.empresa_id,
    nota.empresaId,
    nota.empresa_faturamento_id,
    nota.empresaFaturamentoId,
    reg?.empresa_id,
    reg?.empresaId,
    reg?.empresa_faturamento_id,
    reg?.empresaFaturamentoId,
  ]);
  const grp = extrairConsistente([
    nota.group_id,
    nota.groupId,
    nota.grupo_id,
    nota.grupoId,
    reg?.group_id,
    reg?.groupId,
    reg?.grupo_id,
    reg?.grupoId,
  ]);
  return emp.ok && emp.valor === String(empresaId) && grp.ok && grp.valor === String(groupId);
}

function parseNumeroNaoNegativo(valor) {
  if (typeof valor === 'number') return Number.isFinite(valor) && valor >= 0 ? valor : null;
  if (typeof valor === 'string') {
    const trimmed = valor.trim();
    if (!/^\d+(?:\.\d+)?$/.test(trimmed)) return null;
    const num = Number(trimmed);
    return Number.isFinite(num) && num >= 0 ? num : null;
  }
  return null;
}

function formatarMoedaBRL(valor) {
  const num = parseNumeroNaoNegativo(valor);
  if (num === null) return '—';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(num);
}

function rotuloCbsIbs(resumoFiscal) {
  if (!resumoFiscal || typeof resumoFiscal !== 'object') {
    return { texto: 'Ainda não calculado', cbs: '—', ibs: '—' };
  }
  if (resumoFiscal.cbs_ibs_status === 'indisponivel') {
    return { texto: 'Indisponível', cbs: '—', ibs: '—' };
  }
  const cbs = parseNumeroNaoNegativo(resumoFiscal.cbs_valor);
  const ibs = parseNumeroNaoNegativo(resumoFiscal.ibs_valor);
  if (cbs === null && ibs === null) {
    return { texto: 'Ainda não calculado', cbs: '—', ibs: '—' };
  }
  return {
    texto: 'Calculado pela API',
    cbs: cbs === null ? '—' : formatarMoedaBRL(cbs),
    ibs: ibs === null ? '—' : formatarMoedaBRL(ibs),
  };
}

/**
 * Painel fiscal consultivo com indicadores do estabelecimento, CBS/IBS e análise IA opcional.
 *
 * @param {object} [props]
 * @param {boolean} [props.permitido=false]
 * @param {boolean} [props.podeAnalisar=false]
 * @param {object|null} [props.empresaAtual]
 * @param {object|null} [props.grupoAtual]
 * @param {Array<object>|null} [props.notas]
 * @param {object|null} [props.resumoFiscal]
 * @param {(payload: object) => Promise<{ insights?: Array<object> }|Array<object>>} [props.onAnalisar]
 */
export default function FiscalIAPanel({
  permitido = false,
  podeAnalisar = false,
  empresaAtual = null,
  grupoAtual = null,
  notas = [],
  resumoFiscal = null,
  onAnalisar,
}) {
  const [loading, setLoading] = useState(false);
  const [insights, setInsights] = useState(null);
  const [erroAnalise, setErroAnalise] = useState(null);

  const mountedRef = useRef(true);
  const lockRef = useRef(false);
  const seqRef = useRef(0);

  const empresaId = empresaAtual?.id ? String(empresaAtual.id) : null;
  const groupId = grupoAtual?.id ? String(grupoAtual.id) : null;
  const contextoChave = `${groupId || ''}:${empresaId || ''}`;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    seqRef.current += 1;
    lockRef.current = false;
    setLoading(false);
    setInsights(null);
    setErroAnalise(null);
  }, [contextoChave]);

  const notasEscopo = useMemo(() => {
    if (!Array.isArray(notas) || !empresaId || !groupId) return null;
    return notas.filter((n) => notaPertenceAoEscopo(n, { empresaId, groupId }));
  }, [notas, empresaId, groupId]);

  const stats = useMemo(() => {
    if (!Array.isArray(notasEscopo)) return null;
    let autorizadas = 0;
    let rejeitadas = 0;
    let rascunho = 0;
    let valorTotal = 0;
    let valorValido = true;

    for (const n of notasEscopo) {
      if (n.status === 'Autorizada') {
        autorizadas += 1;
        const v = parseNumeroNaoNegativo(n.valor_total);
        if (v === null) valorValido = false;
        else valorTotal += v;
      } else if (n.status === 'Rejeitada') {
        rejeitadas += 1;
      } else if (n.status === 'Rascunho') {
        rascunho += 1;
      }
    }
    return { autorizadas, rejeitadas, rascunho, valorTotal: valorValido ? valorTotal : null };
  }, [notasEscopo]);

  if (permitido !== true) {
    return (
      <Card data-testid="fiscal-ia-bloqueado" className="border-amber-200 bg-amber-50">
        <CardContent className="p-3 text-xs text-amber-800" role="status">
          Acesso restrito ao painel fiscal.
        </CardContent>
      </Card>
    );
  }

  if (!empresaId || !groupId) {
    return (
      <Card data-testid="fiscal-ia-contexto-incompleto" className="border-amber-200 bg-amber-50">
        <CardContent className="p-3 text-xs text-amber-800" role="status">
          Selecione grupo e empresa vigentes para consultar o painel fiscal.
        </CardContent>
      </Card>
    );
  }

  if (notasEscopo === null || stats === null) {
    return (
      <Card data-testid="fiscal-ia-indisponivel" className="border-sky-200">
        <CardContent className="p-4 text-center text-xs text-slate-500" role="status">
          Dados fiscais indisponíveis no momento.
        </CardContent>
      </Card>
    );
  }

  const analisarComIA = async () => {
    if (podeAnalisar !== true || lockRef.current || typeof onAnalisar !== 'function') return;
    const seqCaptura = seqRef.current;
    lockRef.current = true;
    setLoading(true);
    setErroAnalise(null);
    try {
      const res = await onAnalisar({
        group_id: groupId,
        empresa_id: empresaId,
        stats,
        total_notas: notasEscopo.length,
      });
      if (!mountedRef.current || seqCaptura !== seqRef.current) return;
      const lista = Array.isArray(res) ? res : Array.isArray(res?.insights) ? res.insights : [];
      setInsights(lista);
    } catch (err) {
      if (!mountedRef.current || seqCaptura !== seqRef.current) return;
      setErroAnalise(err instanceof Error ? err.message : 'Análise fiscal indisponível no momento.');
    } finally {
      if (mountedRef.current && seqCaptura === seqRef.current) {
        lockRef.current = false;
        setLoading(false);
      }
    }
  };

  const resumoValido =
    resumoFiscal &&
    typeof resumoFiscal === 'object' &&
    notaPertenceAoEscopo(resumoFiscal, { empresaId, groupId })
      ? resumoFiscal
      : null;

  const cbsIbs = rotuloCbsIbs(resumoValido);
  const regime = empresaAtual?.regime_tributario || 'Não informado';
  const vigencia = empresaAtual?.regime_vigencia || empresaAtual?.vigencia_regime || '—';
  const finalidade = resumoValido?.finalidade_operacao || '—';
  const consumidorFinal =
    resumoValido?.consumidor_final === true
      ? 'Sim'
      : resumoValido?.consumidor_final === false
      ? 'Não'
      : '—';
  const contribuinte = resumoValido?.tipo_contribuinte || '—';

  const tipoIcon = { risco: AlertTriangle, oportunidade: TrendingUp, alerta: AlertTriangle };
  const tipoColor = {
    risco: 'border-red-200 bg-red-50 text-red-700',
    oportunidade: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    alerta: 'border-amber-200 bg-amber-50 text-amber-800',
  };

  return (
    <Card data-testid="fiscal-ia-panel" className="w-full border-sky-200 shadow-sm">
      <CardHeader className="border-b border-sky-200 bg-sky-50/50 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-sm text-slate-800">
            <Sparkles className="h-4 w-4 text-sky-600" />
            <span>Painel Fiscal & IA (somente sugestão)</span>
          </CardTitle>
          <button
            type="button"
            data-testid="fiscal-ia-btn-analisar"
            disabled={podeAnalisar !== true || loading || typeof onAnalisar !== 'function'}
            onClick={analisarComIA}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-sky-200 bg-white px-2.5 text-xs font-medium text-sky-700 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
            <span>{loading ? 'Analisando...' : 'Analisar'}</span>
          </button>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 pt-3 text-xs">
        <div data-testid="fiscal-ia-estabelecimento" className="grid grid-cols-2 gap-2 rounded-md border border-sky-200 bg-sky-50/30 p-2.5 md:grid-cols-3">
          <div>
            <span className="text-slate-500">Regime:</span>{' '}
            <strong data-testid="fiscal-ia-regime">{regime}</strong>
          </div>
          <div>
            <span className="text-slate-500">Vigência:</span>{' '}
            <strong data-testid="fiscal-ia-vigencia">{vigencia}</strong>
          </div>
          {resumoValido ? (
            <>
              <div>
                <span className="text-slate-500">Finalidade:</span>{' '}
                <strong data-testid="fiscal-ia-finalidade">{finalidade}</strong>
              </div>
              <div>
                <span className="text-slate-500">Consumidor final:</span>{' '}
                <strong data-testid="fiscal-ia-consumidor-final">{consumidorFinal}</strong>
              </div>
              <div>
                <span className="text-slate-500">Contribuinte:</span>{' '}
                <strong data-testid="fiscal-ia-contribuinte">{contribuinte}</strong>
              </div>
              <div>
                <span className="text-slate-500">CBS/IBS ({cbsIbs.texto}):</span>{' '}
                <strong data-testid="fiscal-ia-cbs-ibs">{cbsIbs.cbs} / {cbsIbs.ibs}</strong>
              </div>
            </>
          ) : (
            <div data-testid="fiscal-ia-resumo-pendente" className="col-span-2 text-slate-500">
              Resumo fiscal da operação ainda não carregado para este estabelecimento.
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2 text-center">
            <p data-testid="fiscal-ia-autorizadas" className="text-sm font-bold tabular-nums text-emerald-700">{stats.autorizadas}</p>
            <p className="text-xs text-emerald-600">Autorizadas</p>
          </div>
          <div className="rounded-lg border border-red-200 bg-red-50 p-2 text-center">
            <p data-testid="fiscal-ia-rejeitadas" className="text-sm font-bold tabular-nums text-red-700">{stats.rejeitadas}</p>
            <p className="text-xs text-red-600">Rejeitadas</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-center">
            <p data-testid="fiscal-ia-rascunho" className="text-sm font-bold tabular-nums text-slate-700">{stats.rascunho}</p>
            <p className="text-xs text-slate-600">Rascunho</p>
          </div>
          <div className="rounded-lg border border-sky-200 bg-sky-50 p-2 text-center">
            <p data-testid="fiscal-ia-faturado" className="text-sm font-bold tabular-nums text-sky-700">
              {stats.valorTotal === null ? '—' : formatarMoedaBRL(stats.valorTotal)}
            </p>
            <p className="text-xs text-sky-700">Faturado</p>
          </div>
        </div>

        {stats.rejeitadas > 0 && (
          <div data-testid="fiscal-ia-alerta-sefaz" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <p className="text-xs text-red-800">{stats.rejeitadas} nota(s) rejeitada(s) — verificar SEFAZ</p>
          </div>
        )}

        {erroAnalise && (
          <p data-testid="fiscal-ia-erro" role="alert" className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">
            {erroAnalise}
          </p>
        )}

        {Array.isArray(insights) &&
          insights.map((item, idx) => {
            const Icon = tipoIcon[item?.tipo] || CheckCircle2;
            return (
              <div
                key={idx}
                data-testid={`fiscal-ia-insight-${idx}`}
                className={`rounded-lg border p-2 ${tipoColor[item?.tipo] || tipoColor.alerta}`}
              >
                <div className="mb-1 flex items-center gap-2">
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="text-xs font-semibold">{item?.titulo || 'Observação'}</span>
                </div>
                <p className="ml-5 text-xs">{item?.descricao || ''}</p>
              </div>
            );
          })}
      </CardContent>
    </Card>
  );
}
