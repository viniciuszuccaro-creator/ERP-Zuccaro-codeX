import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, DollarSign, Target, BarChart3 } from "lucide-react";

function formatMoneyShort(value) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  const n = Number(value);
  return n > 1000 ? `${(n / 1000).toFixed(0)}k` : n.toFixed(0);
}

function formatTotal(totalOportunidades) {
  if (totalOportunidades == null) return '—';
  return String(totalOportunidades);
}

function formatConversao(taxaConversao) {
  if (taxaConversao == null) return '—';
  return `${taxaConversao}%`;
}

export default function KPIsCRM({
  oportunidadesAbertas,
  totalOportunidades,
  valorPipeline,
  valorPonderado,
  taxaConversao,
  amostraLimitada = false,
  kpisParciais = false,
}) {
  const partialHint = amostraLimitada || kpisParciais;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5">
      <Card className="border-0 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium">Abertas</CardTitle>
          <TrendingUp className="w-4 h-4 text-blue-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-2xl font-bold text-blue-600">
            {oportunidadesAbertas == null ? '—' : oportunidadesAbertas}
          </div>
          <p className="text-xs text-slate-500">
            de {formatTotal(totalOportunidades)}
            {partialHint ? ' · amostra' : ''}
          </p>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium">Pipeline</CardTitle>
          <DollarSign className="w-4 h-4 text-green-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-xl font-bold text-green-600">
            {formatMoneyShort(valorPipeline)}
          </div>
          {partialHint ? <p className="text-xs text-slate-500">parcial</p> : null}
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium">Ponderado</CardTitle>
          <Target className="w-4 h-4 text-purple-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-xl font-bold text-purple-600">
            {formatMoneyShort(valorPonderado)}
          </div>
          {partialHint ? <p className="text-xs text-slate-500">parcial</p> : null}
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium">Conversão</CardTitle>
          <BarChart3 className="w-4 h-4 text-orange-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-2xl font-bold text-orange-600">{formatConversao(taxaConversao)}</div>
          {taxaConversao == null ? (
            <p className="text-xs text-slate-500">indisponível</p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
