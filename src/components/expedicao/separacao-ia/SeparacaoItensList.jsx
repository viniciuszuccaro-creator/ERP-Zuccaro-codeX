import React from 'react';
import { CheckCircle, Package, AlertTriangle } from 'lucide-react';

const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatarPesoConferido(valor) {
  const n = Number(valor);
  if (!Number.isFinite(n) || n < 0) return '—';
  return `${nf2.format(n)} kg`;
}

export default function SeparacaoItensList({ itensSeparados = [], divergencias = [] }) {
  const listaItens = Array.isArray(itensSeparados) ? itensSeparados : [];
  const listaDivs = Array.isArray(divergencias) ? divergencias : [];

  return (
    <>
      <section className="rounded-lg border bg-white">
        <header className="border-b p-4">
          <h3 className="flex items-center gap-2 text-base font-semibold">
            <Package className="w-5 h-5" />
            Itens Separados
          </h3>
        </header>
        <div className="p-4">
          {listaItens.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              Nenhum item separado ainda. Use o scanner acima.
            </div>
          ) : (
            <div className="space-y-2">
              {listaItens.map((item, idx) => (
                <div
                  key={item?.id ?? idx}
                  data-testid={`item-separado-${idx}`}
                  className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded"
                >
                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <div>
                      <div className="font-medium">{item.descricao || '—'}</div>
                      <div className="text-sm text-slate-600">
                        Qtd: {item.quantidade_separada ?? 0}/{item.quantidade_pedida ?? 0} • Peso:{' '}
                        {formatarPesoConferido(item.peso_conferido)}
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center rounded border px-2 py-0.5 text-xs">
                    Conferido
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {listaDivs.length > 0 && (
        <section data-testid="separacao-divergencias-card" className="rounded-lg border border-red-200 bg-white">
          <header className="border-b border-red-200 p-4">
            <h3 className="flex items-center gap-2 text-base font-semibold text-red-600">
              <AlertTriangle className="w-5 h-5" />
              Divergências Detectadas pela IA
            </h3>
          </header>
          <div className="p-4 space-y-3">
            {listaDivs.map((div, idx) => (
              <div key={div?.id ?? idx} className="p-3 bg-red-50 border border-red-200 rounded">
                <div className="font-medium text-red-800">{div.item || '—'}</div>
                <div className="text-sm text-red-600 mt-1">
                  Risco:{' '}
                  <span className="inline-flex items-center rounded bg-red-600 px-2 py-0.5 text-xs text-white">
                    {div.validacao?.risco || '—'}
                  </span>
                </div>
                {Array.isArray(div.validacao?.acoes_sugeridas) && (
                  <div className="mt-2 text-sm">
                    <strong>Ações sugeridas:</strong>
                    <ul className="list-disc ml-5 mt-1">
                      {div.validacao.acoes_sugeridas.map((acao, i) => (
                        <li key={i}>{acao}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
