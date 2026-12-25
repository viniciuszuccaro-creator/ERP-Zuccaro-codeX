import React from 'react';
import { FIELD_LABELS } from './importadorHelpers';

export default function ImportadorMapeamentoPanel({
  availableHeaders = [],
  columnMap = {},
  setColumnMap,
  podeEditar = false,
}) {
  if (!Array.isArray(availableHeaders) || !availableHeaders.length) return null;

  return (
    <section className="rounded-lg border border-slate-200 bg-white mt-4">
      <header className="bg-slate-50 border-b p-3">
        <h4 className="text-sm font-semibold">Mapeamento automático de colunas</h4>
      </header>
      <div className="p-3 space-y-3">
        <p className="text-xs text-slate-600">
          Revise as correspondências sugeridas. Você pode ajustar manualmente.
        </p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {Object.keys(FIELD_LABELS).map((field) => (
            <div key={field} className="flex items-center gap-2">
              <label className="w-40 text-xs text-slate-700" htmlFor={`map-${field}`}>
                {FIELD_LABELS[field]}
              </label>
              <select
                id={`map-${field}`}
                disabled={!podeEditar}
                value={columnMap[field] || ''}
                onChange={(e) => setColumnMap?.((prev) => ({ ...prev, [field]: e.target.value }))}
                className="h-8 flex-1 rounded-md border border-slate-300 bg-white px-2 text-xs disabled:bg-slate-100"
              >
                <option value="">(Auto)</option>
                {availableHeaders.map((h) => (
                  <option key={`${field}-${h}`} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
