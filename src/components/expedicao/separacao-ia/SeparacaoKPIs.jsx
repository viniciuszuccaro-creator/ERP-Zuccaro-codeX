import React from 'react';
import { TrendingUp, Zap, AlertTriangle } from 'lucide-react';

function numeroSeguro(valor, fallback = 0) {
  const n = Number(valor);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export default function SeparacaoKPIs({ desempenho = {}, divergenciasCount = 0 }) {
  const itensPorHora = numeroSeguro(desempenho?.itensPorHora, 0);
  const acuracia = Math.min(100, numeroSeguro(desempenho?.acuracia, 0));
  const divergencias = numeroSeguro(divergenciasCount, 0);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="rounded-lg border bg-white p-4">
        <p className="text-sm font-medium text-slate-600 mb-2">Velocidade</p>
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-blue-600" />
          <span data-testid="kpi-separacao-velocidade" className="text-2xl font-bold">
            {itensPorHora}
          </span>
          <span className="text-sm text-slate-600">itens/h</span>
        </div>
      </div>

      <div className="rounded-lg border bg-white p-4">
        <p className="text-sm font-medium text-slate-600 mb-2">Acurácia</p>
        <div className="flex items-center gap-2">
          <Zap className="w-5 h-5 text-green-600" />
          <span data-testid="kpi-separacao-acuracia" className="text-2xl font-bold">
            {acuracia}%
          </span>
          <span
            className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${
              acuracia === 100 ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {acuracia === 100 ? 'Perfeito!' : 'Bom'}
          </span>
        </div>
      </div>

      <div className="rounded-lg border bg-white p-4">
        <p className="text-sm font-medium text-slate-600 mb-2">Divergências</p>
        <div className="flex items-center gap-2">
          <AlertTriangle className={`w-5 h-5 ${divergencias === 0 ? 'text-green-600' : 'text-red-600'}`} />
          <span data-testid="kpi-separacao-divergencias" className="text-2xl font-bold">
            {divergencias}
          </span>
          <span className="text-sm text-slate-600">detectadas</span>
        </div>
      </div>
    </div>
  );
}
