import React from 'react';
import { AlertCircle, Loader2, Wand2 } from 'lucide-react';
import { makeKey } from './importadorHelpers';

const brlFmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatarCustoImportadorBRL(valor) {
  const n = Number(valor);
  if (!Number.isFinite(n) || n < 0) return '—';
  return brlFmt.format(n);
}

export default function ImportadorPreviewTable({
  preview = [],
  totalLinhas = 0,
  invalidNCMKeys = new Set(),
  ncmSuggestions = {},
  suggesting = false,
  importarParaTodasEmpresas = false,
  grupoId = null,
  sugerirNCMsIA,
  applyAllSuggestions,
  applySuggestion,
  podeEditar = false,
}) {
  if (!Array.isArray(preview) || !preview.length) return null;

  const pendentesCount = invalidNCMKeys?.size ?? 0;

  return (
    <div className="border rounded mt-2 bg-white">
      <div className="bg-slate-50 border-b p-3 flex items-center justify-between">
        <span className="text-sm font-semibold">
          Pré-visualização ({preview.length}/{totalLinhas})
          {importarParaTodasEmpresas || !grupoId ? '' : ' • Modo: Grupo'} • NCMs pendentes: {pendentesCount}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            data-testid="btn-sugerir-ncms"
            onClick={podeEditar ? sugerirNCMsIA : undefined}
            disabled={!podeEditar || suggesting || pendentesCount === 0}
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {suggesting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
            Sugerir NCMs (IA)
          </button>
          {Object.keys(ncmSuggestions || {}).length > 0 && (
            <button
              type="button"
              data-testid="btn-aplicar-todos-ncms"
              disabled={!podeEditar}
              onClick={podeEditar ? applyAllSuggestions : undefined}
              className="rounded-md bg-slate-200 px-2.5 py-1 text-xs font-medium hover:bg-slate-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Aplicar todos
            </button>
          )}
        </div>
      </div>

      <div className="max-h-64 overflow-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-white border-b text-left">
              <th className="p-2">Código</th>
              <th className="p-2">Descrição</th>
              <th className="p-2">UN</th>
              <th className="p-2">Est. Mín.</th>
              <th className="p-2">NCM</th>
              <th className="p-2">Sugestão IA</th>
              <th className="p-2">Custo</th>
            </tr>
          </thead>
          <tbody>
            {preview.map((p, idx) => {
              const key = makeKey(p.empresa_id, p.codigo);
              const ncmPendente = invalidNCMKeys?.has?.(key);
              return (
                <tr key={key || idx} className="border-b">
                  <td className="p-2">{p.codigo || '-'}</td>
                  <td className="p-2 font-medium">{p.descricao}</td>
                  <td className="p-2">{p.unidade_medida}</td>
                  <td className="p-2">{p.estoque_minimo ?? 0}</td>
                  <td className={`p-2 ${ncmPendente ? 'bg-amber-50 text-amber-800' : ''}`}>
                    <div className="flex items-center gap-1">
                      <span>{p.ncm || '-'}</span>
                      {ncmPendente && <AlertCircle className="w-4 h-4 text-amber-600" />}
                    </div>
                  </td>
                  <td className="p-2">
                    {ncmPendente ? (
                      ncmSuggestions[key] ? (
                        <div className="flex items-center gap-2">
                          <span className="rounded border px-1.5 py-0.5 text-xs">{ncmSuggestions[key]}</span>
                          <button
                            type="button"
                            disabled={!podeEditar}
                            onClick={podeEditar ? () => applySuggestion?.(key) : undefined}
                            className="rounded border border-slate-300 px-2 py-0.5 text-xs disabled:opacity-50"
                          >
                            Aplicar
                          </button>
                        </div>
                      ) : (
                        <span className="text-amber-600 text-xs">Aguardando</span>
                      )
                    ) : (
                      <span className="text-green-600 text-xs">OK</span>
                    )}
                  </td>
                  <td className="p-2">{formatarCustoImportadorBRL(p.custo_aquisicao)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
