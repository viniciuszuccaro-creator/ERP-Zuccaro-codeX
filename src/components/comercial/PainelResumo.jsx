// Painel lateral da Central 360 (recuperado do Base44: paineis/PainelResumo.jsx).
// Exibe linhas chave-valor da negociação, bloco opcional e nota informativa, com tema azul-claro.
import React from 'react';

export default function PainelResumo({ linhas = [], nota = '', bloco = null }) {
  const lista = Array.isArray(linhas) ? linhas : [];
  return (
    <div data-testid="painel-resumo" className="w-full space-y-3">
      <div className="rounded-lg border border-sky-200 bg-white divide-y divide-sky-100">
        {lista.map((linha) => (
          <div
            key={linha.label}
            data-resumo-campo={linha.label}
            className="flex items-start justify-between gap-3 px-3 py-2"
          >
            <span className="text-xs text-slate-600">{linha.label}</span>
            <span className="text-xs font-medium text-slate-900 text-right">
              {linha.valor ?? '—'}
            </span>
          </div>
        ))}
        {!lista.length && (
          <p className="px-3 py-2 text-xs text-slate-500">Sem informações resumidas.</p>
        )}
      </div>
      {bloco}
      {Boolean(nota) && (
        <p data-testid="painel-resumo-nota" className="text-xs text-slate-600 leading-relaxed">
          {nota}
        </p>
      )}
    </div>
  );
}
