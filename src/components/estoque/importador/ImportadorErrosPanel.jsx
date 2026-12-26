import React from 'react';
import { Download } from 'lucide-react';

export default function ImportadorErrosPanel({
  checando = false,
  validationErrors = [],
  downloadErrosCSV,
  podeExportar = false,
}) {
  if (!checando && (!Array.isArray(validationErrors) || !validationErrors.length)) return null;

  return (
    <section className="rounded-lg border border-red-200 bg-white mt-4">
      <header className="bg-red-50 border-b p-3 flex items-center justify-between">
        <h4 className="text-sm font-semibold">
          {checando ? 'Validando produtos…' : `Erros de validação (${validationErrors.length})`}
        </h4>
        {!checando && validationErrors.length > 0 && (
          <button
            type="button"
            data-testid="btn-baixar-erros-csv"
            disabled={!podeExportar}
            onClick={podeExportar ? downloadErrosCSV : undefined}
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" /> Baixar CSV
          </button>
        )}
      </header>

      {!checando && validationErrors.length > 0 && (
        <div className="p-3">
          <div className="max-h-56 overflow-auto border rounded">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-white border-b text-left">
                  <th className="p-2">Empresa</th>
                  <th className="p-2">Código</th>
                  <th className="p-2">Motivo</th>
                </tr>
              </thead>
              <tbody>
                {validationErrors.map((e, i) => (
                  <tr key={i} className="border-b">
                    <td className="p-2">{e.empresa_id}</td>
                    <td className="p-2">{e.codigo}</td>
                    <td className="p-2">{e.motivo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
