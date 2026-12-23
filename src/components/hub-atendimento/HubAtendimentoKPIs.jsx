// Cartões de métricas e barra de SLA 24h do Hub de Atendimento (recuperado do Base44: HubAtendimentoKPIs.jsx).
// Fail-closed em RBAC, contexto canônico (grupo/empresa) e validação numérica estrita.
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, MessageCircle, Clock, AlertCircle, CheckCircle, Bot } from 'lucide-react';

function parseNumeroEstrito(valor) {
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null;
  if (typeof valor === 'string') {
    const trimmed = valor.trim();
    if (!/^-?\d+(?:\.\d+)?$/.test(trimmed)) return null;
    const num = Number(trimmed);
    return Number.isFinite(num) ? num : null;
  }
  return null;
}

function formatarInteiro(valor) {
  const num = parseNumeroEstrito(valor);
  return num === null ? '—' : String(Math.round(num));
}

function formatarPercentual(valor) {
  const num = parseNumeroEstrito(valor);
  if (num === null) return '—';
  const clamped = Math.min(100, Math.max(0, Math.round(num)));
  return `${clamped}%`;
}

/**
 * Cartões de métricas e barra de SLA do Hub de Atendimento.
 *
 * @param {object} [props]
 * @param {boolean} [props.permitido=false]
 * @param {object|null} [props.empresaAtual]
 * @param {object|null} [props.grupoAtual]
 * @param {object|null} [props.metricas]
 * @param {object|null} [props.botSla]
 */
export default function HubAtendimentoKPIs({
  permitido = false,
  empresaAtual = null,
  grupoAtual = null,
  metricas = null,
  botSla = null,
}) {
  if (permitido !== true) {
    return (
      <Card data-testid="hub-kpis-bloqueado" className="border-amber-200 bg-amber-50">
        <CardContent className="p-3 text-xs text-amber-800" role="status">
          Acesso restrito aos indicadores do Hub de Atendimento.
        </CardContent>
      </Card>
    );
  }

  if (!empresaAtual?.id || !grupoAtual?.id) {
    return (
      <Card data-testid="hub-kpis-contexto-incompleto" className="border-amber-200 bg-amber-50">
        <CardContent className="p-3 text-xs text-amber-800" role="status">
          Selecione grupo e empresa vigentes para consultar os indicadores.
        </CardContent>
      </Card>
    );
  }

  if (!metricas || typeof metricas !== 'object') {
    return (
      <Card data-testid="hub-kpis-indisponivel" className="border-sky-200">
        <CardContent className="p-4 text-center text-xs text-slate-500" role="status">
          Métricas do Hub indisponíveis no momento.
        </CardContent>
      </Card>
    );
  }

  const kpis = [
    { key: 'total', label: 'Total', value: formatarInteiro(metricas.total), icon: Activity, color: 'text-slate-700' },
    { key: 'emProgresso', label: 'Em Progresso', value: formatarInteiro(metricas.emProgresso), icon: MessageCircle, color: 'text-sky-700' },
    { key: 'aguardando', label: 'Aguardando', value: formatarInteiro(metricas.aguardando), icon: Clock, color: 'text-orange-600' },
    { key: 'naoAtribuidas', label: 'Não Atribuídas', value: formatarInteiro(metricas.naoAtribuidas), icon: AlertCircle, color: 'text-red-600' },
    { key: 'resolvidasHoje', label: 'Resolvidas Hoje', value: formatarInteiro(metricas.resolvidasHoje), icon: CheckCircle, color: 'text-emerald-600' },
    { key: 'taxaResolucaoBot', label: 'Resolução Bot', value: formatarPercentual(metricas.taxaResolucaoBot), icon: Bot, color: 'text-indigo-600' },
  ];

  const slaTotal = parseNumeroEstrito(botSla?.sla_total);
  const slaOk = parseNumeroEstrito(botSla?.sla_ok);
  const slaValido = slaTotal !== null && slaTotal > 0 && slaOk !== null && slaOk >= 0;
  const slaPct = slaValido ? Math.min(100, Math.max(0, Math.round(100 * (slaOk / slaTotal)))) : null;
  const chats24h = formatarInteiro(botSla?.chats);

  return (
    <div data-testid="hub-atendimento-kpis" className="w-full space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6 lg:gap-4">
        {kpis.map((kpi) => (
          <Card key={kpi.key} data-testid={`hub-kpi-${kpi.key}`} className="border-sky-200">
            <CardContent className="p-4">
              <div className={`mb-1 flex items-center gap-2 text-xs font-medium ${kpi.color}`}>
                <kpi.icon className="h-4 w-4 shrink-0" />
                <span>{kpi.label}</span>
              </div>
              <p className={`text-2xl font-bold tabular-nums ${kpi.color}`}>{kpi.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card data-testid="hub-sla-barra" className="border-sky-200 bg-sky-50/40">
        <CardContent className="p-3 lg:p-4">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="text-slate-600">Conversas 24h:</span>
            <Badge variant="outline" data-testid="hub-sla-chats" className="border-sky-200 bg-white text-xs tabular-nums">
              {chats24h}
            </Badge>
            <span className="text-slate-600 sm:ml-2">SLA 1ª resp ≤ 60s:</span>
            <Badge
              data-testid="hub-sla-pct"
              className={
                slaPct === null
                  ? 'bg-slate-100 text-slate-600'
                  : slaPct >= 80
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-amber-100 text-amber-700'
              }
            >
              {slaPct === null ? '—' : `${slaPct}%`}
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
